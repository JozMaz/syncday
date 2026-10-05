import UIKit

enum AvatarImage {
    nonisolated static let side: CGFloat = 512
    static let mimeType = "image/jpeg"

    /// The centre square of the picture, scaled down and compressed, so nothing
    /// large is ever uploaded. The system picker has no crop step of its own.
    /// Runs off the main actor: decoding a full-size photo takes a moment.
    @concurrent nonisolated static func prepare(_ data: Data) async -> Data? {
        guard let image = UIImage(data: data), image.size.width > 0, image.size.height > 0 else { return nil }
        let shortest = min(image.size.width, image.size.height)
        let scale = min(side, shortest) / shortest
        let output = CGSize(width: shortest * scale, height: shortest * scale)
        let drawn = CGSize(width: image.size.width * scale, height: image.size.height * scale)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        let square = UIGraphicsImageRenderer(size: output, format: format).image { _ in
            image.draw(in: CGRect(
                x: (output.width - drawn.width) / 2, y: (output.height - drawn.height) / 2,
                width: drawn.width, height: drawn.height
            ))
        }
        return square.jpegData(compressionQuality: 0.7)
    }
}
