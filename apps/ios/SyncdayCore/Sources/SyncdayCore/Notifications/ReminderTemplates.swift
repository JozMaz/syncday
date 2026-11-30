import Foundation

/// The admin's wording for event reminders, part by part, in each language.
/// Each part is a template: `{title}`, `{countdown}`, `{time}`, `{names}` and
/// `{next}` are filled in on the phone. A part left empty keeps the app's own
/// words in that language.
public struct ReminderTemplates: Codable, Hashable, Sendable {
    /// The notification's title: `{title}`.
    public var title: NudgeText
    /// The first line: `{countdown}` ("Starts in 10 min") and `{time}`.
    public var countdown: NudgeText
    /// Another reminder due at the same moment: `{title}` and `{countdown}`.
    public var other: NudgeText
    /// Events starting together with it: `{names}`.
    public var alongside: NudgeText
    /// What comes after: `{next}` and `{time}`.
    public var next: NudgeText

    public init(title: NudgeText, countdown: NudgeText, other: NudgeText, alongside: NudgeText, next: NudgeText) {
        self.title = title
        self.countdown = countdown
        self.other = other
        self.alongside = alongside
        self.next = next
    }

    /// The templates in the app's language, `language` as the app reports it.
    public func wording(for language: String) -> ReminderWording {
        func pick(_ text: NudgeText) -> String? {
            let chosen = switch language.prefix(2) {
            case "cs": text.cs
            case "pl": text.pl
            default: text.en
            }
            return chosen.isEmpty ? nil : chosen
        }
        return ReminderWording(
            title: pick(title), countdown: pick(countdown), other: pick(other), alongside: pick(alongside), next: pick(next)
        )
    }
}

/// The templates in one language; nil where the app keeps its own words.
public struct ReminderWording: Hashable, Sendable {
    public var title: String?
    public var countdown: String?
    public var other: String?
    public var alongside: String?
    public var next: String?

    public init(
        title: String? = nil, countdown: String? = nil, other: String? = nil, alongside: String? = nil, next: String? = nil
    ) {
        self.title = title
        self.countdown = countdown
        self.other = other
        self.alongside = alongside
        self.next = next
    }

    public static let builtIn = ReminderWording()
}

/// A template with its `{placeholders}` filled; unknown ones are left as typed.
func fill(_ template: String, _ values: [String: String]) -> String {
    values.reduce(template) { text, value in text.replacingOccurrences(of: "{\(value.key)}", with: value.value) }
}
