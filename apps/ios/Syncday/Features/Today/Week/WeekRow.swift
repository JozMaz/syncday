import SyncdayCore
import SyncdayUI
import SwiftUI

/// One week of the strip; the selection only shows on the week that holds it,
/// and glides between days the way Calendar moves its selection.
struct WeekRow: View {
    private static let dot: CGFloat = 36
    /// Monday first, in the person's language.
    private static let letters: [String] = {
        let symbols = Calendar.current.veryShortStandaloneWeekdaySymbols
        return Array(symbols[1...] + symbols[..<1])
    }()

    @Environment(\.theme) private var theme
    @Namespace private var selection
    let monday: LocalDate
    let date: LocalDate
    let today: LocalDate
    let select: (LocalDate) -> Void

    var body: some View {
        HStack(spacing: 0) {
            ForEach(0..<7, id: \.self) { index in
                cell(monday.adding(days: index), letter: Self.letters[index])
            }
        }
        .animation(.spring(duration: 0.35, bounce: 0.2), value: date)
    }

    private func cell(_ day: LocalDate, letter: String) -> some View {
        let selected = day == date
        return Button { select(day) } label: {
            VStack(spacing: Spacing.xs) {
                Text(letter).textVariant(.caption).foregroundStyle(theme.textTertiary)
                Text("\(day.day)")
                    .textVariant(.callout)
                    .foregroundStyle(selected ? theme.onAccent : theme.text)
                    .frame(width: Self.dot, height: Self.dot)
                    .background {
                        if selected {
                            Circle().fill(theme.accent).matchedGeometryEffect(id: "selection", in: selection)
                        }
                    }
                    .overlay {
                        if day == today { Circle().strokeBorder(theme.accent, lineWidth: 1.5) }
                    }
            }
            .frame(maxWidth: .infinity)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? .isSelected : [])
        // The day is stepped by swiping, which VoiceOver cannot do on the list.
        .accessibilityAction(named: Text("Previous day")) { select(date.adding(days: -1)) }
        .accessibilityAction(named: Text("Next day")) { select(date.adding(days: 1)) }
    }
}
