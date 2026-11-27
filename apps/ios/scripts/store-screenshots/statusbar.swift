import AppKit

// An iPhone Pro Max status bar at 3x: 440 pt wide, cut at 47 pt so it never reaches a sheet's top edge.
// swift statusbar.swift <out.png> [clock, 9:41 by default]
let scale: CGFloat = 3
let widthPt: CGFloat = 440
let heightPt: CGFloat = 47
let islandCentre: CGFloat = 29.6
let timeCentreX: CGFloat = 78
let iconsCentreX: CGFloat = 361

let pixels = NSSize(width: widthPt * scale, height: heightPt * scale)
let rep = NSBitmapImageRep(
    bitmapDataPlanes: nil, pixelsWide: Int(pixels.width), pixelsHigh: Int(pixels.height), bitsPerSample: 8,
    samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0
)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)

let centreFromBottom = pixels.height - islandCentre * scale

let font = NSFont.systemFont(ofSize: 19 * scale, weight: .semibold)
let clock = CommandLine.arguments.count > 2 ? CommandLine.arguments[2] : "9:41"
let time = NSAttributedString(string: clock, attributes: [.font: font, .foregroundColor: NSColor.black])
let baseline = centreFromBottom - font.capHeight / 2
time.draw(at: NSPoint(x: timeCentreX * scale - time.size().width / 2, y: baseline + font.descender))

func symbol(_ name: String, value: Double, pointSize: CGFloat, colours: [NSColor]) -> NSImage {
    let image = NSImage(systemSymbolName: name, variableValue: value, accessibilityDescription: nil)!
    let config = NSImage.SymbolConfiguration(pointSize: pointSize * scale, weight: .semibold)
        .applying(NSImage.SymbolConfiguration(paletteColors: colours))
    return image.withSymbolConfiguration(config)!
}

let icons = [
    symbol("cellularbars", value: 1, pointSize: 14, colours: [.black]),
    symbol("wifi", value: 1, pointSize: 15, colours: [.black]),
    symbol("battery.100percent", value: 1, pointSize: 17, colours: [.black, NSColor.black.withAlphaComponent(0.4)]),
]
let gap: CGFloat = 6 * scale
let total = icons.reduce(0) { $0 + $1.size.width } + gap * CGFloat(icons.count - 1)
var x = iconsCentreX * scale - total / 2
for icon in icons {
    icon.draw(in: NSRect(x: x, y: centreFromBottom - icon.size.height / 2, width: icon.size.width, height: icon.size.height))
    x += icon.size.width + gap
}

NSGraphicsContext.restoreGraphicsState()
let out = URL(fileURLWithPath: CommandLine.arguments[1])
try! rep.representation(using: .png, properties: [:])!.write(to: out)
print("wrote \(Int(pixels.width))x\(Int(pixels.height))")
