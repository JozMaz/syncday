import SwiftUI

extension Color {
    /// A calendar's colour from `#RRGGBB`, grey when it cannot be read.
    init(calendarHex hex: String) {
        let value = UInt32(hex.trimmingCharacters(in: CharacterSet(charactersIn: "#")), radix: 16) ?? 0x8E8E93
        self.init(
            .sRGB, red: Double((value >> 16) & 0xFF) / 255, green: Double((value >> 8) & 0xFF) / 255,
            blue: Double(value & 0xFF) / 255
        )
    }
}

enum CalendarLink {
    /// Opens Apple's Calendar at the moment given.
    static func url(at date: Date) -> URL? {
        URL(string: "calshow:\(Int(date.timeIntervalSinceReferenceDate))")
    }
}
