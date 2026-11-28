@file:Suppress("EnumEntryName")

package com.josh.syncday.core.domain

import kotlinx.serialization.Serializable

/** What the person said Syncday is for. It changes which benefits come first, never what is allowed. */
@Serializable
enum class AccountType {
    personal, family, business, group;

    val color: ColorKey
        get() = when (this) {
            personal -> ColorKey.blue
            family -> ColorKey.pink
            business -> ColorKey.indigo
            group -> ColorKey.teal
        }

    /** Types built around other people start by creating a group for them. */
    val createsGroup: Boolean get() = this != personal
}
