import SyncdayCore
import SyncdayUI
import SwiftUI
import UIKit

/// The app icon as two choices: the colour behind the D and the colour of the
/// blocks inside it. Every pair is an icon bundled by scripts/make-app-icons.py,
/// whose colours and keys these must match.
struct AppIconChoice: Hashable {
    enum Background: String, CaseIterable, Identifiable {
        case blue, indigo, pink, orange, green, graphite

        var id: Self { self }

        var hex: UInt32 {
            switch self {
            case .blue: 0x4A86E4
            case .indigo: 0x5B5BD6
            case .pink: 0xE2558F
            case .orange: 0xEF8A3A
            case .green: 0x2FA36B
            case .graphite: 0x2C2C30
            }
        }

        /// The app's accent of the same colour; graphite has none.
        var accent: ColorKey? {
            switch self {
            case .blue: .blue
            case .indigo: .indigo
            case .pink: .pink
            case .orange: .orange
            case .green: .green
            case .graphite: nil
            }
        }

        var name: LocalizedStringKey {
            switch self {
            case .blue: "Blue"
            case .indigo: "Indigo"
            case .pink: "Pink"
            case .orange: "Orange"
            case .green: "Green"
            case .graphite: "Graphite"
            }
        }
    }

    enum Blocks: String, CaseIterable, Identifiable {
        case match, coral, amber, mint

        var id: Self { self }

        /// Nil for the background's own colour, as on the original icon.
        var hex: UInt32? {
            switch self {
            case .match: nil
            case .coral: 0xFF6B5E
            case .amber: 0xF5B82E
            case .mint: 0x3CC98A
            }
        }

        var name: LocalizedStringKey {
            switch self {
            case .match: "Same as background"
            case .coral: "Coral"
            case .amber: "Amber"
            case .mint: "Mint"
            }
        }
    }

    var background = Background.blue
    var blocks = Blocks.match

    /// Nil for the primary icon.
    var iconName: String? {
        background == .blue && blocks == .match ? nil : "AppIcon-\(background.rawValue)-\(blocks.rawValue)"
    }

    init(background: Background = .blue, blocks: Blocks = .match) {
        self.background = background
        self.blocks = blocks
    }

    /// Reads back the icon iOS is showing.
    init(iconName: String?) {
        let parts = iconName?.split(separator: "-").map(String.init) ?? []
        guard parts.count == 3, let background = Background(rawValue: parts[1]), let blocks = Blocks(rawValue: parts[2]) else {
            self.init()
            return
        }
        self.init(background: background, blocks: blocks)
    }

    /// The icon on the Home Screen right now.
    static var current: AppIconChoice {
        #if DEBUG
        if let demo = DemoMode.icon { return demo }
        #endif
        return AppIconChoice(iconName: UIApplication.shared.alternateIconName)
    }

    var backgroundColor: Color { Color(RGB(hex: background.hex)) }
    var blocksColor: Color { Color(RGB(hex: blocks.hex ?? background.hex)) }
}
