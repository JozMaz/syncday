/// Providers people sign up with most, and a few real ones that sit close to
/// them, so those are never "corrected".
private let knownDomains: Set<String> = [
    "gmail.com", "googlemail.com", "seznam.cz", "email.cz", "centrum.cz", "post.cz", "atlas.cz", "volny.cz",
    "tiscali.cz", "icloud.com", "me.com", "mac.com", "outlook.com", "outlook.cz", "hotmail.com", "live.com", "msn.com",
    "yahoo.com", "ymail.com", "proton.me", "protonmail.com", "mail.com", "gmx.com", "gmx.net", "gmx.de", "aol.com",
]

private let suggestedDomains = [
    "gmail.com", "seznam.cz", "email.cz", "centrum.cz", "icloud.com", "outlook.com", "hotmail.com", "yahoo.com",
]

/// The address with its domain put right when it is a slip away from a common
/// provider's, e.g. `jan@gmial.com` → `jan@gmail.com`. Nil when the domain is
/// a known one or not close to any. Short domains get one slip, longer two.
public func suggestedEmail(_ email: String) -> String? {
    let address = normaliseEmail(email)
    guard let at = address.lastIndex(of: "@") else { return nil }
    let name = address[..<at]
    let domain = String(address[address.index(after: at)...])
    guard !name.isEmpty, domain.count >= 4, !knownDomains.contains(domain) else { return nil }

    let allowed = domain.count < 8 ? 1 : 2
    let closest = suggestedDomains
        .map { (domain: $0, distance: editDistance(domain, $0)) }
        .filter { $0.distance <= allowed }
        .min { $0.distance < $1.distance }
    return closest.map { "\(name)@\($0.domain)" }
}

/// Insertions, deletions, substitutions and swaps of neighbours each count one.
func editDistance(_ a: String, _ b: String) -> Int {
    let a = Array(a), b = Array(b)
    guard !a.isEmpty else { return b.count }
    guard !b.isEmpty else { return a.count }
    var rows = [[Int]](repeating: [Int](repeating: 0, count: b.count + 1), count: a.count + 1)
    for i in 0...a.count { rows[i][0] = i }
    for j in 0...b.count { rows[0][j] = j }
    for i in 1...a.count {
        for j in 1...b.count {
            let cost = a[i - 1] == b[j - 1] ? 0 : 1
            rows[i][j] = min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost)
            if i > 1, j > 1, a[i - 1] == b[j - 2], a[i - 2] == b[j - 1] {
                rows[i][j] = min(rows[i][j], rows[i - 2][j - 2] + 1)
            }
        }
    }
    return rows[a.count][b.count]
}
