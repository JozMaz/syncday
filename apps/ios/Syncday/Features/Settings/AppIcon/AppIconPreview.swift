import SwiftUI

/// The app icon drawn the way the icon files draw it, in the chosen colours.
struct AppIconPreview: View {
    let choice: AppIconChoice
    var size: CGFloat = 120

    var body: some View {
        Canvas { context, canvas in
            let scale = canvas.width / 1024
            context.scaleBy(x: scale, y: scale)
            context.fill(Path(CGRect(x: 0, y: 0, width: 1024, height: 1024)), with: .color(choice.backgroundColor))
            context.fill(letter, with: .color(.white))
            for block in [CGRect(x: 436, y: 356, width: 272, height: 140), CGRect(x: 436, y: 532, width: 200, height: 140)] {
                context.fill(Path(roundedRect: block, cornerRadius: 36), with: .color(choice.blocksColor))
            }
        }
        .frame(width: size, height: size)
        .clipShape(.rect(cornerRadius: size * 0.2237, style: .continuous))
        .shadow(color: .black.opacity(0.18), radius: size * 0.08, y: size * 0.04)
        .accessibilityHidden(true)
    }

    /// The D from layer2-D.svg: a rounded upright on the left, a half circle on the right.
    private var letter: Path {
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
    }
}
