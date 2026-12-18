package com.nutriplan.app

import android.app.Activity
import android.app.AlertDialog
import android.content.Context
import android.health.connect.*
import android.health.connect.datatypes.ExerciseSessionRecord
import android.health.connect.datatypes.ExerciseSessionType.*
import android.os.Build
import android.os.Bundle
import android.os.OutcomeReceiver
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import java.time.Instant

class HealthPrivacy : Activity() {
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        AlertDialog.Builder(this).setTitle("دسترسی به جلسه‌های ورزش")
            .setMessage("NutriPlan زمان، نوع و منبع جلسهٔ ورزش را با اجازهٔ شما می‌خواند. جلسه‌های انتخاب‌شده روی گوشی ذخیره می‌شوند و از داخل برنامه یا با حذف داده‌های برنامه قابل پاک کردن هستند. هر زمان می‌توانید مجوز را از تنظیمات Health Connect لغو کنید.")
            .setPositiveButton("بستن") { _, _ -> finish() }
            .setOnCancelListener { finish() }.show()
    }
}

internal object HealthSessions {
    fun available(context: Context): Boolean = Build.VERSION.SDK_INT >= 34 &&
        context.getSystemService(HealthConnectManager::class.java) != null

    private fun kind(type: Int) = when (type) {
        EXERCISE_SESSION_TYPE_WALKING, EXERCISE_SESSION_TYPE_HIKING -> "walk"
        EXERCISE_SESSION_TYPE_RUNNING, EXERCISE_SESSION_TYPE_RUNNING_TREADMILL -> "run"
        EXERCISE_SESSION_TYPE_SWIMMING_OPEN_WATER, EXERCISE_SESSION_TYPE_SWIMMING_POOL -> "swim"
        EXERCISE_SESSION_TYPE_BIKING, EXERCISE_SESSION_TYPE_BIKING_STATIONARY -> "cycle"
        EXERCISE_SESSION_TYPE_STRENGTH_TRAINING, EXERCISE_SESSION_TYPE_WEIGHTLIFTING -> "strength"
        else -> "custom"
    }

    fun read(context: Context, start: Long, end: Long, promise: Promise) {
        if (!available(context)) { promise.reject("unavailable","Health Connect unavailable"); return }
        try {
            val manager = context.getSystemService(HealthConnectManager::class.java)
            val range = TimeInstantRangeFilter.Builder().setStartTime(Instant.ofEpochMilli(start))
                .setEndTime(Instant.ofEpochMilli(end)).build()
            val sessions = Arguments.createArray()
            fun page(token: Long?) {
                val builder = ReadRecordsRequestUsingFilters.Builder(ExerciseSessionRecord::class.java)
                    .setTimeRangeFilter(range).setPageSize(250)
                if (token != null) builder.setPageToken(token)
                manager.readRecords(builder.build(), context.mainExecutor,
                    object : OutcomeReceiver<ReadRecordsResponse<ExerciseSessionRecord>, HealthConnectException> {
                        override fun onResult(result: ReadRecordsResponse<ExerciseSessionRecord>) {
                            result.records.forEach { record ->
                                if (record.startTime.toEpochMilli() !in start until end) return@forEach
                                val row = Arguments.createMap()
                                row.putString("id","health:" + record.metadata.id)
                                val pkg = record.metadata.dataOrigin.packageName
                                val label = try {
                                    context.packageManager.getApplicationLabel(context.packageManager.getApplicationInfo(pkg,0)).toString()
                                } catch (_: Exception) { pkg }
                                row.putString("source",label)
                                row.putString("type",kind(record.exerciseType))
                                row.putDouble("startedAt",record.startTime.toEpochMilli().toDouble())
                                row.putDouble("endedAt",record.endTime.toEpochMilli().toDouble())
                                sessions.pushMap(row)
                            }
                            if (result.nextPageToken != -1L) {
                                try { page(result.nextPageToken) } catch (e: Exception) { promise.reject("health",e) }
                            } else promise.resolve(sessions)
                        }
                        override fun onError(error: HealthConnectException) { promise.reject("health",error) }
                    })
            }
            page(null)
        } catch (error: Exception) { promise.reject("health",error) }
    }
}
