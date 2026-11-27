// Cuts the finished short into three Instagram stories, at pauses in the voice,
// with the sound eased in and out at each cut: swift stories.swift out/story.mp4
import AVFoundation

struct Cut { let name: String; let from: Double; let to: Double }

let cuts = [
    Cut(name: "story-1", from: 0, to: 15.45),
    Cut(name: "story-2", from: 470.0 / 30, to: 29.4),
    Cut(name: "story-3", from: 886.0 / 30, to: 45.66),
]
let easeIn = 0.05
let easeOut = 0.1

let seconds = { (value: Double) in CMTime(seconds: value, preferredTimescale: 600) }
let source = AVURLAsset(url: URL(fileURLWithPath: CommandLine.arguments[1]))
let end = source.duration.seconds

for cut in cuts {
    let output = URL(fileURLWithPath: "out/\(cut.name).mp4")
    try? FileManager.default.removeItem(at: output)
    let sound = AVMutableAudioMixInputParameters(track: source.tracks(withMediaType: .audio)[0])
    if cut.from > 0 {
        sound.setVolumeRamp(fromStartVolume: 0, toEndVolume: 1, timeRange: CMTimeRange(start: seconds(cut.from), duration: seconds(easeIn)))
    }
    if cut.to < end - 0.01 {
        sound.setVolumeRamp(fromStartVolume: 1, toEndVolume: 0, timeRange: CMTimeRange(start: seconds(cut.to - easeOut), duration: seconds(easeOut)))
    }
    let mix = AVMutableAudioMix()
    mix.inputParameters = [sound]
    let export = AVAssetExportSession(asset: source, presetName: AVAssetExportPresetHighestQuality)!
    export.outputURL = output
    export.outputFileType = .mp4
    export.timeRange = CMTimeRange(start: seconds(cut.from), end: seconds(min(cut.to, end)))
    export.audioMix = mix
    let done = DispatchSemaphore(value: 0)
    export.exportAsynchronously { done.signal() }
    done.wait()
    if export.status != .completed { fatalError("\(cut.name): \(String(describing: export.error))") }
    print("wrote \(output.path), \(String(format: "%.1f", min(cut.to, end) - cut.from)) s")
}
