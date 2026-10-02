import DayoCore
import DayoData
import DayoUI
import PhotosUI
import SwiftUI

/// Uploads as soon as a picture is chosen rather than on Continue, so a failed
/// upload is reported next to the thing that failed instead of when leaving.
struct AvatarPicker: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.theme) private var theme
    @State private var item: PhotosPickerItem?
    @State private var isBusy = false
    @State private var failure: String?
    let initials: String
    let colour: ColorKey
    let imageURL: URL?
    var hint: LocalizedStringKey?
    var onChanged: () -> Void = {}

    var body: some View {
        let face = AvatarFace(initials: initials, imageURL: imageURL, colour: colour, isBusy: isBusy)
        VStack(spacing: Spacing.sm) {
            PhotosPicker(selection: $item, matching: .images, preferredItemEncoding: .compatible) { face }
                .buttonStyle(PressScaleButtonStyle())
                .disabled(isBusy)
                .accessibilityLabel("Profile picture")
            if let hint {
                Text(hint).textVariant(.caption).foregroundStyle(theme.textTertiary)
            }
        }
        .frame(maxWidth: .infinity)
        .sensoryFeedback(.impact(weight: .light), trigger: item) { _, next in next != nil }
        .onChange(of: item) { _, next in
            guard let next else { return }
            Task { await upload(next) }
        }
        .alert("That picture could not be uploaded", isPresented: isFailing) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(failure ?? "")
        }
    }

    private var isFailing: Binding<Bool> {
        Binding { failure != nil } set: { if !$0 { failure = nil } }
    }

    private func upload(_ picked: PhotosPickerItem) async {
        isBusy = true
        defer {
            isBusy = false
            item = nil
        }
        do {
            guard let data = try await picked.loadTransferable(type: Data.self),
                  let jpeg = AvatarImage.squareJPEG(data)
            else { return }
            session.adopt(try await environment.accountEndpoints.uploadAvatar(jpeg, mimeType: "image/jpeg"))
            onChanged()
        } catch {
            failure = error.userMessage
        }
    }
}
