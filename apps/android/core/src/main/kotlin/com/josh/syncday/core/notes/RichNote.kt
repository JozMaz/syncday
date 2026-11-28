package com.josh.syncday.core.notes

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.contentOrNull

/**
 * A note is plain text, or the iPhone's formatted note stored as
 * `{"v":1,"b":[…]}`. This app shows formatted notes as text and leaves them
 * untouched, so their formatting survives.
 */
fun isRichNote(notes: String?): Boolean = notes?.trimStart()?.startsWith("{\"v\":") == true

/** One paragraph of a note: its text and how it is listed, for drawing. */
data class NoteLine(val text: String, val style: String?, val list: String?, val indent: Int)

fun noteLines(notes: String?): List<NoteLine> {
    if (notes.isNullOrEmpty()) return emptyList()
    if (!isRichNote(notes)) return notes.split("\n").map { NoteLine(it, null, null, 0) }
    val root = runCatching { Json.parseToJsonElement(notes).jsonObject }.getOrNull() ?: return listOf(NoteLine(notes, null, null, 0))
    var number = 0
    return root["b"]?.jsonArray.orEmpty().map { element ->
        val block = element as? JsonObject ?: JsonObject(emptyMap())
        val text = block["r"]?.jsonArray.orEmpty().joinToString("") { run -> run.jsonObject["t"]?.jsonPrimitive?.contentOrNull ?: "" }
        val list = block["l"]?.jsonPrimitive?.contentOrNull
        val indent = block["i"]?.jsonPrimitive?.intOrNull ?: 0
        number = if (list == "number") number + 1 else 0
        val marker = when (list) {
            "bullet" -> "•  "
            "dash" -> "–  "
            "number" -> "$number.  "
            else -> ""
        }
        NoteLine(marker + text, block["s"]?.jsonPrimitive?.contentOrNull, list, indent)
    }
}

/** The note as plain text, for previews and searches. */
fun notePlainText(notes: String?): String = noteLines(notes).joinToString("\n") { it.text }.trim()

