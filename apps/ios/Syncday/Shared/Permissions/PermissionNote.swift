import SyncdayUI
import SwiftUI

/// A note that stays while a permission is off, checked again whenever the app
/// comes back, so it goes away as soon as the switch in Settings is flipped.
struct PermissionNote: View {
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.theme) private var theme
    @State private var isOff = false
    let permission: SystemPermission

    var body: some View {
        Group {
            if isOff {
                HStack(alignment: .firstTextBaseline, spacing: Spacing.sm) {
                    Image(systemName: "exclamationmark.triangle.fill").foregroundStyle(.orange)
                    VStack(alignment: .leading, spacing: Spacing.xs) {
                        Text(permission.note).textVariant(.caption).foregroundStyle(theme.textSecondary)
                        Button("Open Settings", action: SystemPermission.openSettings)
                            .textVariant(.caption)
                            .fontWeight(.semibold)
                            .buttonStyle(.plain)
                            .foregroundStyle(theme.accent)
                    }
                }
                .transition(.opacity)
            }
        }
        .animation(.snappy, value: isOff)
        .task(id: scenePhase) {
            if scenePhase == .active { isOff = !(await permission.isOn()) }
        }
    }
}
