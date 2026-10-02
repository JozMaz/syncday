import DayoData
import DayoUI
import PhotosUI
import SwiftUI

/// Uploads as soon as a picture is chosen rather than on Save, so a failed
/// upload is reported next to the thing that failed.
struct AvatarPicker: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.theme) private var theme
    @State private var item: PhotosPickerItem?
    @State private var isUploading = false
    @State private var failure: String?
    @State private var uploads = 0
    let account: Account
    /// Shown under the picture; left out where the surrounding screen says it.
    var hint: LocalizedStringKey?

    var body: some View {
        let isUploading = isUploading
        VStack(spacing: Spacing.sm) {
            PhotosPicker(selection: $item, matching: .images, preferredItemEncoding: .compatible) {
                AvatarPickerFace(account: account, isUploading: isUploading)
            }
            .buttonStyle(PressScale())
            .disabled(isUploading)
            .accessibilityLabel("Choose a picture")
            if let hint {
                Text(hint).textVariant(.caption).foregroundStyle(theme.textTertiary)
            }
        }
        .sensoryFeedback(.success, trigger: uploads)
        .onChange(of: item) { _, picked in
            guard let picked else { return }
            Task { await upload(picked) }
        }
        .alert(
            "That picture could not be uploaded",
            isPresented: Binding { failure != nil } set: { if !$0 { failure = nil } },
            presenting: failure
        ) { _ in
            Button("OK", role: .cancel) {}
        } message: { message in
            Text(message)
        }
    }

    private func upload(_ picked: PhotosPickerItem) async {
        isUploading = true
        defer {
            isUploading = false
            item = nil
        }
        do {
            guard let raw = try await picked.loadTransferable(type: Data.self), let image = await AvatarImage.prepare(raw) else {
                failure = String(localized: "That file is not a picture we can read.")
                return
            }
            session.adopt(try await environment.accountEndpoints.uploadAvatar(image, mimeType: AvatarImage.mimeType))
            uploads += 1
        } catch {
            failure = error.userMessage
        }
    }
}

/// The picture as it stands, with the camera badge that says it can change.
private struct AvatarPickerFace: View {
    @Environment(\.theme) private var theme
    let account: Account
    let isUploading: Bool

    var body: some View {
        AccountAvatar(account: account, size: 96)
            .opacity(isUploading ? 0.5 : 1)
            .overlay { if isUploading { ProgressView() } }
            .overlay(alignment: .bottomTrailing) {
                Image(systemName: "camera.fill")
                    .font(.system(size: 13))
                    .foregroundStyle(theme.onAccent)
                    .frame(width: 30, height: 30)
                    .background(theme.accent, in: .circle)
                    .overlay(Circle().strokeBorder(theme.bg, lineWidth: 2))
            }
    }
}
