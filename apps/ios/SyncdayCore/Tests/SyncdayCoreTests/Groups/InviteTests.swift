import Foundation
import Testing
@testable import SyncdayCore

private func instant(_ iso: String) -> Date {
    try! Date(iso, strategy: Date.ISO8601FormatStyle(includingFractionalSeconds: true))
}

struct NormaliseEmailTests {
    @Test func lowercasesAndTrimsSoAnInviteMatchesOnSignIn() {
        #expect(normaliseEmail("  Josh@Example.COM ") == "josh@example.com")
    }

    @Test func leavesDotsAndPlusTagsAlone() {
        #expect(normaliseEmail("a.b+tag@example.com") == "a.b+tag@example.com")
    }
}

struct IsEmailTests {
    @Test func acceptsAnOrdinaryAddress() {
        #expect(isEmail("josh@example.com"))
    }

    @Test func rejectsWhatIsPlainlyNotOne() {
        #expect(!isEmail("josh"))
        #expect(!isEmail("josh@example"))
        #expect(!isEmail("josh @example.com"))
        #expect(!isEmail(""))
    }
}

struct IsInviteUsableTests {
    let now = instant("2026-08-25T10:00:00.000Z")
    let future = "2026-09-01T10:00:00.000Z"
    let past = "2026-08-01T10:00:00.000Z"

    @Test func acceptsAPendingInviteThatHasNotExpired() {
        #expect(isInviteUsable(status: .pending, expiresAt: future, now: now))
    }

    @Test func refusesAnExpiredOne() {
        #expect(!isInviteUsable(status: .pending, expiresAt: past, now: now))
    }

    @Test func refusesOneAlreadyUsedOrPulledBack() {
        #expect(!isInviteUsable(status: .accepted, expiresAt: future, now: now))
        #expect(!isInviteUsable(status: .revoked, expiresAt: future, now: now))
    }
}

struct InviteExpiryTests {
    @Test func landsTwoWeeksOut() {
        let from = instant("2026-08-25T10:00:00.000Z")
        #expect(inviteExpiry(now: from) == instant("2026-09-08T10:00:00.000Z"))
    }
}

struct InviteMessageTests {
    @Test func namesWhoIsInvitingWhenItKnows() {
        let text = inviteMessage("Morgans", "https://x/l/invite#t", from: "Josh", kind: .family)
        #expect(text == "Josh invited you to the “Morgans” family on Syncday 🏡\n\nhttps://x/l/invite#t")
    }

    @Test func wordsEachKindOfGroup() {
        #expect(inviteMessage("Studio", "link", from: "Josh", kind: .team).contains("“Studio” team on Syncday 👥"))
        #expect(inviteMessage("Runners", "link", from: "Josh", kind: .group).contains("“Runners” group on Syncday 👋"))
    }

    @Test func staysSensibleWhenTheInviterHasNoNameYet() {
        #expect(inviteMessage("Morgans", "link", from: nil, kind: .family).hasPrefix("You're invited to the “Morgans” family"))
    }
}

struct ParseInstantTests {
    @Test func readsTimestampsWithAndWithoutFractionalSeconds() {
        #expect(parseInstant("2026-10-02T09:30:00.250Z") == Date(timeIntervalSince1970: 1_790_933_400.25))
        #expect(parseInstant("2026-10-02T09:30:00Z") == Date(timeIntervalSince1970: 1_790_933_400))
        #expect(parseInstant("not a time") == nil)
    }
}
