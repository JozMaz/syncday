import Foundation
import SyncdayCore

extension ColorKey {
    /// The colour's name for VoiceOver.
    public var spokenName: String {
        switch self {
        case .red: String(localized: "Red", comment: "Colour name, read by VoiceOver")
        case .coral: String(localized: "Coral", comment: "Colour name, read by VoiceOver")
        case .orange: String(localized: "Orange", comment: "Colour name, read by VoiceOver")
        case .amber: String(localized: "Amber", comment: "Colour name, read by VoiceOver")
        case .lime: String(localized: "Lime", comment: "Colour name, read by VoiceOver")
        case .green: String(localized: "Green", comment: "Colour name, read by VoiceOver")
        case .mint: String(localized: "Mint", comment: "Colour name, read by VoiceOver")
        case .teal: String(localized: "Teal", comment: "Colour name, read by VoiceOver")
        case .cyan: String(localized: "Cyan", comment: "Colour name, read by VoiceOver")
        case .sky: String(localized: "Sky blue", comment: "Colour name, read by VoiceOver")
        case .blue: String(localized: "Blue", comment: "Colour name, read by VoiceOver")
        case .indigo: String(localized: "Indigo", comment: "Colour name, read by VoiceOver")
        case .violet: String(localized: "Violet", comment: "Colour name, read by VoiceOver")
        case .purple: String(localized: "Purple", comment: "Colour name, read by VoiceOver")
        case .magenta: String(localized: "Magenta", comment: "Colour name, read by VoiceOver")
        case .pink: String(localized: "Pink", comment: "Colour name, read by VoiceOver")
        case .rose: String(localized: "Rose", comment: "Colour name, read by VoiceOver")
        case .brown: String(localized: "Brown", comment: "Colour name, read by VoiceOver")
        case .sand: String(localized: "Sand", comment: "Colour name, read by VoiceOver")
        case .slate: String(localized: "Slate", comment: "Colour name, read by VoiceOver")
        case .graphite: String(localized: "Graphite", comment: "Colour name, read by VoiceOver")
        }
    }
}
