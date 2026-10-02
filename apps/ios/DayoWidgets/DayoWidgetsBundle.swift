import SwiftUI
import WidgetKit

@main
struct DayoWidgetsBundle: WidgetBundle {
    var body: some Widget {
        CurrentActivityWidget()
        HabitsWidget()
        TimerLiveActivity()
    }
}
