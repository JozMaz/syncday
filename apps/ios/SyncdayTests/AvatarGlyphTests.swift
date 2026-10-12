import Testing
import UIKit
@testable import Syncday

@MainActor
struct AvatarGlyphTests {
    @Test func takesTheEmojiTheKeyboardTyped() {
        #expect(AvatarGlyph.picked(in: NSAttributedString(string: "😀")) == .emoji("😀"))
        #expect(AvatarGlyph.picked(in: NSAttributedString(string: "👩🏽‍💻")) == .emoji("👩🏽‍💻"))
        #expect(AvatarGlyph.picked(in: NSAttributedString(string: "a1#")) == nil)
    }

    @Test func drawsAnEmojiAsASquareUploadableJpeg() throws {
        let data = try #require(AvatarGlyph.emoji("🐶").jpeg(on: .systemTeal))
        let image = try #require(UIImage(data: data))
        #expect(image.size == CGSize(width: AvatarImage.side, height: AvatarImage.side))
    }

    @Test func drawsAStickerFromItsImageData() throws {
        let sticker = UIGraphicsImageRenderer(size: CGSize(width: 60, height: 40)).pngData { context in
            UIColor.red.setFill()
            context.fill(CGRect(x: 0, y: 0, width: 60, height: 40))
        }
        let data = try #require(AvatarGlyph.sticker(sticker).jpeg(on: .white))
        #expect(UIImage(data: data)?.size == CGSize(width: AvatarImage.side, height: AvatarImage.side))
        #expect(AvatarGlyph.sticker(Data([1, 2, 3])).jpeg(on: .white) == nil)
    }
}
