package com.josh.syncday

import android.app.Application
import com.josh.syncday.app.AppContainer
import com.josh.syncday.notifications.SyncWork

class SyncdayApplication : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
        container.coordinator.start()
        container.notifications.start()
        container.live.start()
        container.widgets.start()
        SyncWork.schedule(this)
    }
}
