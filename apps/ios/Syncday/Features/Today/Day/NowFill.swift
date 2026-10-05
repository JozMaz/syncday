import SwiftUI

/// The share of a running event already behind you, washed in from the top so
/// it runs the same way as time does down the day.
struct NowFill: View {
    let progress: Double?
    let tint: Color

    var body: some View {
        if let progress {
            GeometryReader { proxy in
                tint.opacity(0.14)
                    .frame(height: proxy.size.height * min(1, max(0, progress)))
                    .animation(.smooth(duration: 0.6), value: progress)
            }
            .allowsHitTesting(false)
        }
    }
}
