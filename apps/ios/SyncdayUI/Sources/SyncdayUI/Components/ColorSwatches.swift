import SyncdayCore
import SwiftUI

/// The palette as round swatches. Locked colours show a lock and report the
/// tap instead of choosing. `scheme` draws the swatches as they look in that
/// scheme rather than the current one.
public struct ColorSwatches: View {
    @Environment(\.theme) private var theme
    @Binding private var value: ColorKey
    private let options: [ColorKey]
    private let scheme: Scheme?
    private let isLocked: (ColorKey) -> Bool
    private let onLocked: (ColorKey) -> Void

    public init(
        _ value: Binding<ColorKey>, options: [ColorKey] = ColorKey.allCases, scheme: Scheme? = nil,
        isLocked: @escaping (ColorKey) -> Bool = { _ in false }, onLocked: @escaping (ColorKey) -> Void = { _ in }
    ) {
        _value = value
        self.options = options
        self.scheme = scheme
        self.isLocked = isLocked
        self.onLocked = onLocked
    }

    public var body: some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 34, maximum: 44), spacing: Spacing.sm)], spacing: Spacing.sm) {
            ForEach(options, id: \.self) { key in
                swatch(key)
            }
        }
        .sensoryFeedback(.selection, trigger: value)
    }

    private func swatch(_ key: ColorKey) -> some View {
        let ramp = key.ramp(scheme ?? theme.scheme)
        let locked = isLocked(key)
        let selected = key == value && !locked
        return Button {
            if locked { onLocked(key) } else { value = key }
        } label: {
            Circle()
                .fill(Color(ramp.base))
                .frame(width: 34, height: 34)
                .overlay {
                    if locked {
                        Image(systemName: "lock.fill").font(.system(size: 12)).foregroundStyle(Color(ramp.onBase))
                    }
                }
                .overlay { if selected { Circle().strokeBorder(theme.text, lineWidth: 3) } }
                .opacity(locked ? 0.55 : 1)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(key.rawValue.capitalized)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}
