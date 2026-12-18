package com.nutriplan.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

internal fun localDay(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

class NutriWidget : AppWidgetProvider() {
    companion object {
        private const val WATER = "com.nutriplan.app.WATER"
        private const val TEMPLATES = "nutriplan:///?quick=templates"
        fun journal(context: Context) = context.getSharedPreferences("widget-water", Context.MODE_PRIVATE)

        private fun update(context: Context, manager: AppWidgetManager, ids: IntArray) {
            val water = PendingIntent.getBroadcast(context, 34,
                Intent(context,NutriWidget::class.java).setAction(WATER),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            val templates = PendingIntent.getActivity(context, 35,
                Intent(Intent.ACTION_VIEW, Uri.parse(TEMPLATES), context, MainActivity::class.java)
                    .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            val views = RemoteViews(context.packageName, R.layout.nutri_widget)
            views.setOnClickPendingIntent(R.id.widget_water, water)
            views.setOnClickPendingIntent(R.id.widget_templates, templates)
            manager.updateAppWidget(ids, views)
        }
    }
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = update(context,manager,ids)
    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context,intent)
        if (intent.action != WATER) return
        val preferences = journal(context)
        val key = localDay()
        val count = preferences.getInt(key,0)
        if (preferences.edit().putInt(key,count+1).commit()) {
            android.widget.Toast.makeText(context,"یک لیوان آب به ثبت شخصی اضافه شد.",android.widget.Toast.LENGTH_SHORT).show()
        }
    }
}
