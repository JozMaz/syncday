import SwiftUI

extension View {
    /// Fades and lifts into place a beat after the item before it.
    func staggeredAppear(index: Int, step: Double = 0.07) -> some View {
        modifier(StaggeredAppear(delay: Double(index) * step))
    }
}

private struct StaggeredAppear: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var isVisible = false
    let delay: Double

    func body(content: Content) -> some View {
        content
            .opacity(isVisible ? 1 : 0)
            .offset(y: isVisible || reduceMotion ? 0 : 12)
            .onAppear {
                withAnimation(.smooth(duration: 0.35).delay(delay)) { isVisible = true }
            }
    }
}
