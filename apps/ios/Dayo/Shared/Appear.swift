import SwiftUI

extension View {
    /// Fades and lifts the view in when it first shows, `order` steps after the
    /// first, so a list arrives one row at a time.
    func appearing(order: Int = 0, stagger: TimeInterval = 0.06) -> some View {
        modifier(Appear(delay: Double(order) * stagger))
    }
}

private struct Appear: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var shown = false
    let delay: Double

    func body(content: Content) -> some View {
        content
            .opacity(shown ? 1 : 0)
            .offset(y: shown || reduceMotion ? 0 : 12)
            .onAppear {
                withAnimation(.spring(duration: 0.45).delay(delay)) { shown = true }
            }
    }
}
