import Foundation
import Testing
@testable import SyncdayCore

private let host = "syncday-api.joz-maz-work.workers.dev"

private func link(_ string: String) -> AppLink? {
    URL(string: string).flatMap { AppLink($0, host: host) }
}

struct AppLinkTests {
    @Test func readsEachKindOfUniversalLinkWithTheTokenInTheFragment() {
        #expect(link("https://\(host)/l/invite#Ab3_x-9") == .invite(token: "Ab3_x-9"))
        #expect(link("https://\(host)/l/reset#tok12345") == .resetPassword(token: "tok12345"))
        #expect(link("https://\(host)/l/verify#tok12345") == .verifyEmail(token: "tok12345"))
        #expect(link("https://\(host)/l/email#tok12345") == .changeEmail(token: "tok12345"))
    }

    @Test func refusesUniversalLinksFromAnotherHostOrShape() {
        #expect(link("https://evil.example/l/invite#tok") == nil)
        #expect(link("https://\(host).evil.example/l/invite#tok") == nil)
        #expect(link("http://\(host)/l/invite#tok") == nil)
        #expect(link("https://\(host):8443/l/invite#tok") == nil)
        #expect(link("https://\(host)/l/invite/tok") == nil)
        #expect(link("https://\(host)/l/invite?token=tok") == nil)
        #expect(link("https://\(host)/l/invite") == nil)
        #expect(link("https://\(host)/l/invite#") == nil)
        #expect(link("https://\(host)/x/invite#tok") == nil)
        #expect(link("https://\(host)/l/delete#tok") == nil)
    }

    @Test func refusesTokensThatAreNotBase64URL() {
        #expect(link("https://\(host)/l/invite#a%20b") == nil)
        #expect(link("https://\(host)/l/invite#a/b") == nil)
        #expect(link("https://\(host)/l/invite#\(String(repeating: "a", count: 513))") == nil)
    }

    @Test func theCustomSchemeStillOpensInvitationsButNothingElse() {
        #expect(link("syncday://invite/tok12345") == .invite(token: "tok12345"))
        #expect(link("syncday://reset/tok12345") == nil)
        #expect(link("syncday://verify/tok12345") == nil)
        #expect(link("syncday://invite/tok/extra") == nil)
        #expect(link("other://invite/tok12345") == nil)
    }

    @Test func theHostIsComparedWithoutCase() {
        #expect(link("https://SYNCDAY-API.joz-maz-work.workers.dev/l/invite#tok") == .invite(token: "tok"))
    }
}
