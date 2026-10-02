import SwiftUI

extension View {
    /// Rises and fades in when first shown; `index` staggers a list so it
    /// resolves in sequence rather than all at once.
    func appear(index: Int = 0, stagger: Double = 0.028) -> some View {
        modifier(Appear(delay: Double(min(index, Appear.maxStaggered)) * stagger))
    }
}

private struct Appear: ViewModifier {
    /// Past this many rows the wait would be noticeable, so the rest arrive together.
    static let maxStaggered = 12

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var shown = false
    let delay: Double

    func body(content: Content) -> some View {
        content
            .opacity(shown ? 1 : 0)
            .offset(y: shown || reduceMotion ? 0 : 8)
            .onAppear {
                withAnimation(.easeOut(duration: 0.26).delay(delay)) { shown = true }
            }
    }
}
