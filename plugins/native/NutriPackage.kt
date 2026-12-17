package com.nutriplan.app

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.MediaStore
import android.view.HapticFeedbackConstants
import androidx.core.content.FileProvider
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager
import java.io.File

class MealPhotoProvider : FileProvider()

class NutriPackage : ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(NutriDevice(context))
    override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}

class NutriDevice(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    override fun getName() = "NutriDevice"
    private val request = 5167
    private var capture: Pair<File,Promise>? = null
    private val folder get() = File(context.filesDir, "meals")
    private val listener = object : BaseActivityEventListener() {
        override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
            if (requestCode != request) return
            val (file,promise) = capture ?: return
            capture = null
            if (resultCode != Activity.RESULT_OK) {
                file.delete()
                promise.resolve(null)
                return
            }
            try {
                folder.mkdirs()
                val saved = File(folder,file.name)
                check(file.length() > 0 && file.renameTo(saved))
                promise.resolve(Uri.fromFile(saved).toString())
            } catch (e: Exception) {
                file.delete()
                promise.reject("photo",e)
            }
        }
    }
    init { context.addActivityEventListener(listener) }

    @ReactMethod fun camera(promise: Promise) {
        context.runOnUiQueueThread {
            if (capture != null) {
                promise.reject("busy","Camera in use")
                return@runOnUiQueueThread
            }
            try {
                val activity = context.currentActivity ?: error("No foreground screen")
                val dir = File(context.cacheDir,"meal-camera")
                dir.mkdirs()
                val file = File.createTempFile("meal-", ".jpg", dir)
                capture = Pair(file,promise)
                val uri = FileProvider.getUriForFile(context, "com.nutriplan.app.meals",file)
                val intent = Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT,uri)
                    .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                activity.startActivityForResult(intent,request)
            } catch (e: Exception) {
                capture?.first?.delete()
                capture = null
                promise.reject("camera",e)
            }
        }
    }

    @ReactMethod fun discard(uri: String) {
        val file = File(Uri.parse(uri).path ?: return)
        if (file.parentFile == folder && file.name.startsWith("meal-")) file.delete()
    }

    @ReactMethod fun reminders(times: ReadableArray, promise: Promise) {
        try {
            MealAlarm.configure(context,(0 until times.size()).map { times.getInt(it) })
            promise.resolve(true)
        } catch (e: Exception) { promise.reject("schedule",e) }
    }

    @ReactMethod fun pulse() {
        context.runOnUiQueueThread { context.currentActivity?.window?.decorView?.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY) }
    }
}
