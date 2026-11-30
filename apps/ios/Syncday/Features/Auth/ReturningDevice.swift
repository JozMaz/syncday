import Foundation
import Security

/// Whether anyone has signed in to Syncday on this iPhone. Kept in the
/// Keychain, which outlives deleting the app, so a reinstall opens on signing
/// in rather than on creating an account the person already has.
enum ReturningDevice {
    private static let item: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "com.josh.syncday.returning",
        kSecAttrAccount as String: "signedIn",
    ]

    static var hasSignedIn: Bool {
        SecItemCopyMatching(item as CFDictionary, nil) == errSecSuccess
    }

    static func markSignedIn() {
        guard !hasSignedIn else { return }
        var added = item
        added[kSecValueData as String] = Data([1])
        added[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        SecItemAdd(added as CFDictionary, nil)
    }
}
