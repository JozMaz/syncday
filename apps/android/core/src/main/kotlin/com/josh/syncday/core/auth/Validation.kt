package com.josh.syncday.core.auth

import com.josh.syncday.core.groups.isEmail

/** What can be wrong with a form field; the app says it in the person's language. */
enum class FieldError {
    EmailRequired, EmailInvalid, PasswordRequired, PasswordTooShort, PasswordTooLong, EnterPassword,
    RepeatPassword, PasswordsDiffer, FirstNameRequired, FirstNameTooLong, LastNameRequired, LastNameTooLong,
}

const val PASSWORD_MIN_LENGTH = 8
const val PASSWORD_MAX_LENGTH = 200
const val NAME_MAX_LENGTH = 80

private fun emailError(email: String): FieldError? = when {
    email.isBlank() -> FieldError.EmailRequired
    !isEmail(email) -> FieldError.EmailInvalid
    else -> null
}

private fun passwordError(password: String): FieldError? = when {
    password.isEmpty() -> FieldError.PasswordRequired
    password.length < PASSWORD_MIN_LENGTH -> FieldError.PasswordTooShort
    password.length > PASSWORD_MAX_LENGTH -> FieldError.PasswordTooLong
    // Nothing but spaces passes a length check and then cannot be typed back reliably.
    password.isBlank() -> FieldError.PasswordRequired
    else -> null
}

private fun confirmationError(confirm: String, password: String): FieldError? = when {
    confirm.isEmpty() -> FieldError.RepeatPassword
    confirm != password -> FieldError.PasswordsDiffer
    else -> null
}

enum class Field { Email, Password, ConfirmPassword, FirstName, LastName }

fun validateRegistration(email: String, password: String, confirm: String): Map<Field, FieldError> = buildMap {
    emailError(email)?.let { put(Field.Email, it) }
    passwordError(password)?.let { put(Field.Password, it) }
    confirmationError(confirm, password)?.let { put(Field.ConfirmPassword, it) }
}

fun validateCredentials(email: String, password: String): Map<Field, FieldError> = buildMap {
    emailError(email)?.let { put(Field.Email, it) }
    if (password.isEmpty()) put(Field.Password, FieldError.EnterPassword)
}

fun validateNewPassword(password: String, confirm: String): Map<Field, FieldError> = buildMap {
    passwordError(password)?.let { put(Field.Password, it) }
    confirmationError(confirm, password)?.let { put(Field.ConfirmPassword, it) }
}

fun validateProfile(firstName: String, lastName: String, namesRequired: Boolean = true): Map<Field, FieldError> = buildMap {
    if (namesRequired && firstName.isBlank()) put(Field.FirstName, FieldError.FirstNameRequired)
    else if (firstName.trim().length > NAME_MAX_LENGTH) put(Field.FirstName, FieldError.FirstNameTooLong)
    if (namesRequired && lastName.isBlank()) put(Field.LastName, FieldError.LastNameRequired)
    else if (lastName.trim().length > NAME_MAX_LENGTH) put(Field.LastName, FieldError.LastNameTooLong)
}

/** The longest text the server keeps in each field, in UTF-16 units as JavaScript counts. */
object TextLimit {
    const val NAME = 80
    const val GROUP_NAME = 60
    const val TITLE = 200
    const val NOTES = 20000
    const val NOTE_TEXT = 2000
    const val CHECKLIST_TEXT = 500
    const val FEEDBACK = 4000
}

/** The longest start within `limit` UTF-16 units that never splits a surrogate pair. */
fun String.clipped(limit: Int): String {
    if (length <= limit) return this
    var end = limit
    if (end > 0 && Character.isHighSurrogate(this[end - 1])) end--
    return substring(0, end)
}
