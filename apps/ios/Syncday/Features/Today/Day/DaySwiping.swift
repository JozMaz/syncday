import SyncdayCore
import SwiftUI

extension View {
    /// Swiping the day sideways moves to the next or previous one.
    func daySwiping(date: LocalDate, select: @escaping (LocalDate) -> Void) -> some View {
        modifier(DaySwiping(date: date, select: select))
    }
}

/// The content follows the finger; past the threshold it leaves and the next
/// or previous day comes in from the other side. A day changed any other way,
/// in the week or back to today, slides in from the side it lies on too.
private struct DaySwiping: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var slide = DaySlide()
    @State private var leaving = false
    let date: LocalDate
    let select: (LocalDate) -> Void

    func body(content: Content) -> some View {
        content
            .environment(\.daySlide, slide)
            .onGeometryChange(for: CGFloat.self, of: \.size.width) { slide.width = $0 }
            .gesture(HorizontalPan(changed: follow, ended: settle))
            .onChange(of: date) { old, new in arrive(from: new > old ? 1 : -1) }
    }

    private func follow(_ translation: CGFloat) {
        guard !leaving else { return }
        slide.offset = translation
    }

    private func settle(_ translation: CGFloat, _ velocity: CGFloat) {
        guard !leaving else { return }
        let step = daySwipeStep(translation: translation, velocity: velocity, width: slide.width)
        guard step != 0 else {
            withAnimation(.spring(duration: 0.3, bounce: 0.2)) { slide.offset = 0 }
            return
        }
        let next = date.adding(days: step)
        guard !reduceMotion else { return select(next) }
        leaving = true
        withAnimation(.easeOut(duration: 0.16)) {
            slide.offset = -CGFloat(step) * slide.width
        } completion: {
            leaving = false
            select(next)
        }
    }

    private func arrive(from side: CGFloat) {
        var instant = Transaction()
        instant.disablesAnimations = true
        withTransaction(instant) {
            slide.offset = reduceMotion ? 0 : side * 56
            slide.shown = 0
        }
        withAnimation(.spring(duration: 0.34, bounce: 0.12)) {
            slide.offset = 0
            slide.shown = 1
        }
    }
}
