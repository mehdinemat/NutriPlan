package com.nutriplan.app

import android.app.Activity
import android.graphics.BitmapFactory
import com.google.zxing.*
import com.google.zxing.common.HybridBinarizer
import org.json.JSONObject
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
    private var scan = false
    private var transfer: Transfer? = null
    private var pendingArchive: JSONObject? = null
    private data class Transfer(val password: String, val state: String?, val photos: Boolean, val promise: Promise)
    private val folder get() = File(context.filesDir, "meals")
    private val listener = object : BaseActivityEventListener() {
        override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
            if (requestCode == 5168 || requestCode == 5169) {
                val pending = transfer ?: return
                val uri = data?.data
                if (resultCode != Activity.RESULT_OK || uri == null) {
                    transfer = null
                    pending.promise.resolve(null)
                    return
                }
                Thread {
                    try {
                        if (pending.state != null) {
                            val bytes = BackupArchive.encrypt(pending.state,pending.password,folder,pending.photos)
                            (context.contentResolver.openOutputStream(uri,"wt") ?: error("No file")).use { it.write(bytes) }
                            pending.promise.resolve("saved")
                        } else {
                            val input = context.contentResolver.openInputStream(uri) ?: error("No file")
                            val archive = BackupArchive.decrypt(BackupArchive.read(input),pending.password)
                            val summary = BackupArchive.summary(archive)
                            pendingArchive = archive
                            pending.promise.resolve(summary)
                        }
                    } catch (e: Exception) { pending.promise.reject("archive",e) }
                    finally { transfer = null }
                }.start()
                return
            }
            if (requestCode != request) return
            val (file,promise) = capture ?: return
            capture = null
            if (resultCode != Activity.RESULT_OK) {
                file.delete()
                promise.resolve(null)
                return
            }
            if (scan) {
                Thread {
                    try { promise.resolve(readBarcode(file)) }
                    catch(e:Exception) { promise.reject("barcode",e) }
                    finally { file.delete() }
                }.start()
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

    private fun readBarcode(file: File): String {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.path,bounds)
        var sample = 1
        while (maxOf(bounds.outWidth,bounds.outHeight) / sample > 2400) sample *= 2
        val image = BitmapFactory.decodeFile(file.path,BitmapFactory.Options().apply { inSampleSize = sample })
            ?: error("Invalid camera image")
        val pixels = IntArray(image.width * image.height)
        image.getPixels(pixels,0,image.width,0,0,image.width,image.height)
        val source = RGBLuminanceSource(image.width,image.height,pixels)
        image.recycle()
        val hints = mapOf(DecodeHintType.TRY_HARDER to true,DecodeHintType.POSSIBLE_FORMATS to
            listOf(BarcodeFormat.EAN_13,BarcodeFormat.EAN_8,BarcodeFormat.UPC_A,BarcodeFormat.ITF))
        try {
            return MultiFormatReader().decode(BinaryBitmap(HybridBinarizer(source)),hints).text
        } catch (e: NotFoundException) {
            // Rotate the luminance image to handle portrait photos with a sideways barcode.
            val rotated = IntArray(pixels.size)
            for (y in 0 until source.height) for (x in 0 until source.width) {
                rotated[x*source.height + source.height-1-y] = pixels[y*source.width+x]
            }
            return MultiFormatReader().decode(BinaryBitmap(HybridBinarizer(
                RGBLuminanceSource(source.height,source.width,rotated))),hints).text
        }
    }

    @ReactMethod fun camera(promise: Promise) = startCamera(false,promise)
    @ReactMethod fun scanBarcode(promise: Promise) = startCamera(true,promise)

    private fun startCamera(barcode: Boolean, promise: Promise) {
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
                scan = barcode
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

    @ReactMethod fun exportBackup(state: String, password:String, photos:Boolean, promise:Promise) =
        chooseFile(Transfer(password,state,photos,promise))

    @ReactMethod fun openBackup(password:String, promise:Promise) =
        chooseFile(Transfer(password,null,false,promise))

    private fun chooseFile(pending: Transfer) {
        context.runOnUiQueueThread {
            if (transfer != null) { pending.promise.reject("busy","File picker already open"); return@runOnUiQueueThread }
            val saving = pending.state != null
            try {
                transfer = pending
                pendingArchive = null
                val intent = Intent(if (saving) Intent.ACTION_CREATE_DOCUMENT else Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(if (saving) "application/octet-stream" else "*/*")
                if (saving) intent.putExtra(Intent.EXTRA_TITLE,"NutriPlan-"+System.currentTimeMillis()+".nutri")
                (context.currentActivity ?: error("No foreground screen")).startActivityForResult(intent,if(saving) 5168 else 5169)
            } catch (e: Exception) { transfer = null; pending.promise.reject("picker",e) }
        }
    }

    @ReactMethod fun restoreBackup(promise: Promise) {
        val archive = pendingArchive
        pendingArchive = null
        if (archive == null) { promise.reject("archive","No validated archive"); return }
        Thread {
            try { promise.resolve(BackupArchive.restore(archive,folder)) }
            catch(e: Exception) { promise.reject("archive",e) }
        }.start()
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

    @ReactMethod fun healthAvailable(promise:Promise) = promise.resolve(HealthSessions.available(context))
    @ReactMethod fun exerciseSessions(start:Double,end:Double,promise:Promise) =
        HealthSessions.read(context,start.toLong(),end.toLong(),promise)

    @ReactMethod fun widgetWater(promise:Promise) {
        val result = Arguments.createMap()
        NutriWidget.journal(context).all.forEach { (day,value) -> if (value is Int) result.putInt(day,value) }
        promise.resolve(result)
    }

    @ReactMethod fun reminderSnapshot(eaten:ReadableArray,quietStart:Int,quietEnd:Int) {
        MealAlarm.snapshot(context,(0 until eaten.size()).mapNotNull { eaten.getString(it) }.toSet(),quietStart,quietEnd)
    }

    @ReactMethod fun pulse() {
        context.runOnUiQueueThread { context.currentActivity?.window?.decorView?.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY) }
    }
}
