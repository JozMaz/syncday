import SyncdayCore
import SyncdayUI
import SwiftUI

extension RsvpAnswer {
    var title: LocalizedStringKey {
        switch self {
        case .going: "Going"
        case .maybe: "Maybe"
        case .no: "Not going"
        }
    }

    var symbol: String {
        switch self {
        case .going: "checkmark.circle.fill"
        case .maybe: "questionmark.circle.fill"
        case .no: "xmark.circle.fill"
        }
    }

    var colour: ColorKey {
        switch self {
        case .going: .green
        case .maybe: .amber
        case .no: .red
        }
    }
}

struct RsvpButton: View {
    @Environment(\.theme) private var theme
    @State private var taps = 0
    let answer: RsvpAnswer
    let selected: Bool
    let count: Int
    let action: () -> Void

    var body: some View {
        let ramp = theme.ramp(answer.colour)
        Button {
            taps += 1
            action()
        } label: {
            HStack(spacing: Spacing.xs) {
                Image(systemName: answer.symbol).font(.system(size: 15, weight: .semibold)).symbolMotion(.bounce, trigger: selected)
                Text(answer.title)
                if count > 0 { Text("\(count)").contentTransition(.numericText()) }
            }
            .textVariant(.callout)
            .lineLimit(1)
            .minimumScaleFactor(0.8)
            .foregroundStyle(Color(selected ? ramp.onBase : ramp.text))
            .frame(maxWidth: .infinity)
            .padding(.vertical, 10)
            .background(Color(selected ? ramp.base : ramp.soft), in: .rect(cornerRadius: Radius.md))
            .overlay(RoundedRectangle(cornerRadius: Radius.md).strokeBorder(Color(selected ? ramp.base : ramp.border)))
        }
        .buttonStyle(.pressable)
        .animation(.snappy, value: selected)
        .animation(.snappy, value: count)
        .sensoryFeedback(.impact(weight: .medium), trigger: taps)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}
