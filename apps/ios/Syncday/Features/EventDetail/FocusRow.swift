import SyncdayCore
import SyncdayUI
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
                    Image(systemName: "timer").fontWeight(.semibold).symbolMotion(.bounce)
                }
                Spacer()
                Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(theme.textTertiary)
            }
        }
    }

    /// Like the old app, the detail starts a round with no end of its own; only
    /// the Now card ties focus to when the event finishes.
    private var seed: FocusSeed {
        FocusSeed(
            ruleId: detail.rule.id, activityId: detail.activity?.id ?? detail.rule.activityId, title: detail.title, endsAt: nil
        )
    }
}
