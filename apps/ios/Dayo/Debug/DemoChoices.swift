import DayoCore
import Foundation

extension InsightsPeriod {
    /// The period Insights opens on; demo mode can ask for another with
    /// `DAYO_DEMO_PERIOD=day|week|month`.
    static var launch: InsightsPeriod {
        #if DEBUG
        DemoMode.isOn ? DemoMode.value("DAYO_DEMO_PERIOD").flatMap(InsightsPeriod.init(rawValue:)) ?? .week : .week
        #else
        .week
        #endif
    }
}

extension FocusRhythm {
    /// The rhythm focus offers first; demo mode picks "No breaks" with
    /// `DAYO_DEMO_FOCUS=pickNoBreaks`.
    static var launch: FocusRhythm {
        #if DEBUG
        DemoMode.isOn && DemoMode.value("DAYO_DEMO_FOCUS") == "pickNoBreaks" ? .noBreaks : options[0]
        #else
        options[0]
        #endif
    }
}
