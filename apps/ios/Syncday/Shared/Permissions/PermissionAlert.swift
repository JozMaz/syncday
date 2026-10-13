import SwiftUI

extension View {
    /// Explains a permission an action needed and offers to open Settings.
    func permissionAlert(_ permission: Binding<SystemPermission?>) -> some View {
        alert(
            Text(permission.wrappedValue?.title ?? ""),
            isPresented: Binding { permission.wrappedValue != nil } set: { if !$0 { permission.wrappedValue = nil } },
            presenting: permission.wrappedValue
        ) { _ in
            Button("Open Settings") { SystemPermission.openSettings() }
            Button("Not now", role: .cancel) {}
        } message: { permission in
            Text(permission.message)
        }
    }
}
