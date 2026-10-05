import ActivityKit
import SyncdayCore
import SyncdayUI
import SwiftUI
import WidgetKit

struct TimerLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: TimerActivityAttributes.self) { context in
            TimerBanner(timer: context.state)
                .padding(16)
                .activityBackgroundTint(nil)
        } dynamicIsland: { context in
            let timer = context.state
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    HStack(spacing: 6) {
                        TimerSymbol(timer: timer, size: 18)
                        Caption(LocalizedStringKey(timer.label))
                    }
                    .padding(.leading, 6)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    TimerClock(timer: timer, size: 22).padding(.trailing, 6)
                }
                DynamicIslandExpandedRegion(.center) {
                    Text(timer.title).font(.system(size: 15, weight: .semibold)).lineLimit(1)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    TimerBar(timer: timer).padding(.horizontal, 8).padding(.bottom, 6)
                }
            } compactLeading: {
                TimerSymbol(timer: timer, size: 14)
            } compactTrailing: {
                TimerClock(timer: timer, size: 14).frame(maxWidth: 52)
            } minimal: {
                TimerSymbol(timer: timer, size: 13)
            }
        }
    }
}
