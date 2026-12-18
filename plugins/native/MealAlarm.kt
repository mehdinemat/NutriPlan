package com.nutriplan.app

import android.app.*
import android.content.*
import android.os.Build
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone

class MealAlarm : BroadcastReceiver() {
    companion object {
        const val CHANNEL = "meals"
        private const val REGULAR = "com.nutriplan.app.MEAL"
        private const val SNOOZED = "com.nutriplan.app.MEAL_LATER"
        private const val LATER = "com.nutriplan.app.LATER"
        private const val SKIP = "com.nutriplan.app.SKIP"
        private val labels = listOf("صبحانه", "ناهار", "میان‌وعده", "شام")
        private val flags = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        private fun preferences(context: Context) = context.getSharedPreferences(CHANNEL,0)
        private fun alarm(context: Context) = context.getSystemService(AlarmManager::class.java)
        private fun notifications(context: Context) = context.getSystemService(NotificationManager::class.java)
        private fun times(context: Context): List<Int> =
            preferences(context).getString("times",null)?.split(",")?.mapNotNull { it.toIntOrNull() }
                ?.takeIf { it.size == labels.size } ?: List(labels.size){-1}

        fun configure(context: Context, times: List<Int>) {
            require(times.size == labels.size && times.all { it in -1..1439 })
            val notifications = notifications(context)
            if (Build.VERSION.SDK_INT >= 26) {
                notifications.createNotificationChannel(NotificationChannel(CHANNEL, "یادآور وعده‌ها", NotificationManager.IMPORTANCE_DEFAULT))
            }
            if (times.any { it >= 0 }) {
                check(notifications.areNotificationsEnabled())
                if (Build.VERSION.SDK_INT >= 26) check(notifications.getNotificationChannel(CHANNEL).importance != NotificationManager.IMPORTANCE_NONE)
            }
            preferences(context).edit().putString("times",times.joinToString(",")).apply()
            times.forEachIndexed { index, minutes ->
                cancel(context,index,SNOOZED,100)
                notifications.cancel(index)
                schedule(context,index,minutes)
            }
        }

        fun snapshot(context: Context, eaten: Set<String>, quietStart: Int, quietEnd: Int) {
            preferences(context).edit().putStringSet("eaten",eaten)
                .putInt("quietStart",quietStart).putInt("quietEnd",quietEnd).commit()
            labels.indices.filter { eaten.contains(localDay()+":"+it) }.forEach {
                notifications(context).cancel(it)
                cancel(context,it,SNOOZED,100)
            }
        }

        private fun cancel(context:Context,id:Int,action:String,base:Int) {
            val intent = Intent(context, MealAlarm::class.java).setAction(action)
            PendingIntent.getBroadcast(context,base+id,intent,PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_NO_CREATE)
                ?.let { alarm(context).cancel(it) }
        }
        private fun dateOf(whenMs:Long) = SimpleDateFormat("yyyy-MM-dd",Locale.US).format(java.util.Date(whenMs))
        private fun schedule(context: Context, id: Int, minutes: Int) {
            cancel(context,id,REGULAR,0)
            if (minutes < 0) return
            val next = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY,minutes / 60)
                set(Calendar.MINUTE,minutes % 60)
                set(Calendar.SECOND,0)
                set(Calendar.MILLISECOND,0)
                if (timeInMillis <= System.currentTimeMillis()) add(Calendar.DATE,1)
            }
            queue(context,id,REGULAR,0,next.timeInMillis)
        }
        private fun queue(context:Context,id:Int,action:String,base:Int,time:Long) {
            val intent = Intent(context, MealAlarm::class.java).setAction(action).putExtra("meal",id)
                .putExtra("day",dateOf(time)).putExtra("zone",TimeZone.getDefault().id)
            alarm(context).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,
                PendingIntent.getBroadcast(context,base+id,intent,flags))
        }
        private fun quiet(context:Context): Boolean {
            val prefs = preferences(context)
            val start = prefs.getInt("quietStart",-1)
            val end = prefs.getInt("quietEnd",-1)
            if (start < 0 || end < 0 || start == end) return false
            val current = Calendar.getInstance()
            val minute = current.get(Calendar.HOUR_OF_DAY)*60+current.get(Calendar.MINUTE)
            return if (start < end) minute in start until end else minute >= start || minute < end
        }
        private fun action(context:Context,id:Int,action:String,base:Int,day:String):PendingIntent {
            val intent = Intent(context,MealAlarm::class.java).setAction(action).putExtra("meal",id).putExtra("day",day)
            return PendingIntent.getBroadcast(context,base+id,intent,flags)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        val times = times(context)
        val action = intent.action
        if (action !in listOf(REGULAR,SNOOZED,LATER,SKIP)) {
            times.forEachIndexed { id, minutes ->
                cancel(context,id,SNOOZED,100)
                schedule(context,id,minutes)
            }
            return
        }
        val id = intent.getIntExtra("meal",-1)
        if (id !in labels.indices || times[id] < 0) return
        if (action == REGULAR) schedule(context,id,times[id])
        val day = localDay()
        if (intent.getStringExtra("day") != day) return
        val prefs = preferences(context)
        val key = "$day:$id"
        val manager = notifications(context)
        if (action == SKIP || action == LATER) {
            manager.cancel(id)
            if (action == SKIP) {
                prefs.edit().putString("skipped:$id",day).apply()
                cancel(context,id,SNOOZED,100)
            } else {
                val next = System.currentTimeMillis()+30*60*1000
                if (dateOf(next) == day) queue(context,id,SNOOZED,100,next)
            }
            return
        }
        if (intent.getStringExtra("zone") != TimeZone.getDefault().id || quiet(context) ||
            prefs.getStringSet("eaten",emptySet())?.contains(key) == true ||
            prefs.getString("skipped:$id",null) == day || !manager.areNotificationsEnabled()) return
        if (action == REGULAR && prefs.getString("shown:$id",null) == day) return
        prefs.edit().putString("shown:$id",day).apply()
        val open = PendingIntent.getActivity(context,id,Intent(context, MainActivity::class.java),flags)
        val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(context,CHANNEL) else Notification.Builder(context)
        val icon = android.R.drawable.ic_lock_idle_alarm
        manager.notify(id,builder.setSmallIcon(icon).setContentTitle("یادآور " + labels[id])
            .setContentText("برای ثبت وعده روی این پیام بزنید.").setContentIntent(open).setAutoCancel(true)
            .addAction(icon,"۳۰ دقیقه بعد",action(context,id,LATER,200,day))
            .addAction(icon,"امروز یادآوری نکن",action(context,id,SKIP,300,day)).build())
    }
}
