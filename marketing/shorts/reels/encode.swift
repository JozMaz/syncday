// Frames to H.264, then the tightened voice, the reel's bed of Apple Loops
// (music.json) and the sounds its scenes cued: swift ../encode.swift <reel>,
// run in that reel's folder, writes out/<reel>.mp4.
import AVFoundation
import AppKit

let reel = CommandLine.arguments[1]
let fps: Int32 = 30
let size = CGSize(width: 1080, height: 1920)
let output = URL(fileURLWithPath: "out/\(reel).mp4")
let silent = URL(fileURLWithPath: "out/silent.mp4")
let library = "/Library/Audio/Apple Loops/Apple/"
let soundLevel: Float = 0.6

func wait(_ start: (@escaping () -> Void) -> Void) {
    let done = DispatchSemaphore(value: 0)
    start { done.signal() }
    done.wait()
}

func writeVideo() throws {
    let frames = try FileManager.default.contentsOfDirectory(atPath: "out/frames").filter { $0.hasSuffix(".jpg") }.sorted()
    try? FileManager.default.removeItem(at: silent)
    let writer = try AVAssetWriter(outputURL: silent, fileType: .mp4)
    let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
        AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: size.width, AVVideoHeightKey: size.height,
        AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 16_000_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel],
    ])
    input.expectsMediaDataInRealTime = false
    let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB,
        kCVPixelBufferWidthKey as String: size.width, kCVPixelBufferHeightKey as String: size.height,
    ])
    writer.add(input)
    writer.startWriting()
    writer.startSession(atSourceTime: .zero)
    for (index, name) in frames.enumerated() {
        while !input.isReadyForMoreMediaData { Thread.sleep(forTimeInterval: 0.002) }
        guard let image = NSImage(contentsOfFile: "out/frames/\(name)")?.cgImage(forProposedRect: nil, context: nil, hints: nil),
              let pool = adaptor.pixelBufferPool else { fatalError("cannot read \(name)") }
        var buffer: CVPixelBuffer?
        CVPixelBufferPoolCreatePixelBuffer(nil, pool, &buffer)
        guard let buffer else { fatalError("no pixel buffer") }
        CVPixelBufferLockBaseAddress(buffer, [])
        CGContext(data: CVPixelBufferGetBaseAddress(buffer), width: Int(size.width), height: Int(size.height), bitsPerComponent: 8,
                  bytesPerRow: CVPixelBufferGetBytesPerRow(buffer), space: CGColorSpaceCreateDeviceRGB(),
                  bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue)?.draw(image, in: CGRect(origin: .zero, size: size))
        CVPixelBufferUnlockBaseAddress(buffer, [])
        adaptor.append(buffer, withPresentationTime: CMTime(value: CMTimeValue(index), timescale: fps))
    }
    input.markAsFinished()
    wait { done in writer.finishWriting(completionHandler: done) }
    if writer.status != .completed { fatalError("video: \(String(describing: writer.error))") }
    print("video: \(frames.count) frames")
}

struct Timeline: Decodable {
    struct Scene: Decodable { let id: String; let start: Double; let voiceStart: Double; let voiceEnd: Double }
    let duration: Double
    let scenes: [Scene]
}

struct Cue: Decodable { let sound: String; let at: Double; let level: Float }

/**
 * `drop` is the scene whose first word the beat grid starts on. A loop plays
 * from the start of scene `from` (or "start") to the start of `to` (or "finish"):
 * on the `bpm` grid (108 unless set) from the drop on, or at its own tempo if it
 * is `free`. The loops come from the Apple Loops pack `folder` (Tom Misch unless set).
 */
struct Music: Decodable {
    struct Loop: Decodable { let file: String; let level: Float; let from: String; let to: String; let free: Bool? }
    let folder: String?
    let bpm: Double?
    let drop: String
    let loops: [Loop]
}

let seconds = { (value: Double) in CMTime(seconds: value, preferredTimescale: 44_100) }

func load<T: Decodable>(_ type: T.Type, _ path: String) throws -> T {
    try JSONDecoder().decode(type, from: Data(contentsOf: URL(fileURLWithPath: path)))
}

