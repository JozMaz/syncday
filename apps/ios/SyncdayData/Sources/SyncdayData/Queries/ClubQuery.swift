import SyncdayCore
import GRDB

/// Announcements and RSVP answers, read as plain values for live views.
public enum ClubQuery {
    /// Every group's announcements, newest first.
    public static func notes(_ db: Database) throws -> [GroupNote] {
        try ClubRepository.notes().fetchAll(db)
    }

    /// Answers for occurrences in a run of days, for the "going" counts on a
    /// day's cards. A day also draws the tail of the previous evening's events,
    /// so the caller starts the run a day early.
    public static func responses(_ db: Database, from start: LocalDate, through end: LocalDate) throws -> [EventResponse] {
        try ClubRepository.responses()
            .filter(Column("occurrenceDate") >= start && Column("occurrenceDate") <= end)
            .fetchAll(db)
    }
}
