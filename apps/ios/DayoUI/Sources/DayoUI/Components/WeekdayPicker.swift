import DayoCore
import SwiftUI

/// The days named in words above a row of round toggles, the way the system's
/// own schedules are set. At least one day always stays on: an empty week
/// would be a thing that never happens.
public struct WeekdayPicker: View {
    @Environment(\.theme) private var theme
    @Binding private var mask: WeekdayMask
    private let start: Weekday
    private let hint: LocalizedStringKey?

    public init(_ mask: Binding<WeekdayMask>, start: Weekday = .monday, hint: LocalizedStringKey? = nil) {
        _mask = mask
        self.start = start
        self.hint = hint
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: Spacing.md) {
            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(mask.describe(from: start)).textVariant(.headline).contentTransition(.numericText())
                if let hint { Text(hint).textVariant(.callout).foregroundStyle(theme.textSecondary) }
            }
            HStack(spacing: Spacing.xs) {
                ForEach(Weekday.ordered(from: start), id: \.self) { day in
                    toggle(day)
                }
            }
            .padding(Spacing.sm)
            .background(theme.surface, in: .capsule)
        }
        .sensoryFeedback(.selection, trigger: mask)
        .animation(.snappy, value: mask)
    }

    private func toggle(_ day: Weekday) -> some View {
        let selected = mask.contains(day)
        return Button {
            var next = mask
            if selected { next.remove(WeekdayMask(day)) } else { next.insert(WeekdayMask(day)) }
            if !next.isEmpty { mask = next }
        } label: {
            Text(day.letter)
                .textVariant(.headline)
                .foregroundStyle(selected ? theme.onAccent : theme.text)
                .frame(maxWidth: 46)
                .aspectRatio(1, contentMode: .fit)
                .background(selected ? theme.accent : theme.surfaceSunken, in: .circle)
        }
        .buttonStyle(.plain)
        .frame(maxWidth: .infinity)
        .accessibilityLabel(day.longName)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}
