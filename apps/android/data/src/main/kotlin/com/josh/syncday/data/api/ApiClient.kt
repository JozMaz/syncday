package com.josh.syncday.data.api

import com.josh.syncday.data.auth.Session
import com.josh.syncday.data.db.wireJson
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.DeserializationStrategy
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException
import java.util.concurrent.TimeUnit

/**
 * Talks to the Syncday API as the signed-in person. A 401 refreshes the session
 * once, shared by every call waiting on it: the server rotates the refresh token
 * on each use and treats a reused one as stolen, so two refreshes at once would
 * end the session.
 */
class ApiClient(
    val baseUrl: String,
    private val session: Session,
    private val language: () -> String,
    /** The phone and build, sent with every request so the admin can tell which are in use. */
    private val client: Map<String, String> = emptyMap(),
    private val onSignedOut: () -> Unit,
) {
    private val http = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .cache(null)
        .build()
    private val refreshLock = Mutex()
    private val jsonType = "application/json".toMediaType()

    suspend fun <T> get(path: String, result: DeserializationStrategy<T>, auth: Boolean = true): T =
        decode(call("GET", path, null, auth), result)

    suspend fun <T> send(method: String, path: String, body: JsonElement?, result: DeserializationStrategy<T>, auth: Boolean = true): T =
        decode(call(method, path, body, auth), result)

    /** For calls whose answer carries nothing the app needs. */
    suspend fun send(method: String, path: String, body: JsonElement? = null, auth: Boolean = true) {
        call(method, path, body, auth)
    }

    /** An avatar or other path the server hands out, made absolute. */
    fun absolute(path: String?): String? = path?.let { if (it.startsWith("http")) it else baseUrl.trimEnd('/') + it }

    private fun <T> decode(text: String, result: DeserializationStrategy<T>): T = wireJson.decodeFromString(result, text.ifEmpty { "{}" })

    private suspend fun call(method: String, path: String, body: JsonElement?, auth: Boolean): String {
        if (!auth) return execute(method, path, body, null).body
        val token = session.tokens?.accessToken ?: throw SignedOutException()
        val first = execute(method, path, body, token)
        if (first.status != 401) return first.body
        val fresh = refresh(token)
        return execute(method, path, body, fresh).also { if (it.status == 401) throw SignedOutException() }.body
    }

    private suspend fun refresh(spent: String): String = refreshLock.withLock {
        val current = session.tokens ?: throw SignedOutException()
        if (current.accessToken != spent) return current.accessToken
        val answer = try {
            execute("POST", "/v1/auth/refresh", JsonObject(mapOf("refreshToken" to kotlinx.serialization.json.JsonPrimitive(current.refreshToken))), null)
        } catch (error: ApiException) {
            if (error.status == 401) {
                session.clear()
                onSignedOut()
                throw SignedOutException()
            }
            throw error
        }
        val tokens = wireJson.decodeFromString(Tokens.serializer(), answer.body)
        session.store(tokens)
        tokens.accessToken
    }

    private class Answer(val status: Int, val body: String)

    private suspend fun execute(method: String, path: String, body: JsonElement?, token: String?): Answer = withContext(Dispatchers.IO) {
        val payload = body?.toString()?.toRequestBody(jsonType)
        val request = Request.Builder()
            .url(baseUrl.trimEnd('/') + path)
            .method(method, payload ?: if (method == "GET") null else "".toRequestBody(jsonType))
            .header("Accept-Language", language())
            .header("Content-Type", "application/json")
            .apply { client.forEach { (name, value) -> header(name, value) } }
            .apply { if (token != null) header("Authorization", "Bearer $token") }
            .build()
        val response = try {
            http.newCall(request).execute()
        } catch (error: IOException) {
            throw OfflineException(error)
        }
        response.use {
            val text = it.body.string()
            when {
                it.isSuccessful -> Answer(it.code, text)
                it.code == 401 && token != null -> Answer(401, text)
                else -> {
                    val error = runCatching { wireJson.decodeFromString(ErrorBody.serializer(), text) }.getOrNull()
                    if (it.code >= 500 && error?.error.isNullOrEmpty()) throw OfflineException()
                    throw ApiException(it.code, error?.error?.ifEmpty { null } ?: "Something went wrong", error?.code, error?.fields.orEmpty())
                }
            }
        }
    }
}
