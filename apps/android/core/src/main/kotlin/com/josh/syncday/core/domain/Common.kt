@file:Suppress("EnumEntryName")

package com.josh.syncday.core.domain

import kotlinx.serialization.KSerializer
import kotlinx.serialization.Serializable
import kotlinx.serialization.descriptors.PrimitiveKind
import kotlinx.serialization.descriptors.PrimitiveSerialDescriptor
import kotlinx.serialization.encoding.Decoder
import kotlinx.serialization.encoding.Encoder
import java.time.LocalDate

/**
 * Timestamps stay ISO-8601 strings, as the server sends them: they compare
 * correctly as text, which is all last-write-wins merging needs.
 */
typealias Timestamp = String

/** Every synced row: its id, when it was made and changed, and whether it is gone. */
interface SyncRow {
    val id: String
    val createdAt: Timestamp
    val updatedAt: Timestamp
    val deletedAt: Timestamp?
    val isDeleted: Boolean get() = deletedAt != null
}

/** A row that can belong to a group, signed by whoever wrote it. */
interface SharedRow : SyncRow {
    val groupId: String?
    val authorId: String?
}

/** Ordered around the hue wheel so the picker reads as a spectrum. Wire names, so lower case. */
@Serializable
enum class ColorKey {
    red, coral, orange, amber, lime, green, mint, teal, cyan, sky, blue,
    indigo, violet, purple, magenta, pink, rose, brown, sand, slate, graphite;

    companion object {
        /** The app's own accent: a short list, since it tints the whole interface. */
        val accents = listOf(blue, indigo, purple, pink, red, orange, green)
    }
}

@Serializable
enum class ThemeMode { system, light, dark }

/** Full-app looks beyond the accent. `default` is the free one. */
@Serializable
enum class ThemeId { default, midnight, paper, forest, rose }

@Serializable
enum class Priority { none, high }

/** Team is Pro with room for big groups, so everything Pro unlocks it unlocks too. */
@Serializable
enum class Plan {
    free, pro, team;

    /** Higher is more: when two sources disagree, the better plan wins. */
    val rank: Int get() = ordinal
    val isPaid: Boolean get() = this != free
}

/** `YYYY-MM-DD` on the wire. */
object DaySerializer : KSerializer<LocalDate> {
    override val descriptor = PrimitiveSerialDescriptor("LocalDate", PrimitiveKind.STRING)
    override fun serialize(encoder: Encoder, value: LocalDate) = encoder.encodeString(value.toString())
    override fun deserialize(decoder: Decoder): LocalDate = LocalDate.parse(decoder.decodeString())
}

typealias Day = @Serializable(with = DaySerializer::class) LocalDate
