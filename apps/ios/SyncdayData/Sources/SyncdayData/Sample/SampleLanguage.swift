#if DEBUG
import Foundation

/// The sample in the language the app runs in, so a Czech or Polish screenshot
/// shows a Czech or Polish family. Keys and lookups stay in English.
enum SampleLanguage {
    case english, czech, polish

    static var current: SampleLanguage {
        switch Bundle.main.preferredLocalizations.first?.prefix(2) {
        case "cs": .czech
        case "pl": .polish
        default: .english
        }
    }
}

public func sampleText(_ english: String) -> String {
    guard let translation = sampleTranslations[english] else { return english }
    switch SampleLanguage.current {
    case .english: return english
    case .czech: return translation.cs
    case .polish: return translation.pl
    }
}

/// A sample person's first and last name; Czech surnames change with the person.
public func samplePerson(_ firstName: String, _ lastName: String) -> (first: String, last: String) {
    let parts = sampleText("\(firstName) \(lastName)").split(separator: " ", maxSplits: 1).map(String.init)
    return (parts.first ?? firstName, parts.count > 1 ? parts[1] : lastName)
}
#endif
