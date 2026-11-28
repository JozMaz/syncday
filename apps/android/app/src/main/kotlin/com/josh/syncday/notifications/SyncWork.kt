package com.josh.syncday.notifications

import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.josh.syncday.SyncdayApplication
import com.josh.syncday.data.sync.SyncOutcome
import java.util.concurrent.TimeUnit

/**
 * Background work: sending a change made from a notification once there is a
 * connection, and every few hours pulling what others changed and rolling the
 * reminders forward, as the iPhone's background refresh does.
 */
class SyncWork(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val container = (applicationContext as SyncdayApplication).container
        if (!container.session.isSignedIn) return Result.success()
        val outcome = container.sync.sync()
        container.notifications.replan()
        return if (outcome == SyncOutcome.Offline && tags.contains(SEND)) Result.retry() else Result.success()
    }

    companion object {
        private const val SEND = "send"
        private const val REFRESH = "refresh"

        fun enqueue(context: Context) {
            val request = OneTimeWorkRequestBuilder<SyncWork>()
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .addTag(SEND)
                .build()
            WorkManager.getInstance(context).enqueueUniqueWork(SEND, ExistingWorkPolicy.REPLACE, request)
        }

        fun schedule(context: Context) {
            val request = PeriodicWorkRequestBuilder<SyncWork>(6, TimeUnit.HOURS).addTag(REFRESH).build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(REFRESH, ExistingPeriodicWorkPolicy.KEEP, request)
        }
    }
}
