import DayoCore
import DayoUI
import SwiftUI

/// Starts a focus round on this event. The focus screen gates itself, so a
/// free account lands on its explanation rather than a dead end.
struct FocusRow: View {
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme
    let detail: EventDetail

    var body: some View {
        Button {
            router.present(.focus(seed))
        } label: {
            HStack {
                Label {
                    Text("Focus").foregroundStyle(theme.text)
                } icon: {
                    Image(systemName: "timer").symbolEffect(.bounce, options: .nonRepeating)
                }
                Spacer()
                Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(theme.textTertiary)
            }
        }
    }

    private var seed: FocusSeed {
        let end = detail.occurrence.map { toInstant($0.date, $0.startMinute + $0.durationMin, in: .current) }
        return FocusSeed(
            ruleId: detail.rule.id, activityId: detail.activity?.id ?? detail.rule.activityId, title: detail.title,
            endsAt: end ?? .now.addingTimeInterval(TimeInterval(detail.durationMin * 60))
        )
    }
}
