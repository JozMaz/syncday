import SyncdayCore
import SyncdayUI
import SwiftUI

/// An activity's colour as the current appearance draws it.
struct WidgetTint {
    let scheme: ColorScheme

    func base(_ color: ColorKey) -> Color {
        Color(color.ramp(scheme == .dark ? .dark : .light).base)
    }
}

extension EnvironmentValues {
    var widgetTint: WidgetTint { WidgetTint(scheme: colorScheme) }
}
