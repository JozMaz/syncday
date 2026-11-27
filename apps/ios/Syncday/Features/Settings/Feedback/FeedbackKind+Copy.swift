import SyncdayData
import Foundation

extension FeedbackKind {
    var title: LocalizedStringResource {
        switch self {
        case .idea: "Idea"
        case .problem: "Problem"
        case .other: "Something else"
        }
    }

    /// What the empty message field asks for.
    var prompt: LocalizedStringResource {
        switch self {
        case .idea: "What would make Syncday better for you?"
        case .problem: "What happened, and what should have happened?"
        case .other: "Write us anything."
        }
    }
}
