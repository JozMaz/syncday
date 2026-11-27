// Frames to H.264, then the voice and a bed of Apple Loops laid under it:
// swift encode.swift out/story.mp4
import AVFoundation
import AppKit

let fps: Int32 = 30
let size = CGSize(width: 1080, height: 1920)
let output = URL(fileURLWithPath: CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "out/story.mp4")
let silent = URL(fileURLWithPath: "out/silent.mp4")
let loops = "/Library/Audio/Apple Loops/Apple/Tom Misch/"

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

/** One loop repeated on the beat grid anchored at `drop`, between `from` and `to`. */
struct Part { let file: String; let level: Float; let from: Double; let to: Double }

let seconds = { (value: Double) in CMTime(seconds: value, preferredTimescale: 44_100) }

func mix() throws {
    let timeline = try JSONDecoder().decode(Timeline.self, from: Data(contentsOf: URL(fileURLWithPath: "out/timeline.json")))
    let scene = { (id: String) in timeline.scenes.first { $0.id == id }! }
    let end = timeline.duration
    let drop = scene("meet").voiceStart
    let bar16 = 16 * 60.0 / 108
    let parts = [
        Part(file: "Feeling The Flow Percussion", level: 0.55, from: 0, to: end),
        Part(file: "Feeling The Flow Synth Chords 02", level: 0.6, from: scene("turn").start, to: drop),
        Part(file: "Feeling The Flow Synth Chords 01", level: 0.5, from: drop, to: end),
        Part(file: "Feeling The Flow Electric Bass", level: 0.85, from: drop, to: end),
        Part(file: "Feeling The Flow Guitar Chords", level: 0.55, from: drop, to: end),
        Part(file: "Shuffling Snare Break", level: 0.9, from: drop, to: end),
        Part(file: "Feeling The Flow Guitar Lead", level: 0.5, from: scene("end").start, to: end),
    ]

    let composition = AVMutableComposition()
    let video = AVURLAsset(url: silent)
    let videoTrack = composition.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)!
    try videoTrack.insertTimeRange(CMTimeRange(start: .zero, duration: video.duration), of: video.tracks(withMediaType: .video)[0], at: .zero)

    let voice = AVURLAsset(url: URL(fileURLWithPath: "out/voice.mp3"))
    let voiceTrack = composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)!
    try voiceTrack.insertTimeRange(CMTimeRange(start: .zero, duration: voice.duration), of: voice.tracks(withMediaType: .audio)[0], at: .zero)

    let voiceEnd = timeline.scenes.last!.voiceEnd
    var params: [AVMutableAudioMixInputParameters] = []
    for part in parts {
        let asset = AVURLAsset(url: URL(fileURLWithPath: loops + part.file + ".caf"))
        let source = asset.tracks(withMediaType: .audio)[0]
        let sourceLength = asset.duration.seconds
        let beats = (sourceLength / (60.0 / 108)).rounded() >= 30 ? 32.0 : 16.0
        let length = part.file.hasPrefix("Shuffling") ? bar16 : beats * 60 / 108
        let track = composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)!
        var k = Int(floor((part.from - drop) / length))
        while drop + Double(k) * length < part.to {
            let segment = drop + Double(k) * length
            let clipStart = max(part.from, segment, 0)
            let clipEnd = min(part.to, segment + length, end)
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
        // Quiet under the voice, up once it stops, gone by the end.
        let level = AVMutableAudioMixInputParameters(track: track)
        let under = part.level * 0.17
        let after = part.level * 0.32
        level.setVolumeRamp(fromStartVolume: 0, toEndVolume: under, timeRange: CMTimeRange(start: .zero, duration: seconds(0.6)))
        let fadeFrom = max(voiceEnd + 0.6, end - 2.4)
        level.setVolumeRamp(fromStartVolume: under, toEndVolume: after, timeRange: CMTimeRange(start: seconds(voiceEnd), duration: seconds(0.6)))
        level.setVolumeRamp(fromStartVolume: after, toEndVolume: 0, timeRange: CMTimeRange(start: seconds(fadeFrom), duration: seconds(end - fadeFrom)))
        params.append(level)
    }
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
    print("wrote \(output.path), \(String(format: "%.1f", end)) s, drop at \(String(format: "%.2f", drop)) s")
}

if ProcessInfo.processInfo.environment["SKIP_VIDEO"] == nil { try writeVideo() }
try mix()
