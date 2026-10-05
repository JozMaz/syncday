import SyncdayCore
import Testing
@testable import SyncdayUI

private let surfaces: [Scheme: RGB] = [.light: RGB(hex: 0xFFFFFF), .dark: RGB(hex: 0x141416)]

/// The Now card puts an activity's colour on a neutral card. If `base` and
/// `text` sit too close to that card, the whole thing reads as one wash.
struct PaletteContrastTests {
    @Test(arguments: Scheme.allCases)
    func keepsEveryLabelReadable(scheme: Scheme) {
        let weak = ColorKey.allCases.filter { $0.ramp(scheme).text.contrast(with: surfaces[scheme]!) < 4.5 }
        #expect(weak.isEmpty)
    }

    @Test(arguments: Scheme.allCases)
    func keepsEveryFillDistinguishableFromTheCard(scheme: Scheme) {
        let weak = ColorKey.allCases.filter { $0.ramp(scheme).base.contrast(with: surfaces[scheme]!) < 1.6 }
        #expect(weak.isEmpty)
    }

    @Test(arguments: Scheme.allCases)
    func keepsTextStrongerThanItsOwnFill(scheme: Scheme) {
        let wrong = ColorKey.allCases.filter { key in
            let ramp = key.ramp(scheme)
            return ramp.text.contrast(with: ramp.soft) < ramp.base.contrast(with: ramp.soft)
        }
        #expect(wrong.isEmpty)
    }

    @Test(arguments: Scheme.allCases)
    func givesAReadableForegroundOnEveryFill(scheme: Scheme) {
        let weak = ColorKey.allCases.filter { $0.ramp(scheme).onBase.contrast(with: $0.ramp(scheme).base) < 3 }
        #expect(weak.isEmpty)
    }

    @Test func matchesTheExpoPalette() {
        #expect(ColorKey.blue.ramp(.light).base.hex == "#4089E7")
        #expect(ColorKey.amber.ramp(.dark).base.hex == "#BE8700")
        #expect(ColorKey.red.ramp(.light).soft.hex == "#FFD1CB")
        #expect(ColorKey.graphite.ramp(.dark).text.hex == "#C0C4CC")
        #expect(ColorKey.blue.ramp(.light).onBase == .white)
        #expect(ColorKey.amber.ramp(.light).base.hex == "#B87C00")
        #expect(ColorKey.amber.ramp(.light).onBase == .white)
    }
}

struct ThemeContrastTests {
    @Test(arguments: ThemeDefinition.all.map(\.id), Scheme.allCases)
    func bodyTextReadsOnEverySurface(theme: ThemeId, scheme: Scheme) {
        let n = ThemeDefinition.of(theme).neutrals(scheme)
        for surface in [n.bg, n.surface, n.bgElevated] {
            #expect(n.text.contrast(with: surface) >= 7)
            #expect(n.textSecondary.contrast(with: surface) >= 4.5)
        }
    }

    @Test(arguments: ThemeDefinition.all.map(\.id), Scheme.allCases)
    func activityLabelsStayReadableOnItsCards(theme: ThemeId, scheme: Scheme) {
        let surface = ThemeDefinition.of(theme).neutrals(scheme).surface
        let weak = ColorKey.allCases.filter { $0.ramp(scheme).text.contrast(with: surface) < 4.5 }
        #expect(weak.isEmpty)
    }
}
