/// `UserSettings` as the server stores it: flat columns, one row per account.
///
/// The id is the account id. The Expo app used the constant `"local"`, which the
/// server keys globally, so only the first account to push it could ever sync
/// its settings.
public struct SettingsRecord: Identifiable, SyncMeta, SyncRow, Codable, Hashable, Sendable {
    public var id: Id
    public var themeMode: ThemeMode
    public var accentLight: ColorKey
    public var accentDark: ColorKey
    public var weekStart: Weekday
    public var defaultReminders: [DefaultReminder]
    public var quietHoursEnabled: Bool
    public var quietHoursFrom: Minutes
    public var quietHoursTo: Minutes
    public var briefingMinute: Minutes?
    public var reviewMinute: Minutes?
    public var themeId: ThemeId
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(id: Id, settings: UserSettings, createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil) {
        self.id = id
        self.themeMode = settings.themeMode
        self.accentLight = settings.accentLight
        self.accentDark = settings.accentDark
        self.weekStart = settings.weekStart
        self.defaultReminders = settings.defaultReminders
        self.quietHoursEnabled = settings.quietHours.enabled
        self.quietHoursFrom = settings.quietHours.fromMinute
        self.quietHoursTo = settings.quietHours.toMinute
        self.briefingMinute = settings.briefingMinute
        self.reviewMinute = settings.reviewMinute
        self.themeId = settings.themeId
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.deletedAt = deletedAt
    }

    /// The time zone is the device's, never stored, so a trip abroad moves the day with you.
    public func settings(timeZone: String) -> UserSettings {
        UserSettings(
            themeMode: themeMode, accentLight: accentLight, accentDark: accentDark, weekStart: weekStart,
            defaultReminders: defaultReminders,
            quietHours: QuietHours(enabled: quietHoursEnabled, fromMinute: quietHoursFrom, toMinute: quietHoursTo),
            briefingMinute: briefingMinute, reviewMinute: reviewMinute, themeId: themeId, timeZone: timeZone
        )
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(themeMode, forKey: .themeMode)
        try container.encode(accentLight, forKey: .accentLight)
        try container.encode(accentDark, forKey: .accentDark)
        try container.encode(weekStart, forKey: .weekStart)
        try container.encode(defaultReminders, forKey: .defaultReminders)
        try container.encode(quietHoursEnabled, forKey: .quietHoursEnabled)
        try container.encode(quietHoursFrom, forKey: .quietHoursFrom)
        try container.encode(quietHoursTo, forKey: .quietHoursTo)
        try container.encode(briefingMinute, forKey: .briefingMinute)
        try container.encode(reviewMinute, forKey: .reviewMinute)
        try container.encode(themeId, forKey: .themeId)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}

/// Profiles are never deleted, only replaced by a newer copy.
extension Profile: SyncRow {
    public var deletedAt: Timestamp? { nil }
}
