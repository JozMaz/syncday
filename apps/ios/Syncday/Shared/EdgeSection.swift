import SyncdayUI
import SwiftUI

/// Content that draws its own cards edge to edge in a Form, such as a row of
/// tiles. It sits in a section header, because rows are clipped to the
/// section's rounded corners, which cut into cards with a smaller radius. The
/// title keeps the system header's place in a section of its own.
struct EdgeSection<Content: View, Footer: View>: View {
    var title: LocalizedStringKey?
    @ViewBuilder var content: Content
    @ViewBuilder var footer: Footer

    var body: some View {
        if let title {
            Section {
            } header: {
                Text(title).padding(.top, Spacing.sm)
            }
            .listSectionSpacing(0)
        }
        Section {
        } header: {
            content
                .textCase(nil)
                .accessibilityRemoveTraits(.isHeader)
                .listRowInsets(EdgeInsets())
        } footer: {
            footer
        }
    }
}

extension EdgeSection where Footer == EmptyView {
    init(title: LocalizedStringKey? = nil, @ViewBuilder content: () -> Content) {
        self.init(title: title, content: content, footer: { EmptyView() })
    }
}
