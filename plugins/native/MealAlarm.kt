package com.nutriplan.app

import android.app.*
import android.content.*
import android.os.Build
import java.util.Calendar

class MealAlarm : BroadcastReceiver() {
    companion object {
        const val CHANNEL = "meals"
        private const val ACTION = "com.nutriplan.app.MEAL"
        private val labels = listOf("صبحانه", "ناهار", "میان‌وعده", "شام")

        fun configure(context: Context, times: List<Int>) {
            require(times.size == labels.size && times.all { it in -1..1439 })
            val notifications = context.getSystemService(NotificationManager::class.java)
            if (Build.VERSION.SDK_INT >= 26) {
                notifications.createNotificationChannel(NotificationChannel(CHANNEL, "یادآور وعده‌ها", NotificationManager.IMPORTANCE_DEFAULT))
            }
            if (times.any { it >= 0 }) {
                check(notifications.areNotificationsEnabled())
                if (Build.VERSION.SDK_INT >= 26) check(notifications.getNotificationChannel(CHANNEL).importance != NotificationManager.IMPORTANCE_NONE)
            }
            context.getSharedPreferences(CHANNEL, 0).edit().putString("times", times.joinToString(",")).apply()
            times.forEachIndexed { index, minutes -> schedule(context, index, minutes) }
        }

        private fun schedule(context: Context, id: Int, minutes: Int) {
            val alarm = context.getSystemService(AlarmManager::class.java)
            val intent = Intent(context, MealAlarm::class.java).setAction(ACTION).putExtra("meal",id)
            val pending = PendingIntent.getBroadcast(context,id,intent,PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            alarm.cancel(pending)
            if (minutes < 0) return
            val next = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY,minutes / 60)
                set(Calendar.MINUTE,minutes % 60)
                set(Calendar.SECOND,0)
                set(Calendar.MILLISECOND,0)
                if (timeInMillis <= System.currentTimeMillis()) add(Calendar.DATE,1)
            }
            alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.timeInMillis, pending)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        val times = context.getSharedPreferences(CHANNEL,0).getString("times",null)?.split(",")?.map { it.toInt() } ?: return
        if (intent.action != ACTION) {
            times.forEachIndexed { index, minutes -> schedule(context,index,minutes) }
            return
        }
        val id = intent.getIntExtra("meal",-1)
        if (id !in labels.indices || times[id] < 0) return
        schedule(context,id,times[id])
        val manager = context.getSystemService(NotificationManager::class.java)
        if (!manager.areNotificationsEnabled()) return
        val open = PendingIntent.getActivity(context,id,Intent(context, MainActivity::class.java),PendingIntent.FLAG_IMMUTABLE)
        val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(context,CHANNEL) else Notification.Builder(context)
        val note = builder.setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle("یادآور " + labels[id])
            .setContentText("برای ثبت وعده روی این پیام بزنید.").setContentIntent(open).setAutoCancel(true).build()
        manager.notify(id,note)
    }
}
