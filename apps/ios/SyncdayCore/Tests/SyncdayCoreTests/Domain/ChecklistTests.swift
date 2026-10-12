import Testing
@testable import SyncdayCore

private func item(
    id: Id = "i1", ruleId: Id = "r1", occurrenceDate: LocalDate? = nil, text: String = "Warm up",
    doneOn: LocalDate? = nil, sortOrder: Int = 0, indent: Int? = nil, deletedAt: Timestamp? = nil
) -> ChecklistItem {
    ChecklistItem(
        id: id, ruleId: ruleId, occurrenceDate: occurrenceDate, text: text, doneOn: doneOn,
        sortOrder: sortOrder, indent: indent, createdAt: "2026-08-24T10:00:00.000Z",
        updatedAt: "2026-08-24T10:00:00.000Z", deletedAt: deletedAt
    )
}

struct ChecklistDoneTests {
    @Test func isDoneOnTheDayItWasTicked() {
        #expect(item(doneOn: "2026-08-24").isDone(on: "2026-08-24"))
    }

    @Test func startsCleanOnTheNextRepeat() {
        #expect(!item(doneOn: "2026-08-24").isDone(on: "2026-08-25"))
    }

    @Test func isNotDoneWhenNeverTicked() {
        #expect(!item().isDone(on: "2026-08-24"))
    }
}

struct ItemsForScopeTests {
    @Test func keepsADayListSeparateFromTheSeriesList() {
        let items = [item(id: "series"), item(id: "monday", occurrenceDate: "2026-08-24")]
        #expect(itemsForScope(items, ruleId: "r1", scope: "2026-08-24").map(\.id) == ["monday"])
        #expect(itemsForScope(items, ruleId: "r1", scope: nil).map(\.id) == ["series"])
    }

    @Test func ignoresOtherEvents() {
        let items = [item(id: "mine"), item(id: "theirs", ruleId: "r2")]
        #expect(itemsForScope(items, ruleId: "r1", scope: nil).map(\.id) == ["mine"])
    }

    @Test func ignoresDeletedLines() {
        #expect(itemsForScope([item(deletedAt: "2026-08-24T11:00:00.000Z")], ruleId: "r1", scope: nil).isEmpty)
    }

    @Test func ordersBySortOrder() {
        let items = [item(id: "third", sortOrder: 2), item(id: "first", sortOrder: 0), item(id: "second", sortOrder: 1)]
        #expect(itemsForScope(items, ruleId: "r1", scope: nil).map(\.id) == ["first", "second", "third"])
    }
}

struct ChecklistProgressTests {
    @Test func countsWhatIsDoneOnThatDay() {
        let items = [item(doneOn: "2026-08-24"), item(), item(doneOn: "2026-08-24")]
        #expect(checklistProgress(items, on: "2026-08-24") == ChecklistProgress(done: 2, total: 3))
    }

    @Test func doesNotCarryTicksIntoTheNextRepeat() {
        let items = [item(doneOn: "2026-08-24"), item(doneOn: "2026-08-24")]
        #expect(checklistProgress(items, on: "2026-08-25") == ChecklistProgress(done: 0, total: 2))
    }

    @Test func handlesAnEmptyList() {
        #expect(checklistProgress([], on: "2026-08-24") == ChecklistProgress(done: 0, total: 0))
    }
}

struct ChecklistCapacityTests {
    @Test(arguments: [(30, 0), (44, 0), (60, 2), (90, 3), (240, 6), (480, 6), (1440, 6), (0, 0)])
    func fitsLinesToTheBlock(duration: Int, lines: Int) {
        #expect(checklistCapacity(duration) == lines)
    }
}

struct ChecklistPreviewTests {
    let list = [item(id: "a", doneOn: "2026-08-24"), item(id: "b"), item(id: "c"), item(id: "d")]

    @Test func keepsTheOrderTheLinesWereWrittenIn() {
        #expect(checklistPreview(list, durationMin: 60).shown.map(\.id) == ["a", "b"])
    }

    @Test func leavesATickedLineWhereItIs() {
        let ticked = [item(id: "a"), item(id: "b", doneOn: "2026-08-24"), item(id: "c")]
        #expect(checklistPreview(ticked, durationMin: 90).shown.map(\.id) == ["a", "b", "c"])
    }

    @Test func reportsHowManyDidNotFit() {
        #expect(checklistPreview(list, durationMin: 60).hidden == 2)
    }

    @Test func hidesEverythingOnABlockTooShort() {
        #expect(checklistPreview(list, durationMin: 30) == ChecklistPreview(shown: [], hidden: 4))
    }

