import SyncdayCore
import SyncdayData
import SwiftUI

extension Binding where Value == Bool {
    /// "Show in picker" for one activity, written straight to the store: hiding
    /// is how an activity leaves the pickers without taking its plans with it.
    static func shownInPicker(_ activity: Activity, in database: AppDatabase) -> Binding<Bool> {
        let repository = ActivityRepository(database)
        return Binding(
            get: { !activity.isArchived },
            set: { shown in Task { try? await repository.setArchived(activity.id, !shown) } }
        )
    }
}
