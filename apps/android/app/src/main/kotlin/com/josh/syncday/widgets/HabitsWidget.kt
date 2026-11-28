package com.josh.syncday.widgets

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.glance.currentState
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.LocalContext
import androidx.glance.LocalSize
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.LinearProgressIndicator
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.provideContent
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import com.josh.syncday.R
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.habits.HabitUnit
import com.josh.syncday.ui.habitAmount

/** The day's goals with how far each has got; a Pro extra, as on iPhone. */
class HabitsWidget : GlanceAppWidget() {
    override val sizeMode = SizeMode.Responsive(setOf(SMALL, MEDIUM))

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val first = habitsEntry(context)
        provideContent {
            // A running session is redrawn, not restarted, so each update reloads by its version.
            val version = currentState(WIDGET_VERSION)
            val entry by produceState(first, version) { if (version != null) value = habitsEntry(context) }
            Content(entry)
        }
    }

    override suspend fun providePreview(context: Context, widgetCategory: Int) {
        val water = context.getString(R.string.amount_of, context.habitAmount(1250, HabitUnit.ml), context.habitAmount(2000, HabitUnit.ml))
        val steps = context.getString(R.string.amount_of, context.habitAmount(5400, HabitUnit.steps), context.habitAmount(8000, HabitUnit.steps))
        val entry = HabitsEntry(
            listOf(
                HabitItem(context.getString(R.string.habit_water), "drop.fill", ColorKey.sky, 0.62f, water, 5),
                HabitItem(context.getString(R.string.unit_steps), "figure.walk", ColorKey.green, 0.68f, steps, 3),
            ),
            locked = false,
        )
        provideContent { Content(entry) }
    }

    companion object {
        val SMALL = DpSize(110.dp, 110.dp)
        val MEDIUM = DpSize(250.dp, 110.dp)
    }
}

class HabitsWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget = HabitsWidget()
}

@Composable
private fun Content(entry: HabitsEntry?) {
    val context = LocalContext.current
    val small = LocalSize.current.width < HabitsWidget.MEDIUM.width
    val shown = entry?.habits.orEmpty().take(if (small) 2 else 4)
    Column(GlanceModifier.widgetCard().clickable(openApp(context))) {
        if (entry == null || entry.locked || shown.isEmpty()) {
            Symbol("drop.fill", ColorKey.sky, 22.dp)
            Spacer(GlanceModifier.height(6.dp))
            Line(context.getString(if (entry?.locked == true) R.string.widget_habits_locked else R.string.widget_add_habit), 13.sp, FontWeight.Medium)
            return@Column
        }
        shown.forEachIndexed { index, item ->
            if (index > 0) Spacer(GlanceModifier.height(if (small) 8.dp else 10.dp))
            HabitRow(item, showsAmount = !small)
        }
    }
}

@Composable
private fun HabitRow(item: HabitItem, showsAmount: Boolean) {
    Column(GlanceModifier.fillMaxWidth()) {
        Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Symbol(item.symbol, item.color, 13.dp)
            Spacer(GlanceModifier.width(5.dp))
            Line(item.name, 12.sp, FontWeight.Medium, modifier = GlanceModifier.defaultWeight())
            if (item.streak >= 2) {
                Symbol("flame.fill", ColorKey.orange, 11.dp)
                Line("${item.streak}", 11.sp, FontWeight.Medium, color = WidgetColors.streak)
            }
        }
        Spacer(GlanceModifier.height(4.dp))
        LinearProgressIndicator(item.progress, GlanceModifier.fillMaxWidth().height(5.dp), color = WidgetColors.base(item.color), backgroundColor = WidgetColors.track)
        if (showsAmount) {
            Spacer(GlanceModifier.height(3.dp))
            Line(item.amount, 11.sp, color = WidgetColors.secondary)
        }
    }
}
