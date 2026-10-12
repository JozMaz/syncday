import Foundation

/// Pages App Review expects to be reachable from the app and the purchase flow.
enum LegalLink: CaseIterable {
    case support, privacy, terms

    var title: LocalizedStringResource {
        switch self {
        case .support: "Support"
        case .privacy: "Privacy Policy"
        case .terms: "Terms of Use"
        }
    }

    var url: URL {
        switch self {
        case .support: URL(string: "https://getsyncday.com/support")!
        case .privacy: URL(string: "https://getsyncday.com/privacy")!
        // Apple's standard licence agreement, which covers every subscription sold through the App Store.
        case .terms: URL(string: "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/")!
        }
    }
}
