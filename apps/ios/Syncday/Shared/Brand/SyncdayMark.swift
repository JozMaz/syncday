import SwiftUI

/// The app icon drawn from its own SVG layers on their 1024-point grid: the
/// background, the D, and the two blocks of time inside it. Shapes rather than
/// an image, so it stays sharp at any size and the blocks can grow into place.
struct SyncdayMark: View, Animatable {
    var choice = AppIconChoice()
    var size: CGFloat = 88
    /// How far the blocks have grown, 0 to 1; the lower one follows the upper.
    var blocks: CGFloat = 1

    var animatableData: CGFloat {
        get { blocks }
        set { blocks = newValue }
    }

    private static let upper = CGRect(x: 436, y: 356, width: 272, height: 140)
    private static let lower = CGRect(x: 436, y: 532, width: 200, height: 140)

    var body: some View {
        ZStack(alignment: .topLeading) {
            choice.backgroundColor
            IconLetter().fill(.white)
            block(Self.upper, grown: min(1, blocks * 1.6))
            block(Self.lower, grown: max(0, blocks * 1.6 - 0.6))
        }
        .frame(width: size, height: size)
        .clipShape(.rect(cornerRadius: size * 0.2237, style: .continuous))
        .accessibilityHidden(true)
    }

    private func block(_ rect: CGRect, grown: CGFloat) -> some View {
        let unit = size / 1024
        return RoundedRectangle(cornerRadius: 36 * unit)
            .fill(choice.blocksColor)
            .frame(width: rect.width * unit * grown, height: rect.height * unit)
            .offset(x: rect.minX * unit, y: rect.minY * unit)
            .opacity(grown > 0 ? 1 : 0)
    }
}

/// The D from layer2-D.svg: a rounded upright on the left, a half circle on the right.
nonisolated private struct IconLetter: Shape {
    func path(in rect: CGRect) -> Path {
        Path { path in
            path.move(to: CGPoint(x: 344, y: 216))
            path.addLine(to: CGPoint(x: 532, y: 216))
            path.addArc(center: CGPoint(x: 532, y: 512), radius: 296, startAngle: .degrees(-90), endAngle: .degrees(90), clockwise: false)
            path.addLine(to: CGPoint(x: 344, y: 808))
            path.addArc(center: CGPoint(x: 344, y: 764), radius: 44, startAngle: .degrees(90), endAngle: .degrees(180), clockwise: false)
            path.addLine(to: CGPoint(x: 300, y: 260))
            path.addArc(center: CGPoint(x: 344, y: 260), radius: 44, startAngle: .degrees(180), endAngle: .degrees(270), clockwise: false)
            path.closeSubpath()
        }
        .applying(CGAffineTransform(scaleX: rect.width / 1024, y: rect.height / 1024))
    }
}
