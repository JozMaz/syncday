package com.josh.syncday.ui.root

import android.content.Context
import com.josh.syncday.R
import com.josh.syncday.core.auth.FieldError
import com.josh.syncday.core.auth.PASSWORD_MIN_LENGTH
import com.josh.syncday.data.api.ApiException
import com.josh.syncday.data.api.OfflineException

/** A form error in the person's language. */
fun Context.say(error: FieldError): String = when (error) {
    FieldError.EmailRequired -> getString(R.string.error_email_required)
    FieldError.EmailInvalid -> getString(R.string.error_email_invalid)
    FieldError.PasswordRequired -> getString(R.string.error_password_required)
    FieldError.PasswordTooShort -> resources.getQuantityString(R.plurals.error_password_short, PASSWORD_MIN_LENGTH, PASSWORD_MIN_LENGTH)
    FieldError.PasswordTooLong -> getString(R.string.error_password_long)
    FieldError.EnterPassword -> getString(R.string.error_enter_password)
    FieldError.RepeatPassword -> getString(R.string.error_repeat_password)
    FieldError.PasswordsDiffer -> getString(R.string.error_passwords_differ)
    FieldError.FirstNameRequired -> getString(R.string.error_first_required)
    FieldError.FirstNameTooLong -> getString(R.string.error_first_long)
    FieldError.LastNameRequired -> getString(R.string.error_last_required)
    FieldError.LastNameTooLong -> getString(R.string.error_last_long)
}

/** What went wrong with a request, ready to show: the server already words its refusals. */
fun Context.say(error: Throwable): String = when (error) {
    is OfflineException -> getString(R.string.error_offline)
    is ApiException -> error.message ?: ""
    else -> error.message ?: error.toString()
}
