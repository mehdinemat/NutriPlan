package com.nutriplan.app

import android.net.Uri
import android.util.Base64
import org.json.JSONObject
import java.io.File
import java.io.InputStream
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

internal object BackupArchive {
    private const val limit = 32 * 1024 * 1024
    private val format = "NUTRIPLAN1".toByteArray(Charsets.US_ASCII)
    private val random = SecureRandom()

    private fun key(password: String, salt: ByteArray): SecretKeySpec {
        // The platform factory for SHA-256 is available from API 26.
        if (android.os.Build.VERSION.SDK_INT < 26) {
            val mac = javax.crypto.Mac.getInstance("HmacSHA256")
            mac.init(SecretKeySpec(password.toByteArray(Charsets.UTF_8),"HmacSHA256"))
            var block = mac.doFinal(salt + byteArrayOf(0,0,0,1))
            val output = block.clone()
            repeat(599_999) {
                block = mac.doFinal(block)
                for (i in output.indices) output[i] = (output[i].toInt() xor block[i].toInt()).toByte()
            }
            return SecretKeySpec(output,"AES")
        }
        val spec = PBEKeySpec(password.toCharArray(), salt, 600_000, 256)
        try {
            return SecretKeySpec(SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded, "AES")
        } finally { spec.clearPassword() }
    }

    fun read(input: InputStream): ByteArray = input.use {
        val buffer = java.io.ByteArrayOutputStream()
        val chunk = ByteArray(8192)
        while (true) {
            val size = it.read(chunk)
            if (size == -1) break
            require(buffer.size() + size <= limit)
            buffer.write(chunk, 0, size)
        }
        buffer.toByteArray()
    }

    fun encrypt(state: String, password: String, folder: File, includePhotos: Boolean): ByteArray {
        require(password.length >= 8)
        val payload = JSONObject(state)
        val entries = payload.getJSONArray("entries")
        var imageBytes = 0L
        for (i in 0 until entries.length()) {
            val entry = entries.getJSONObject(i)
            val path = Uri.parse(entry.optString("photoUri")).path
            entry.remove("photoUri")
            if (!includePhotos || path == null) continue
            val file = File(path).canonicalFile
            require(file.parentFile == folder.canonicalFile && file.name.startsWith("meal-") && file.isFile)
            imageBytes += file.length()
            require(imageBytes <= 20 * 1024 * 1024)
            entry.put("photoData", Base64.encodeToString(file.readBytes(), Base64.NO_WRAP))
        }
        val salt = ByteArray(16).also(random::nextBytes)
        val nonce = ByteArray(12).also(random::nextBytes)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, key(password, salt), GCMParameterSpec(128, nonce))
        cipher.updateAAD(format)
        val plain = JSONObject().put("created",System.currentTimeMillis()).put("plan",payload).toString().toByteArray()
        require(plain.size + 64 <= limit)
        return format + salt + nonce + cipher.doFinal(plain)
    }

    fun decrypt(encrypted: ByteArray, password: String): JSONObject {
        val n = format.size
        require(encrypted.size > n + 28 + 16 && encrypted.copyOfRange(0,n).contentEquals(format))
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, key(password, encrypted.copyOfRange(n,n+16)), GCMParameterSpec(128,encrypted.copyOfRange(n+16,n+28)))
        cipher.updateAAD(format)
        return JSONObject(cipher.doFinal(encrypted,n+28,encrypted.size-n-28).toString(Charsets.UTF_8))
    }

    fun summary(archive: JSONObject): String {
        val plan = JSONObject(archive.getJSONObject("plan").toString())
        val entries = plan.getJSONArray("entries")
        var bytes = 0L
        for (i in 0 until entries.length()) {
            val entry = entries.getJSONObject(i)
            val photo = entry.optString("photoData")
            if (photo.isNotEmpty()) bytes += Base64.decode(photo, Base64.NO_WRAP).size
            entry.remove("photoData")
            entry.remove("photoUri")
        }
        return JSONObject().put("created",archive.getLong("created")).put("photoBytes",bytes).put("plan",plan).toString()
    }

    fun restore(archive: JSONObject, folder: File): String {
        val plan = JSONObject(archive.getJSONObject("plan").toString())
        val entries = plan.getJSONArray("entries")
        val created = mutableListOf<File>()
        try {
            folder.mkdirs()
            for (i in 0 until entries.length()) {
                val entry = entries.getJSONObject(i)
                val photo = entry.optString("photoData")
                entry.remove("photoData")
                entry.remove("photoUri")
                if (photo.isEmpty()) continue
                val file = File.createTempFile("meal-", ".jpg", folder)
                created.add(file)
                file.writeBytes(Base64.decode(photo, Base64.NO_WRAP))
                entry.put("photoUri", Uri.fromFile(file).toString())
            }
            return plan.toString()
        } catch (error: Exception) {
            created.forEach { it.delete() }
            throw error
        }
    }
}
