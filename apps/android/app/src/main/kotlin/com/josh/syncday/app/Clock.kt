package com.josh.syncday.app

import com.josh.syncday.core.time.minuteOfDay
import com.josh.syncday.core.time.today
import com.josh.syncday.core.timeline.Moment
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

/** "Now" for the timeline, moved on at the top of every minute and whenever the app comes back. */
class Clock(scope: CoroutineScope) {
    private val _moment = MutableStateFlow(read())
    val moment: StateFlow<Moment> = _moment.asStateFlow()

    init {
        scope.launch {
            while (true) {
                delay(60_000L - System.currentTimeMillis() % 60_000L + 50)
                refresh()
            }
        }
    }

    fun refresh() {
        _moment.value = read()
    }

    private fun read() = Moment(today(), minuteOfDay())
}
