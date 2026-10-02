import UIKit

enum AvatarImage {
    static let side: CGFloat = 512
    static let quality: CGFloat = 0.7

    /// Crops the middle square and scales it down, so nothing large is ever uploaded.
    static func squareJPEG(_ data: Data) -> Data? {
        guard let image = UIImage(data: data) else { return nil }
        let shortest = min(image.size.width, image.size.height)
        guard shortest > 0 else { return nil }
        let target = min(side, shortest)
        let scale = target / shortest
        let drawn = CGSize(width: image.size.width * scale, height: image.size.height * scale)
        let origin = CGPoint(x: (target - drawn.width) / 2, y: (target - drawn.height) / 2)

        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        let renderer = UIGraphicsImageRenderer(size: CGSize(width: target, height: target), format: format)
        return renderer.jpegData(withCompressionQuality: quality) { _ in
            image.draw(in: CGRect(origin: origin, size: drawn))
        }
    }
}
