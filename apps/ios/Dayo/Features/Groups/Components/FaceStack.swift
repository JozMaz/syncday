import DayoCore
import DayoUI
import SwiftUI

/// The first few faces in a group, overlapping, with a count for the rest.
struct FaceStack: View {
    let userIds: [Id]
    var size: CGFloat = 26
    var overlap: CGFloat = 8
    var shown = 4
    /// The ring that separates one face from the next; the colour behind the stack.
    let ring: Color
    var ringWidth: CGFloat = 2
    var restFont: TextVariant = .caption
    let restColor: Color

    var body: some View {
        let faces = Array(userIds.prefix(shown))
        let rest = userIds.count - faces.count
        HStack(spacing: -overlap) {
            ForEach(Array(faces.enumerated()), id: \.element) { index, userId in
                PersonAvatar(userId: userId, size: size)
                    .padding(ringWidth)
                    .background(ring, in: .circle)
                    .zIndex(Double(faces.count - index))
            }
            if rest > 0 {
                Text("+\(rest)")
                    .textVariant(restFont)
                    .foregroundStyle(restColor)
                    .padding(.leading, overlap + 6)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text("\(userIds.count) people"))
    }
}
