// The SF Symbols the story draws outside the app's own screens, as PNGs:
// swift symbols.swift <out dir>
import AppKit

let scale: CGFloat = 3
let symbols: [(file: String, name: String, hex: Int, size: CGFloat)] = [
    ("breakfast", "cup.and.saucer.fill", 0xC36F27, 22),
    ("drive", "car.fill", 0x459AB7, 22),
    ("lunch", "fork.knife", 0xAF7F29, 22),
    ("gym", "figure.strengthtraining.traditional", 0xCD5F57, 22),
    ("dinner", "takeoutbag.and.cup.and.straw.fill", 0x9F8269, 22),
    ("work", "laptopcomputer", 0x5387E0, 22),
    ("call", "phone.fill", 0x3E9B5C, 22),
    ("groceries", "cart.fill", 0xAF7F29, 22),
    ("message", "bubble.left.fill", 0x459AB7, 22),
    ("bill", "bolt.fill", 0xAF7F29, 22),
    ("form", "doc.text.fill", 0x5387E0, 22),
    ("gift", "gift.fill", 0xCD5F57, 22),
    ("check", "checkmark", 0xFFFFFF, 17),
    ("app-calendar", "calendar", 0xFFFFFF, 18),
    ("app-work", "briefcase.fill", 0xFFFFFF, 18),
    ("app-reminder", "checklist", 0xFFFFFF, 18),
    ("app-group", "person.3.fill", 0xFFFFFF, 16),
    ("app-bill", "bolt.fill", 0xFFFFFF, 18),
    ("app-phone", "phone.fill", 0xFFFFFF, 18),
    ("lock", "lock.fill", 0x1C1C1E, 15),
]

let out = URL(fileURLWithPath: CommandLine.arguments[1])
for symbol in symbols {
    let colour = NSColor(
        red: CGFloat(symbol.hex >> 16 & 0xFF) / 255, green: CGFloat(symbol.hex >> 8 & 0xFF) / 255,
        blue: CGFloat(symbol.hex & 0xFF) / 255, alpha: 1
    )
    let config = NSImage.SymbolConfiguration(pointSize: symbol.size * scale, weight: .semibold)
        .applying(NSImage.SymbolConfiguration(paletteColors: [colour]))
    let image = NSImage(systemSymbolName: symbol.name, accessibilityDescription: nil)!.withSymbolConfiguration(config)!
    let rep = NSBitmapImageRep(
        bitmapDataPlanes: nil, pixelsWide: Int(image.size.width.rounded(.up)), pixelsHigh: Int(image.size.height.rounded(.up)),
        bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0
    )!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    image.draw(in: NSRect(origin: .zero, size: image.size))
    NSGraphicsContext.restoreGraphicsState()
    try rep.representation(using: .png, properties: [:])!.write(to: out.appendingPathComponent("\(symbol.file).png"))
}
print("wrote \(symbols.count) symbols")
