import SyncdayData
import SwiftUI

/// The onboarding gate for an account that has not yet said how it will use the app.
struct AccountTypeScreen: View {
    @Environment(Session.self) private var session

    var body: some View {
        AccountTypeFlow(type: session.account?.accountType)
    }
}
