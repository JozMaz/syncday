import SwiftUI

/// How far the day's content is pulled sideways and how much of it shows.
/// Everything that belongs to the day moves together; the scope and the week
/// above it stay put.
struct DaySlide: Equatable {
    var offset: CGFloat = 0
    var shown: Double = 1
    var width: CGFloat = 0

    /// Fades a little as it is pulled away, so the day being left reads as leaving.
    var opacity: Double {
        guard width > 0 else { return shown }
        return shown * (1 - min(abs(offset) / width, 1) * 0.5)
    }
}

extension EnvironmentValues {
    @Entry var daySlide = DaySlide()
}

extension View {
    /// Moves with the day when it is swiped or changes.
    func slidesWithDay() -> some View {
        modifier(SlidesWithDay())
    }
}

private struct SlidesWithDay: ViewModifier {
    @Environment(\.daySlide) private var slide

    func body(content: Content) -> some View {
        content
            .offset(x: slide.offset)
            .opacity(slide.opacity)
    }
}
