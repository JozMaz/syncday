import Foundation

public enum FocusPhase: String, CaseIterable, Codable, Hashable, Sendable {
    case focus, `break`, longBreak
}

public struct FocusConfig: Codable, Hashable, Sendable {
    public var focusMin: Int
    public var breakMin: Int
    public var longBreakMin: Int
    public var rounds: Int

    public init(focusMin: Int, breakMin: Int, longBreakMin: Int, rounds: Int) {
        self.focusMin = focusMin
        self.breakMin = breakMin
        self.longBreakMin = longBreakMin
        self.rounds = rounds
    }

    public static let `default` = FocusConfig(focusMin: 25, breakMin: 5, longBreakMin: 15, rounds: 4)

    /// One unbroken stretch of focus: no breaks, no rounds.
    public static func continuous(_ minutes: Double) -> FocusConfig {
        FocusConfig(focusMin: max(1, jsRound(minutes)), breakMin: 0, longBreakMin: 0, rounds: 1)
    }

    public var isContinuous: Bool {
        rounds == 1 && breakMin == 0 && longBreakMin == 0
    }

    /// Focus, break, focus, … and a long break to finish; a break of no length is left out.
    public var steps: [FocusStep] {
        var steps: [FocusStep] = []
        guard rounds >= 1 else { return steps }
        for round in 1...rounds {
            steps.append(FocusStep(phase: .focus, minutes: focusMin, round: round))
            let last = round == rounds
            let minutes = last ? longBreakMin : breakMin
            if minutes > 0 { steps.append(FocusStep(phase: last ? .longBreak : .break, minutes: minutes, round: round)) }
        }
        return steps
    }
}

public struct FocusStep: Codable, Hashable, Sendable {
    public var phase: FocusPhase
    public var minutes: Int
    /// 1-based focus round this step belongs to.
    public var round: Int

    public init(phase: FocusPhase, minutes: Int, round: Int) {
        self.phase = phase
        self.minutes = minutes
        self.round = round
    }

    var length: TimeInterval { TimeInterval(minutes) * 60 }
}

/// Codable so the state survives a restart and a Live Activity.
public struct FocusState: Codable, Hashable, Sendable {
    public var config: FocusConfig
    public var step: Int
    public var stepStartedAt: Date
    public var stepEndsAt: Date
    /// Set while paused: what was left of the step when it stopped.
    public var pausedRemaining: TimeInterval?
    public var startedAt: Date

    public init(
        config: FocusConfig, step: Int, stepStartedAt: Date, stepEndsAt: Date,
        pausedRemaining: TimeInterval? = nil, startedAt: Date
    ) {
        self.config = config
        self.step = step
        self.stepStartedAt = stepStartedAt
        self.stepEndsAt = stepEndsAt
        self.pausedRemaining = pausedRemaining
        self.startedAt = startedAt
    }

    public var isPaused: Bool { pausedRemaining != nil }

    public var currentStep: FocusStep { config.steps[step] }

    public static func start(_ config: FocusConfig, now: Date) -> FocusState {
        let first = config.steps[0]
        return FocusState(
            config: config, step: 0, stepStartedAt: now,
            stepEndsAt: now.addingTimeInterval(first.length), startedAt: now
        )
    }

    /// Rolls through every step whose time has run out while nobody was looking.
    public func advanced(now: Date) -> FocusState {
        guard !isPaused else { return self }
        let steps = config.steps
        var next = self
        while now >= next.stepEndsAt && next.step < steps.count - 1 {
            next.step += 1
            next.stepStartedAt = next.stepEndsAt
            next.stepEndsAt = next.stepEndsAt.addingTimeInterval(steps[next.step].length)
        }
        return next
    }

    public func paused(now: Date) -> FocusState {
        guard !isPaused else { return self }
        var next = self
        next.pausedRemaining = max(0, stepEndsAt.timeIntervalSince(now))
        return next
    }

    public func resumed(now: Date) -> FocusState {
        guard let pausedRemaining else { return self }
        let endsAt = now.addingTimeInterval(pausedRemaining)
        var next = self
        next.stepStartedAt = endsAt.addingTimeInterval(-currentStep.length)
        next.stepEndsAt = endsAt
        next.pausedRemaining = nil
        return next
    }

    /// Jumps to the start of the next step, or finishes on the last one.
    public func skipped(now: Date) -> FocusState {
        let steps = config.steps
        var next = self
        next.pausedRemaining = nil
        if step >= steps.count - 1 {
            next.stepEndsAt = now
            return next
        }
        next.step = step + 1
        next.stepStartedAt = now
        next.stepEndsAt = now.addingTimeInterval(steps[next.step].length)
        return next
    }

    public func isFinished(now: Date) -> Bool {
        step == config.steps.count - 1 && !isPaused && now >= stepEndsAt
    }

    public func remaining(now: Date) -> TimeInterval {
        pausedRemaining ?? max(0, stepEndsAt.timeIntervalSince(now))
    }

    /// Minutes actually spent in focus steps, for the record once a session ends.
    public func focusedMinutes(now: Date) -> Int {
        let steps = config.steps
        var total = steps[..<step].filter { $0.phase == .focus }.reduce(0) { $0 + $1.minutes }
        let current = steps[step]
        if current.phase == .focus {
            let elapsed = current.length - remaining(now: now)
            total += Int((elapsed / 60).rounded(.down))
        }
        return total
    }
}

public func formatClock(_ remaining: TimeInterval) -> String {
    let seconds = Int(remaining.rounded(.up))
    let m = floorDiv(seconds, 60)
    let s = String(seconds % 60)
    return "\(m):\(String(repeating: "0", count: max(0, 2 - s.count)))\(s)"
}
