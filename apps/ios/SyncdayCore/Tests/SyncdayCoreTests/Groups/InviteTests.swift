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

struct InviteLinkTests {
    @Test func buildsADeepLinkTheAppCanOpen() {
        #expect(inviteLink("abc123") == "syncday://invite/abc123")
    }
}

struct InviteMessageTests {
    @Test func namesWhoIsInvitingWhenItKnows() {
        let text = inviteMessage("Family", "syncday://invite/x", from: "Josh")
        #expect(text.contains("Josh invited you"))
        #expect(text.contains("Family"))
        #expect(text.contains("syncday://invite/x"))
    }

    @Test func staysSensibleWhenTheInviterHasNoNameYet() {
        #expect(inviteMessage("Family", "link", from: nil).contains("You are invited"))
    }
}

struct ParseInstantTests {
    @Test func readsTimestampsWithAndWithoutFractionalSeconds() {
        #expect(parseInstant("2026-10-02T09:30:00.250Z") == Date(timeIntervalSince1970: 1_790_933_400.25))
        #expect(parseInstant("2026-10-02T09:30:00Z") == Date(timeIntervalSince1970: 1_790_933_400))
        #expect(parseInstant("not a time") == nil)
    }
}
