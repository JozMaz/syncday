import UIKit

/// A Memoji sticker or an emoji picked for a profile picture.
enum AvatarGlyph: Equatable {
    case sticker(Data)
    case emoji(String)

    /// What the keyboard just typed: a sticker arrives as an adaptive image
    /// glyph, an emoji as plain text.
    static func picked(in text: NSAttributedString) -> AvatarGlyph? {
        var sticker: Data?
        text.enumerateAttribute(.adaptiveImageGlyph, in: NSRange(location: 0, length: text.length)) { value, _, _ in
            if let glyph = value as? NSAdaptiveImageGlyph { sticker = glyph.imageContent }
        }
        if let sticker { return .sticker(sticker) }
        return text.string.last(where: \.isEmoji).map { .emoji(String($0)) }
    }

    /// The pick centred on a square of the chosen colour, as the JPEG an avatar
    /// upload expects.
    func jpeg(on background: UIColor) -> Data? {
        let side = AvatarImage.side
        let canvas = CGRect(x: 0, y: 0, width: side, height: side)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        let renderer = UIGraphicsImageRenderer(size: canvas.size, format: format)
        switch self {
        case .sticker(let data):
            guard let image = UIImage(data: data), image.size.width > 0, image.size.height > 0 else { return nil }
            return renderer.jpegData(withCompressionQuality: 0.8) { context in
                background.setFill()
                context.fill(canvas)
                image.draw(in: fitted(image.size, in: canvas.insetBy(dx: side * 0.08, dy: side * 0.08)))
            }
        case .emoji(let emoji):
            let text = NSAttributedString(string: emoji, attributes: [.font: UIFont.systemFont(ofSize: side * 0.58)])
            let size = text.size()
            return renderer.jpegData(withCompressionQuality: 0.8) { context in
                background.setFill()
                context.fill(canvas)
                text.draw(at: CGPoint(x: (side - size.width) / 2, y: (side - size.height) / 2))
            }
        }
    }
}

private func fitted(_ size: CGSize, in box: CGRect) -> CGRect {
    let scale = min(box.width / size.width, box.height / size.height)
    let fitted = CGSize(width: size.width * scale, height: size.height * scale)
    return CGRect(
        x: box.midX - fitted.width / 2, y: box.midY - fitted.height / 2, width: fitted.width, height: fitted.height
    )
}

private extension Character {
    var isEmoji: Bool {
        guard let first = unicodeScalars.first else { return false }
        return first.properties.isEmojiPresentation || (first.properties.isEmoji && unicodeScalars.count > 1)
    }
}
