import SwiftUI

extension View {
    /// Demo mode only: once open, scrolls the form to the row tagged with
    /// `SYNCDAY_DEMO_SCROLL`'s value, so a screenshot can show what is below the fold,
    /// or to `SYNCDAY_DEMO_OFFSET` points, so a scroll can be filmed frame by frame.
    func demoScroll() -> some View {
        ScrollViewReader { proxy in
            task {
                guard let target = DemoToday.scrollTarget else { return }
                try? await Task.sleep(for: .seconds(1))
                proxy.scrollTo(target, anchor: .top)
            }
            #if DEBUG
            .background(DemoOffsetProbe())
            #endif
        }
    }
}

#if DEBUG
/// Finds the scroll view it sits behind and moves it as a finger would, so the
/// title, the bars and the edge blur behave exactly as in a real scroll.
private struct DemoOffsetProbe: UIViewRepresentable {
    func makeUIView(context: Context) -> ProbeView { ProbeView() }
    func updateUIView(_ view: ProbeView, context: Context) {}

    final class ProbeView: UIView {
        override func didMoveToWindow() {
            super.didMoveToWindow()
            isUserInteractionEnabled = false
            guard window != nil, let offset = DemoToday.scrollOffset else { return }
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [weak self] in self?.scroll(to: offset) }
        }

        private func scroll(to offset: CGFloat) {
            guard let window else { return }
            let mine = convert(bounds, to: window)
            let candidates = scrollViews(in: window).filter { $0.contentSize.height > $0.bounds.height }
            let best = candidates.max { overlap($0, mine, window) < overlap($1, mine, window) }
            guard let scrollView = best, overlap(scrollView, mine, window) > 0 else { return }
            let top = -scrollView.adjustedContentInset.top
            let bottom = scrollView.contentSize.height + scrollView.adjustedContentInset.bottom - scrollView.bounds.height
            scrollView.setContentOffset(CGPoint(x: scrollView.contentOffset.x, y: min(top + offset, bottom)), animated: false)
        }

        private func overlap(_ scrollView: UIScrollView, _ rect: CGRect, _ window: UIWindow) -> CGFloat {
            let visible = scrollView.convert(scrollView.bounds, to: window).intersection(rect)
            return visible.isNull ? 0 : visible.width * visible.height
        }

        private func scrollViews(in view: UIView) -> [UIScrollView] {
            view.subviews.flatMap { child in ((child as? UIScrollView).map { [$0] } ?? []) + scrollViews(in: child) }
        }
    }
}
#endif
