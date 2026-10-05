import SyncdayCore
import SyncdayUI
import SwiftUI

/// One event drawn the way the day list draws it: soft fill, coloured edge, title.
struct OverlapBlock: View {
    @Environment(\.theme) private var theme
    let item: OverlapItem
    /// Points per minute, for marking where the event is shared.
    let scale: CGFloat
    /// Set on the event itself: the stretches it shares, edged in red.
    let clashes: [OverlapWindow]?
    let height: CGFloat

    private static let timeRoom: CGFloat = 40

    var body: some View {
        let ramp = theme.ramp(item.activity?.color ?? theme.accentKey)
        let isFocus = clashes != nil
        let segment = item.segment

        VStack(alignment: .leading, spacing: 0) {
            Text(item.title).textVariant(.caption).foregroundStyle(Color(ramp.text)).lineLimit(1)
            if !isFocus, height >= Self.timeRoom {
                Text(formatRange(segment.startMinute, segment.endMinute))
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(theme.textSecondary)
                    .lineLimit(1)
            }
        }
        .padding(.leading, 9)
        .padding(.trailing, 6)
        .padding(.vertical, 3)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .background(alignment: .topTrailing) {
            ForEach(mergeSpans(clashes ?? []), id: \.startMinute) { span in
                Rectangle()
                    .fill(theme.danger)
                    .frame(width: 4, height: CGFloat(span.endMinute - span.startMinute) * scale)
                    .offset(y: CGFloat(span.startMinute - segment.startMinute) * scale)
            }
        }
        .background(alignment: .leading) { Rectangle().fill(Color(ramp.base)).frame(width: 3) }
        .background(Color(ramp.soft))
        .clipShape(.rect(cornerRadius: Radius.sm))
        .overlay {
            RoundedRectangle(cornerRadius: Radius.sm)
                .strokeBorder(Color(isFocus ? ramp.base : ramp.border), lineWidth: isFocus ? 1.5 : 1)
        }
    }
}
