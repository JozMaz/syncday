package com.josh.syncday.core

import java.security.SecureRandom

typealias Id = String

private val random = SecureRandom()

/**
 * UUIDv7: time-ordered, so ids made on the phone stay index-friendly on the
 * server and never need remapping after a sync.
 */
fun newId(nowMillis: Long = System.currentTimeMillis()): Id {
    val bytes = ByteArray(16).also(random::nextBytes)
    for (index in 0 until 6) bytes[index] = (nowMillis shr (8 * (5 - index))).toByte()
    bytes[6] = ((bytes[6].toInt() and 0x0F) or 0x70).toByte()
    bytes[8] = ((bytes[8].toInt() and 0x3F) or 0x80).toByte()
    val hex = bytes.joinToString("") { "%02x".format(it) }
    return listOf(0..7, 8..11, 12..15, 16..19, 20..31).joinToString("-") { hex.substring(it) }
}

/** Milliseconds since 1970 in the first 48 bits of a UUIDv7. */
fun timestampOf(id: Id): Long? = id.replace("-", "").take(12).toLongOrNull(16)
