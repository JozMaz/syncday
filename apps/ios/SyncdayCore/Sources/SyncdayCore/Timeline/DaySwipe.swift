import Foundation

/// How fast a flick has to be, in points per second, to count without a long drag.
public let daySwipeFlickSpeed = 500.0

/// A pan across the day takes over only when it moves mostly sideways; anything
/// steeper stays a scroll. That, and the distance a pan needs before it starts,
/// is what keeps a twitch from changing the day.
public func startsDaySwipe(dx: Double, dy: Double) -> Bool {
    abs(dx) > abs(dy) * 1.3
}

/// Where a swipe across the day lands when the finger lifts: the next day (+1),
/// the one before (−1), or back where it was (0). A flick decides by its own
/// direction, since a fast one is recognised late and has barely moved; a
/// flick back against a drag cancels it. Without a flick it takes a third of
/// the width.
public func daySwipeStep(translation: Double, velocity: Double, width: Double) -> Int {
    guard width > 0 else { return 0 }
    if abs(velocity) > daySwipeFlickSpeed {
        let back = abs(translation) > 16 && (velocity < 0) != (translation < 0)
        return back ? 0 : velocity < 0 ? 1 : -1
    }
    guard abs(translation) > width / 3 else { return 0 }
    return translation < 0 ? 1 : -1
}
