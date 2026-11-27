import SyncdayUI
import SwiftUI

/// Support and the legal pages, with the version a support request should mention.
struct AboutScreen: View {
    @Environment(\.theme) private var theme

    var body: some View {
        Form {
            Section {
                ForEach(LegalLink.allCases, id: \.self) { link in
                    Link(destination: link.url) {
                        HStack {
                            Text(link.title).foregroundStyle(theme.text)
                            Spacer()
                            Image(systemName: "arrow.up.right").font(.footnote.weight(.semibold)).foregroundStyle(theme.textTertiary)
                        }
                    }
                }
            }
            .themedRows()
            Section {
                LabeledContent("Version", value: AppVersion.display)
            }
            .themedRows()
        }
        .themedForm()
        .navigationTitle("About")
        .navigationBarTitleDisplayMode(.inline)
    }
}

/// The quiet way into About, at the foot of Settings.
struct AboutRow: View {
    var body: some View {
        Section {
            NavigationLink("About Syncday") { AboutScreen() }
        }
        .themedRows()
    }
}
