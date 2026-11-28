package com.josh.syncday.notifications

import android.os.Bundle
import com.josh.syncday.core.notifications.NotificationKind
import com.josh.syncday.core.notifications.PlannedNotification

/** A planned notification packed into an alarm, and read back when it goes off. */
data class Payload(
    val id: String,
    val kind: NotificationKind,
    val title: String,
    val body: String,
    val action: String?,
    val actionLabel: String?,
    val slot: String?,
    val data: Map<String, String>,
) {
    /** Where it is shown; a newer one with the same tag replaces it. */
    val tag: String get() = slot ?: id

    companion object {
        private const val ID = "n.id"
        private const val KIND = "n.kind"
        private const val TITLE = "n.title"
        private const val BODY = "n.body"
        private const val ACTION = "n.action"
        private const val LABEL = "n.label"
        private const val SLOT = "n.slot"
        private const val DATA = "n.data"

        fun of(note: PlannedNotification, actionLabel: String?) = Bundle().apply {
            putString(ID, note.id)
            putString(KIND, note.kind.name)
            putString(TITLE, note.title)
            putString(BODY, note.body)
            putString(ACTION, note.action?.takeIf { actionLabel != null })
            putString(LABEL, actionLabel)
            putString(SLOT, note.slot)
            putBundle(DATA, Bundle().apply { note.data.forEach { (key, value) -> putString(key, value) } })
        }

        fun read(extras: Bundle?): Payload? {
            extras ?: return null
            val kind = extras.getString(KIND)?.let { name -> NotificationKind.entries.firstOrNull { it.name == name } } ?: return null
            val data = extras.getBundle(DATA)
            return Payload(
                id = extras.getString(ID) ?: return null,
                kind = kind,
                title = extras.getString(TITLE).orEmpty(),
                body = extras.getString(BODY).orEmpty(),
                action = extras.getString(ACTION),
                actionLabel = extras.getString(LABEL),
                slot = extras.getString(SLOT),
                data = data?.keySet()?.associateWith { data.getString(it).orEmpty() }.orEmpty(),
            )
        }
    }
}