func mix() throws {
    let timeline = try load(Timeline.self, "out/timeline.json")
    let music = try load(Music.self, "music.json")
    let cues = try load([Cue].self, "out/cues.json")
    let end = timeline.duration
    let scene = { (id: String) -> Timeline.Scene in timeline.scenes.first { $0.id == id }! }
    let time = { (mark: String) -> Double in mark == "start" ? 0 : mark == "finish" ? end : scene(mark).start }
    let drop = scene(music.drop).voiceStart
    let voiceEnd = timeline.scenes.last!.voiceEnd
    let loops = library + (music.folder ?? "Tom Misch") + "/"
    let beat = 60.0 / (music.bpm ?? 108)

    let composition = AVMutableComposition()
    let video = AVURLAsset(url: silent)
    let videoTrack = composition.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)!
    try videoTrack.insertTimeRange(CMTimeRange(start: .zero, duration: video.duration), of: video.tracks(withMediaType: .video)[0], at: .zero)

    let voice = AVURLAsset(url: URL(fileURLWithPath: "out/speech.wav"))
    let voiceTrack = composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)!
    try voiceTrack.insertTimeRange(CMTimeRange(start: .zero, duration: voice.duration), of: voice.tracks(withMediaType: .audio)[0], at: .zero)

    var params: [AVMutableAudioMixInputParameters] = []
    for loop in music.loops {
        let asset = AVURLAsset(url: URL(fileURLWithPath: loops + loop.file + ".caf"))
        let source = asset.tracks(withMediaType: .audio)[0]
        let sourceLength = asset.duration.seconds
        let free = loop.free ?? false
        let from = free ? time(loop.from) : max(time(loop.from), drop)
        let to = time(loop.to)
        let anchor = free ? from : drop
        let beats = free ? 0 : (sourceLength / beat).rounded()
        let length = free ? sourceLength : beats * beat
        let track = composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)!
        var k = Int(floor((from - anchor) / length))
        while anchor + Double(k) * length < to {
            let segment = anchor + Double(k) * length
            let clipStart = max(from, segment, 0)
            let clipEnd = min(to, segment + length, end)
            if clipEnd > clipStart + 0.01 {
                let ratio = sourceLength / length
                let range = CMTimeRange(start: seconds((clipStart - segment) * ratio), duration: seconds((clipEnd - clipStart) * ratio))
                try track.insertTimeRange(range, of: source, at: seconds(clipStart))
                if abs(ratio - 1) > 0.001 {
                    track.scaleTimeRange(CMTimeRange(start: seconds(clipStart), duration: range.duration), toDuration: seconds(clipEnd - clipStart))
                }
            }
            k += 1
        }
        // Quiet under the voice, up once it stops, eased in and out at its own edges, gone by the end.
        let level = AVMutableAudioMixInputParameters(track: track)
        if from > 0 { level.setVolume(0, at: .zero) }
        let under = loop.level * 0.17
        let after = loop.level * 0.3
        let fadeIn = free ? 0.6 : 0.05
        level.setVolumeRamp(fromStartVolume: 0, toEndVolume: under, timeRange: CMTimeRange(start: seconds(from), duration: seconds(fadeIn)))
        if to < end - 0.01 {
            level.setVolumeRamp(fromStartVolume: under, toEndVolume: 0, timeRange: CMTimeRange(start: seconds(to - 0.35), duration: seconds(0.35)))
        } else {
            let fadeFrom = max(voiceEnd + 0.3, end - 1.3)
            level.setVolumeRamp(fromStartVolume: under, toEndVolume: after, timeRange: CMTimeRange(start: seconds(voiceEnd), duration: seconds(0.3)))
            level.setVolumeRamp(fromStartVolume: after, toEndVolume: 0, timeRange: CMTimeRange(start: seconds(fadeFrom), duration: seconds(end - fadeFrom)))
        }
        params.append(level)
    }

    // Each sound on the first of its tracks that is free by then, its level set
    // in the quiet before it: a change right at its start lands a few
    // milliseconds late, and the sound's first click goes out at full volume.
    var tracks: [(track: AVMutableCompositionTrack, level: AVMutableAudioMixInputParameters, until: Double)] = []
    for cue in cues.sorted(by: { $0.at < $1.at }) where cue.at < end {
        let asset = AVURLAsset(url: URL(fileURLWithPath: "../out/sfx/\(cue.sound).wav"))
        let source = asset.tracks(withMediaType: .audio)[0]
        let start = max(0, cue.at)
        let length = min(asset.duration.seconds, end - start)
        var slot = tracks.firstIndex { $0.until <= start }
        if slot == nil {
            let track = composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)!
            tracks.append((track, AVMutableAudioMixInputParameters(track: track), 0))
            slot = tracks.count - 1
        }
        try tracks[slot!].track.insertTimeRange(CMTimeRange(start: .zero, duration: seconds(length)), of: source, at: seconds(start))
        tracks[slot!].level.setVolume(cue.level * soundLevel, at: seconds(tracks[slot!].until))
        tracks[slot!].until = start + length
    }
    params += tracks.map(\.level)

    let audioMix = AVMutableAudioMix()
    audioMix.inputParameters = params
    try? FileManager.default.removeItem(at: output)
    let export = AVAssetExportSession(asset: composition, presetName: AVAssetExportPresetHighestQuality)!
    export.outputURL = output
    export.outputFileType = .mp4
    export.audioMix = audioMix
    wait { done in export.exportAsynchronously(completionHandler: done) }
    if export.status != .completed { fatalError("export: \(String(describing: export.error))") }
    try? FileManager.default.removeItem(at: silent)
    print("wrote \(output.path), \(String(format: "%.1f", end)) s, \(cues.count) sounds on \(tracks.count) tracks")
}

if ProcessInfo.processInfo.environment["SKIP_VIDEO"] == nil { try writeVideo() }
try mix()
