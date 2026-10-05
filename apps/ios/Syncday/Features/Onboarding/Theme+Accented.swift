import SyncdayCore
import SyncdayUI

extension Theme {
    /// The same theme drawn in another accent, so a step's controls take the
    /// colour of the account type being set up.
    func accented(_ key: ColorKey) -> Theme {
        Theme(scheme: scheme, accent: key, themeId: themeId)
    }
}
