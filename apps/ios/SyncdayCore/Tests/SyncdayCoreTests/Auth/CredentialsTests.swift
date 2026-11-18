import Foundation
import Testing
@testable import SyncdayCore

private func form(
    email: String = "josh@example.com", password: String = "correct horse",
    confirmPassword: String = "correct horse"
) -> RegistrationInput {
    RegistrationInput(email: email, password: password, confirmPassword: confirmPassword)
}

struct ValidateRegistrationTests {
    @Test func acceptsAFilledInForm() {
        #expect(validateRegistration(form()) == [:])
    }

    @Test func doesNotAskForANameWhichTheProfileStepCollects() {
        #expect(validateRegistration(form()).keys.isEmpty)
    }

    @Test func checksTheAddressLooksLikeOne() {
        #expect(validateRegistration(form(email: "josh"))[.email] != nil)
        #expect(validateRegistration(form(email: ""))[.email] != nil)
    }

    @Test func holdsThePasswordToAMinimumLength() {
        #expect(validateRegistration(form(password: "short", confirmPassword: "short"))[.password] != nil)
    }

    @Test func refusesAPasswordOfNothingButSpaces() {
        let spaces = String(repeating: " ", count: 12)
        #expect(validateRegistration(form(password: spaces, confirmPassword: spaces))[.password] != nil)
    }

    @Test func catchesAMistypedConfirmation() {
        #expect(validateRegistration(form(confirmPassword: "something else"))[.confirmPassword] != nil)
    }

    @Test func asksForTheConfirmationWhenItIsMissing() {
        #expect(validateRegistration(form(confirmPassword: ""))[.confirmPassword] != nil)
    }

    @Test func reportsEveryBadFieldAtOnceRatherThanOneAtATime() {
        let errors = validateRegistration(RegistrationInput(email: "nope", password: "x", confirmPassword: "y"))
        #expect(Set(errors.keys) == [.confirmPassword, .email, .password])
    }

    @Test func keepsAPasswordWithSpacesInsideIt() {
        #expect(validateRegistration(form(password: "a b c d e", confirmPassword: "a b c d e")) == [:])
    }
}

struct ValidateCredentialsTests {
    @Test func acceptsAnAddressAndAPassword() {
        #expect(validateCredentials(CredentialsInput(email: "josh@example.com", password: "x")) == [:])
    }

    @Test func doesNotImposeTheRegistrationRulesOnSigningIn() {
        // An account made before the rules changed must still be able to get in.
        #expect(validateCredentials(CredentialsInput(email: "josh@example.com", password: "old")) == [:])
    }

    @Test func stillWantsAValidAddress() {
        #expect(validateCredentials(CredentialsInput(email: "josh", password: "x"))[.email] != nil)
    }

    @Test func wantsAPassword() {
        #expect(validateCredentials(CredentialsInput(email: "josh@example.com", password: ""))[.password] != nil)
    }
}

struct ValidateProfileTests {
    @Test func acceptsAFilledInName() {
        #expect(validateProfile(ProfileInput(firstName: "Josh", lastName: "Mazur")) == [:])
    }

    @Test func wantsBothHalves() {
        #expect(validateProfile(ProfileInput(firstName: "", lastName: "Mazur"))[.firstName] != nil)
        #expect(validateProfile(ProfileInput(firstName: "Josh", lastName: "  "))[.lastName] != nil)
        #expect(validateProfile(ProfileInput(firstName: "", lastName: ""), namesRequired: false) == [:])
        #expect(validateProfile(ProfileInput(firstName: String(repeating: "a", count: 200), lastName: ""), namesRequired: false)[.firstName] != nil)
    }

    @Test func rejectsAnAbsurdlyLongName() {
        let long = String(repeating: "x", count: 81)
        #expect(validateProfile(ProfileInput(firstName: long, lastName: "Mazur"))[.firstName] != nil)
    }
}

struct ToProfilePayloadTests {
    @Test func trimsWhatTheProviderOrThePersonTyped() {
        #expect(toProfilePayload(ProfileInput(firstName: " Josh ", lastName: " Mazur "))
            == ProfilePayload(firstName: "Josh", lastName: "Mazur"))
    }
}

struct ToRegistrationPayloadTests {
    @Test func normalisesTheAddress() {
        #expect(toRegistrationPayload(form(email: "  JOSH@Example.COM ")).email == "josh@example.com")
    }

    @Test func leavesThePasswordExactlyAsTyped() {
        #expect(toRegistrationPayload(form(password: "  spaces  ", confirmPassword: "  spaces  ")).password
            == "  spaces  ")
    }

    @Test func doesNotCarryTheConfirmationToTheServer() throws {
        let data = try JSONEncoder().encode(toRegistrationPayload(form()))
        let object = try JSONSerialization.jsonObject(with: data) as! [String: Any]
        #expect(object["confirmPassword"] == nil)
    }
}

struct HasErrorsTests {
    @Test func isFalseForACleanForm() {
        #expect(!hasErrors(RegistrationErrors()))
    }

    @Test func isTrueOnceAnythingIsWrong() {
        #expect(hasErrors([RegistrationField.email: "bad"]))
    }
}

struct ValidateNewPasswordTests {
    @Test func acceptsAMatchingPair() {
        #expect(validateNewPassword(NewPasswordInput(password: "correct horse", confirmPassword: "correct horse")) == [:])
    }

    @Test func holdsItToTheSameLengthAsRegistration() {
        #expect(validateNewPassword(NewPasswordInput(password: "short", confirmPassword: "short"))[.password] != nil)
    }

    @Test func catchesAMistypedConfirmation() {
        #expect(validateNewPassword(NewPasswordInput(password: "correct horse", confirmPassword: "other"))[.confirmPassword] != nil)
    }

    @Test func asksForTheConfirmationWhenItIsMissing() {
        #expect(validateNewPassword(NewPasswordInput(password: "correct horse", confirmPassword: ""))[.confirmPassword] != nil)
    }
}
