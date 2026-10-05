public struct DefaultReminder: Codable, Hashable, Sendable {
    public var anchor: ReminderAnchor
    public var offsetMin: Int

    public init(anchor: ReminderAnchor, offsetMin: Int) {
        self.anchor = anchor
        self.offsetMin = offsetMin
    }
}

public struct QuietHours: Codable, Hashable, Sendable {
    public var enabled: Bool
    public var fromMinute: Minutes
    public var toMinute: Minutes

    public init(enabled: Bool, fromMinute: Minutes, toMinute: Minutes) {
        self.enabled = enabled
        self.fromMinute = fromMinute
        self.toMinute = toMinute
    }
}

public struct UserSettings: Codable, Hashable, Sendable {
    public var themeMode: ThemeMode
    public var accentLight: ColorKey
    public var accentDark: ColorKey
    public var weekStart: Weekday
    public var defaultReminders: [DefaultReminder]
    public var quietHours: QuietHours
    /// Minute of the day for the morning briefing; nil when off.
    public var briefingMinute: Minutes?
    /// Minute of the day for the evening review; nil when off.
    public var reviewMinute: Minutes?
    public var themeId: ThemeId
    public var timeZone: String

    public init(
        themeMode: ThemeMode = .system, accentLight: ColorKey = .blue, accentDark: ColorKey = .indigo,
        weekStart: Weekday = .monday,
        defaultReminders: [DefaultReminder] = [DefaultReminder(anchor: .start, offsetMin: -5)],
        quietHours: QuietHours = QuietHours(enabled: false, fromMinute: 1320, toMinute: 480),
        briefingMinute: Minutes? = nil, reviewMinute: Minutes? = nil, themeId: ThemeId = .default,
        timeZone: String
    ) {
        self.themeMode = themeMode
        self.accentLight = accentLight
        self.accentDark = accentDark
        self.weekStart = weekStart
        self.defaultReminders = defaultReminders
        self.quietHours = quietHours
        self.briefingMinute = briefingMinute
        self.reviewMinute = reviewMinute
        self.themeId = themeId
        self.timeZone = timeZone
    }

    /// Nil fields go out as explicit nulls: the sync push only overwrites the keys
    /// it receives, so a cleared value left out would never reach the server.
    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(themeMode, forKey: .themeMode)
        try container.encode(accentLight, forKey: .accentLight)
        try container.encode(accentDark, forKey: .accentDark)
        try container.encode(weekStart, forKey: .weekStart)
        try container.encode(defaultReminders, forKey: .defaultReminders)
        try container.encode(quietHours, forKey: .quietHours)
        try container.encode(briefingMinute, forKey: .briefingMinute)
        try container.encode(reviewMinute, forKey: .reviewMinute)
        try container.encode(themeId, forKey: .themeId)
        try container.encode(timeZone, forKey: .timeZone)
    }
}
