#if DEBUG
import SyncdayCore

public let sampleGroupNames = Set(SampleGroup.allCases.map(\.name))

/// Whether a personal rule is one the sample week made: same activity, time,
/// length, repeat and title. Lets removal find sample data even when the list
/// of what was seeded is gone or was overwritten by a second run.
public func isSampleRule(_ rule: ScheduleRule, activityName: String?) -> Bool {
    sampleWeek.contains { event in
        event.activity == activityName && minutesOf(event.start) == rule.startMinute && event.minutes == rule.durationMin
            && event.freq == rule.freq && event.title == rule.title
    }
}
#endif
