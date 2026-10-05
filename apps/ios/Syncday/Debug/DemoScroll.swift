import SwiftUI

extension View {
    /// Demo mode only: once open, scrolls the form to the row tagged with
    /// `SYNCDAY_DEMO_SCROLL`'s value, so a screenshot can show what is below the fold.
    func demoScroll() -> some View {
        ScrollViewReader { proxy in
            task {
                guard let target = DemoToday.scrollTarget else { return }
                try? await Task.sleep(for: .seconds(1))
                proxy.scrollTo(target, anchor: .top)
            }
        }
    }
}