    @Test func showsTheLotWhenItFits() {
        let preview = checklistPreview(list, durationMin: 240)
        #expect(preview.shown.count == 4)
        #expect(preview.hidden == 0)
    }

    @Test func handlesAnEmptyList() {
        #expect(checklistPreview([], durationMin: 240) == ChecklistPreview(shown: [], hidden: 0))
    }
}

struct NextSortOrderTests {
    @Test func startsAtZero() {
        #expect(nextSortOrder([]) == 0)
    }

    @Test func landsAfterTheCurrentLastLine() {
        #expect(nextSortOrder([item(sortOrder: 0), item(sortOrder: 4)]) == 5)
    }
}

struct DiffChecklistTests {
    let existing = [item(id: "a", text: "Shoes", sortOrder: 0), item(id: "b", text: "Towel", sortOrder: 1)]

    @Test func writesNothingWhenNothingChanged() {
        #expect(diffChecklist(existing, existing.map(ChecklistDraft.init)).isEmpty)
    }

    @Test func insertsALineWithNoIdYet() {
        let diff = diffChecklist(existing, existing.map(ChecklistDraft.init) + [ChecklistDraft(text: "Bottle")])
        #expect(diff.inserts == [.init(text: "Bottle", sortOrder: 2)])
    }

    @Test func updatesRenamedText() {
        let diff = diffChecklist(existing, [ChecklistDraft(id: "a", text: "Trainers"), ChecklistDraft(id: "b", text: "Towel")])
        #expect(diff.updates == [.init(id: "a", text: "Trainers", sortOrder: 0)])
    }

    @Test func renumbersAReorderedLine() {
        let diff = diffChecklist(existing, [ChecklistDraft(id: "b", text: "Towel"), ChecklistDraft(id: "a", text: "Shoes")])
        #expect(diff.updates == [.init(id: "b", text: "Towel", sortOrder: 0), .init(id: "a", text: "Shoes", sortOrder: 1)])
    }

    @Test func removesALineGoneFromTheDraft() {
        #expect(diffChecklist(existing, [ChecklistDraft(id: "a", text: "Shoes")]).removals == ["b"])
    }

    @Test func dropsABlankLine() {
        #expect(diffChecklist([], [ChecklistDraft(text: "   ")]).isEmpty)
    }

    @Test func treatsABlankedLineAsARemoval() {
        let diff = diffChecklist(existing, [ChecklistDraft(id: "a", text: "Shoes"), ChecklistDraft(id: "b", text: "")])
        #expect(diff.removals == ["b"])
    }

    @Test func trimsWhatItWrites() {
        #expect(diffChecklist([], [ChecklistDraft(text: "  Bottle  ")]).inserts == [.init(text: "Bottle", sortOrder: 0)])
    }
}

struct ChecklistSubTaskTests {
    private let list = [
        item(id: "a", text: "Prepare"),
        item(id: "b", text: "Slides", indent: 1),
        item(id: "c", text: "Charts", indent: 2),
        item(id: "d", text: "Notes", indent: 1),
        item(id: "e", text: "Present"),
        item(id: "f", text: "Follow up", indent: 1),
    ]

    @Test func aLineTakesItsSubTasksWithIt() {
        #expect(checklistBranch(of: list[0], in: list).map(\.id) == ["a", "b", "c", "d"])
        #expect(checklistBranch(of: list[1], in: list).map(\.id) == ["b", "c"])
        #expect(checklistBranch(of: list[2], in: list).map(\.id) == ["c"])
        #expect(checklistBranch(of: list[4], in: list).map(\.id) == ["e", "f"])
    }

    @Test func readsAMissingOrOutOfRangeIndentAsALevel() {
        #expect(item().level == 0)
        #expect(item(indent: 9).level == ChecklistItem.maxIndent)
        #expect(item(indent: -2).level == 0)
    }

    @Test func savesAChangedIndent() {
        let existing = [item(id: "a", text: "Prepare"), item(id: "b", text: "Slides", sortOrder: 1)]
        let drafts = [ChecklistDraft(existing[0]), ChecklistDraft(id: "b", text: "Slides", indent: 1)]
        #expect(diffChecklist(existing, drafts).updates == [.init(id: "b", text: "Slides", sortOrder: 1, indent: 1)])
        #expect(diffChecklist([], [ChecklistDraft(text: "Charts", indent: 2)]).inserts == [.init(text: "Charts", sortOrder: 0, indent: 2)])
    }
}
