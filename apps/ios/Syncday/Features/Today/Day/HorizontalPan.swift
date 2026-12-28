import SyncdayCore
import SwiftUI
import UIKit

/// A pan that starts only when the finger moves mostly sideways. The vertical
/// scroll it sits in waits for that decision, so a scroll never turns into a
/// swipe halfway or the other way round, and rows that scroll sideways on their
/// own keep their touches.
struct HorizontalPan: UIGestureRecognizerRepresentable {
    let changed: (CGFloat) -> Void
    let ended: (_ translation: CGFloat, _ velocity: CGFloat) -> Void

    func makeCoordinator(converter: CoordinateSpaceConverter) -> Coordinator { Coordinator() }

    func makeUIGestureRecognizer(context: Context) -> UIPanGestureRecognizer {
        let pan = UIPanGestureRecognizer()
        pan.maximumNumberOfTouches = 1
        pan.delegate = context.coordinator
        return pan
    }

    func handleUIGestureRecognizerAction(_ pan: UIPanGestureRecognizer, context: Context) {
        switch pan.state {
        case .changed:
            changed(pan.translation(in: pan.view).x)
        case .ended:
            ended(pan.translation(in: pan.view).x, pan.velocity(in: pan.view).x)
        case .cancelled, .failed:
            ended(0, 0)
        default:
            break
        }
    }

    final class Coordinator: NSObject, UIGestureRecognizerDelegate {
        private var touchedSideScroller = false

        func gestureRecognizer(_ recognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
            touchedSideScroller = touch.view?.isInSideScroller(below: recognizer.view) ?? false
            return true
        }

        func gestureRecognizerShouldBegin(_ recognizer: UIGestureRecognizer) -> Bool {
            guard !touchedSideScroller, let pan = recognizer as? UIPanGestureRecognizer else { return false }
            let velocity = pan.velocity(in: pan.view)
            return startsDaySwipe(dx: velocity.x, dy: velocity.y)
        }

        func gestureRecognizer(
            _ recognizer: UIGestureRecognizer, shouldBeRequiredToFailBy other: UIGestureRecognizer
        ) -> Bool {
            guard let scroll = other.view as? UIScrollView, other === scroll.panGestureRecognizer else { return false }
            return !scroll.scrollsSideways
        }
    }
}

private extension UIScrollView {
    var scrollsSideways: Bool { contentSize.width > bounds.width + 1 }
}

private extension UIView {
    func isInSideScroller(below root: UIView?) -> Bool {
        var view: UIView? = self
        while let current = view, current !== root {
            if let scroll = current as? UIScrollView, scroll.scrollsSideways { return true }
            view = current.superview
        }
        return false
    }
}
