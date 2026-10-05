import SyncdayCore
import SwiftUI

/// The week as a pager: neighbouring weeks ride in under the finger, and
/// settling on one moves the selection to the same weekday there. Changing the
/// day any other way scrolls the pager to follow.
struct WeekStrip: View {
    /// Ten years either side: further than anyone swipes.
    private static let weeksEachWay = 520

    let date: LocalDate
    let today: LocalDate
    let select: (LocalDate) -> Void
    /// Anchored once, so page numbers stay put while the day changes.
    @State private var anchor: LocalDate
    @State private var page: Int?

    init(date: LocalDate, today: LocalDate, select: @escaping (LocalDate) -> Void) {
        self.date = date
        self.today = today
        self.select = select
        _anchor = State(initialValue: today.startOfIsoWeek)
        _page = State(initialValue: today.startOfIsoWeek.days(to: date.startOfIsoWeek) / 7)
    }

    var body: some View {
        ScrollView(.horizontal) {
            LazyHStack(spacing: 0) {
                ForEach(-Self.weeksEachWay...Self.weeksEachWay, id: \.self) { week in
                    WeekRow(monday: anchor.adding(days: week * 7), date: date, today: today, select: select)
                        .containerRelativeFrame(.horizontal)
                }
            }
            .scrollTargetLayout()
        }
        .scrollTargetBehavior(.paging)
        .scrollIndicators(.hidden)
        .scrollPosition(id: $page)
        .onChange(of: date) { _, new in
            let week = weekOf(new)
            if page != week { withAnimation(.smooth) { page = week } }
        }
        .onChange(of: page) { _, new in
            guard let new, new != weekOf(date) else { return }
            select(date.adding(days: (new - weekOf(date)) * 7))
        }
        .sensoryFeedback(.selection, trigger: date)
    }

    private func weekOf(_ day: LocalDate) -> Int {
        anchor.days(to: day.startOfIsoWeek) / 7
    }
}
