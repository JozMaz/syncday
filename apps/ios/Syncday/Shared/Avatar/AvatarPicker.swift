import SyncdayCore
import SyncdayData
import SyncdayUI
import PhotosUI
import SwiftUI

/// Uploads as soon as a picture is chosen rather than on Save or Continue, so a
/// failed upload is reported next to the thing that failed.
struct AvatarPicker: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.theme) private var theme
    @State private var item: PhotosPickerItem?
    @State private var isPickingPhoto = false
    @State private var isPickingGlyph = false
    @State private var isBusy = false
    @State private var failure: String?
    let initials: String
    let colour: ColorKey
    let imageURL: URL?
    var hint: LocalizedStringKey?
    var onChanged: () -> Void = {}

    init(initials: String, colour: ColorKey, imageURL: URL?, hint: LocalizedStringKey? = nil, onChanged: @escaping () -> Void = {}) {
        self.initials = initials
        self.colour = colour
        self.imageURL = imageURL
        self.hint = hint
        self.onChanged = onChanged
    }

    init(account: Account, hint: LocalizedStringKey? = nil) {
        self.init(
            initials: SyncdayCore.initials(account.profile), colour: profileColour(account.profile),
            imageURL: avatarURL(account.avatarUrl), hint: hint
        )
    }

    var body: some View {
        let face = AvatarFace(initials: initials, imageURL: imageURL, colour: colour, isBusy: isBusy)
        VStack(spacing: Spacing.sm) {
            Menu {
                Button("Choose photo", systemImage: "photo.on.rectangle") { isPickingPhoto = true }
                Button("Memoji or emoji", systemImage: "face.smiling") { isPickingGlyph = true }
            } label: {
                face
            }
            .menuStyle(.button)
            .buttonStyle(.pressable)
            .disabled(isBusy)
            .accessibilityLabel("Profile picture")
            if let hint {
                Text(hint).textVariant(.caption).foregroundStyle(theme.textTertiary)
            }
        }
        .frame(maxWidth: .infinity)
        .sensoryFeedback(.impact(weight: .light), trigger: item) { _, next in next != nil }
        .photosPicker(isPresented: $isPickingPhoto, selection: $item, matching: .images, preferredItemEncoding: .compatible)
        .sheet(isPresented: $isPickingGlyph) {
            MemojiAvatarSheet(colour: colour) { jpeg in Task { await send(jpeg) } }
        }
        .onChange(of: item) { _, next in
            guard let next else { return }
            Task { await upload(next) }
        }
        .alert("The picture couldn't be uploaded", isPresented: isFailing) {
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
        defer { item = nil }
        guard let data = try? await picked.loadTransferable(type: Data.self), let jpeg = await AvatarImage.prepare(data) else {
            isBusy = false
            failure = String(localized: "That file isn't a picture Syncday can read.")
            return
        }
        await send(jpeg)
    }

    private func send(_ jpeg: Data) async {
        isBusy = true
        defer { isBusy = false }
        do {
            session.adopt(try await environment.accountEndpoints.uploadAvatar(jpeg, mimeType: AvatarImage.mimeType))
            onChanged()
        } catch {
            failure = error.userMessage
        }
    }
}
