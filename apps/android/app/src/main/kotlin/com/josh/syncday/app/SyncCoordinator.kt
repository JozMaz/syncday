package com.josh.syncday.app

import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.ProcessLifecycleOwner
import com.josh.syncday.data.sync.SyncOutcome
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.filter
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.Dispatchers

/**
 * When to sync: soon after the app opens, a moment after the last local change
 * settles, whenever it comes back to the screen, and again half a minute after
 * finding no connection.
 */
@OptIn(FlowPreview::class)
class SyncCoordinator(private val container: AppContainer) : DefaultLifecycleObserver {
    private var retry: Job? = null

    fun start() {
        container.queries.pendingCount
            .debounce(1_500)
            .filter { it > 0 && container.session.isSignedIn }
            .onEach { syncNow() }
            .launchIn(container.scope)
        container.scope.launch {
            withContext(Dispatchers.Main) { ProcessLifecycleOwner.get().lifecycle.addObserver(this@SyncCoordinator) }
        }
    }

    override fun onStart(owner: LifecycleOwner) {
        container.clock.refresh()
        container.scope.launch {
            delay(1_500)
            syncNow()
        }
    }

    fun syncNow() {
        if (!container.session.isSignedIn) return
        container.scope.launch {
            val outcome = container.sync.sync()
            if (outcome == SyncOutcome.Offline) {
                retry?.cancel()
                retry = container.scope.launch {
                    delay(30_000)
                    syncNow()
                }
            }
            if (outcome is SyncOutcome.Synced && outcome.pulled > 0) runCatching { container.auth.refreshAccount() }
        }
    }
}
