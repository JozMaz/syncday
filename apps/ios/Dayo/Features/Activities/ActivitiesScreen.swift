import DayoCore
import DayoData
import DayoUI
import SwiftUI

/// A first cut of Activities: the library, live, with drag to reorder.
struct ActivitiesScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(\.theme) private var theme
    @State private var activities: [Activity] = []

    var body: some View {
        NavigationStack {
            List {
                ForEach(activities) { activity in
                    let ramp = theme.ramp(activity.color)
                    Label {
                        Text(activity.name).textVariant(.body)
                    } icon: {
                        Image(systemName: activity.symbol)
                            .foregroundStyle(Color(ramp.text))
                            .frame(width: 30, height: 30)
                            .background(Color(ramp.soft), in: .rect(cornerRadius: Radius.sm))
                    }
                }
                .onMove { from, to in
                    var ids = activities.map(\.id)
                    ids.move(fromOffsets: from, toOffset: to)
                    Task { try? await ActivityRepository(environment.database).reorder(ids) }
                }
            }
            .navigationTitle("Activities")
            .toolbar { EditButton() }
        }
        .task {
            do {
                for try await next in environment.database.values(ActivityRepository.active()) { activities = next }
            } catch {}
        }
    }
}
