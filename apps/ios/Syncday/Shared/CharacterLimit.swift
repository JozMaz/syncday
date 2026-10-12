import SyncdayCore
import SwiftUI

extension View {
    /// Stops a field at `limit`, the server's own (see `TextLimit`): whatever is
    /// typed or pasted past it is cut off, so nothing saved is refused on sync.
    func characterLimit(_ limit: Int, of text: Binding<String>) -> some View {
        onChange(of: text.wrappedValue) { _, next in
            let clipped = next.clipped(toUTF16: limit)
            if clipped != next { text.wrappedValue = clipped }
        }
    }
}
