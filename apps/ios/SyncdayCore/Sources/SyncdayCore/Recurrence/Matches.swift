extension ScheduleRule {
    public func occurs(on date: LocalDate) -> Bool {
        guard !isDeleted, date >= startDate else { return false }
        if let untilDate, date > untilDate { return false }
        switch freq {
        case .none: return date == startDate
        case .daily: return startDate.days(to: date) % interval == 0
        case .weekly: return matchesWeekly(date)
        case .monthly: return matchesMonthly(date)
        }
    }

    private func matchesWeekly(_ date: LocalDate) -> Bool {
        let mask = byWeekday ?? WeekdayMask(startDate.weekday)
        guard mask.contains(date.weekday) else { return false }
        let weeks = startDate.startOfIsoWeek.days(to: date.startOfIsoWeek) / 7
        return weeks % interval == 0
    }

    /// A monthly rule on the 31st simply produces nothing in shorter months, which
    /// matches RFC 5545 rather than silently sliding to the 1st.
    private func matchesMonthly(_ date: LocalDate) -> Bool {
        guard date.day == (byMonthDay ?? startDate.day) else { return false }
        return startDate.months(to: date) % interval == 0
    }
}
