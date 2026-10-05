import SyncdayCore
import SyncdayUI
import SwiftUI

struct TimeRail: View {
    @Environment(\.theme) private var theme
    let segment: DaySegment
    let tint: Color

    var body: some View {
        VStack(alignment: .leading) {
            label(segment.startMinute, faded: segment.continuesFromPrevDay)
            Spacer(minLength: 0)
            label(segment.endMinute, faded: segment.continuesToNextDay)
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
