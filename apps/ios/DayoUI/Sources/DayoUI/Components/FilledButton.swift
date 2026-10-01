import SwiftUI

/// The one primary action on a screen.
public struct FilledButton: View {
    @Environment(\.theme) private var theme
    @Environment(\.isEnabled) private var isEnabled
    private let title: LocalizedStringKey
    private let isBusy: Bool
    private let action: () -> Void

    public init(_ title: LocalizedStringKey, isBusy: Bool = false, action: @escaping () -> Void) {
        self.title = title
        self.isBusy = isBusy
        self.action = action
    }

    public var body: some View {
        Button(action: action) {
            ZStack {
                Text(title).opacity(isBusy ? 0 : 1)
                if isBusy { ProgressView().tint(theme.onAccent) }
            }
            .font(.headline)
            .foregroundStyle(theme.onAccent)
            .frame(maxWidth: .infinity, minHeight: 50)
            .background(theme.accent.opacity(isEnabled ? 1 : 0.4), in: .rect(cornerRadius: Radius.md))
        }
        .buttonStyle(.plain)
        .disabled(isBusy)
        .sensoryFeedback(.impact(weight: .medium), trigger: isBusy) { _, busy in busy }
    }
}
