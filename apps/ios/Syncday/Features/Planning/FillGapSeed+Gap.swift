import SyncdayCore

extension FillGapSeed {
    /// Shorter than this a gap is not worth planning.
    static let minimumMinutes = 15

    /// Only a gap still ahead can be filled; today's is trimmed to start from
    /// now, on the next five minutes.
    init?(gap: Gap, on date: LocalDate, at moment: Moment, groupId: Id?) {
        guard date >= moment.date else { return nil }
        let nextFive = (moment.minute + 4) / 5 * 5
        let start = date == moment.date ? max(gap.startMinute, nextFive) : gap.startMinute
        guard gap.endMinute - start >= Self.minimumMinutes else { return nil }
        self.init(date: date, startMinute: start, endMinute: gap.endMinute, groupId: groupId)
    }
}
