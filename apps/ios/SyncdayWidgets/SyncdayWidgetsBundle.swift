import SwiftUI
import WidgetKit

@main
struct SyncdayWidgetsBundle: WidgetBundle {
    var body: some Widget {
        CurrentActivityWidget()
        HabitsWidget()
        TimerLiveActivity()
    }
}
