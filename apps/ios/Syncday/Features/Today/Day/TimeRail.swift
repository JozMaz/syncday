import SyncdayCore
import SyncdayUI
import SwiftUI

struct TimeRail: View {
    @Environment(\.theme) private var theme
    let start: Minutes
    let end: Minutes
    /// Faded when the time is only where the day cuts the event off.
    var startFaded = false
    var endFaded = false
    let tint: Color

    var body: some View {
        VStack(alignment: .leading) {
            label(start, faded: startFaded)
            Spacer(minLength: 0)
            label(end, faded: endFaded)
        }
        .padding(.vertical, 2)
        .frame(width: CardLayout.railWidth, alignment: .leading)
        .background(alignment: .trailing) {
            Capsule()
                .fill(tint.opacity(0.35))
                .frame(width: 2)
                .padding(.vertical, 18)
                .padding(.trailing, 7)
        }
    }

    private func label(_ minute: Minutes, faded: Bool) -> some View {
        Text(formatMinutes(minute))
            .textVariant(.mono)
            .foregroundStyle(faded ? theme.textTertiary : theme.textSecondary)
    }
}

extension TimeRail {
    init(segment: DaySegment, tint: Color) {
        self.init(
            start: segment.startMinute, end: segment.endMinute, startFaded: segment.continuesFromPrevDay,
            endFaded: segment.continuesToNextDay, tint: tint
        )
    }
}
