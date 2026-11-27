// Joins out/frames into an H.264 video and lays each scene's voice line in at
// its scene's start: swift encode.swift <output.mp4>
import AVFoundation
import AppKit

let fps: Int32 = 30
let size = CGSize(width: 1080, height: 1920)
let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let output = URL(fileURLWithPath: CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "out/short.mp4", relativeTo: root)
let silent = root.appendingPathComponent("out/silent.mp4")

func writeVideo() throws {
    let frames = try FileManager.default.contentsOfDirectory(atPath: "out/frames").filter { $0.hasSuffix(".jpg") }.sorted()
    try? FileManager.default.removeItem(at: silent)
    let writer = try AVAssetWriter(outputURL: silent, fileType: .mp4)
    let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
        AVVideoCodecKey: AVVideoCodecType.h264,
        AVVideoWidthKey: size.width,
        AVVideoHeightKey: size.height,
        AVVideoCompressionPropertiesKey: [
            AVVideoAverageBitRateKey: 14_000_000,
            AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
        ],
    ])
    input.expectsMediaDataInRealTime = false
    let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB,
        kCVPixelBufferWidthKey as String: size.width,
        kCVPixelBufferHeightKey as String: size.height,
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
        let context = CGContext(
            data: CVPixelBufferGetBaseAddress(buffer), width: Int(size.width), height: Int(size.height), bitsPerComponent: 8,
            bytesPerRow: CVPixelBufferGetBytesPerRow(buffer), space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue
        )
        context?.draw(image, in: CGRect(origin: .zero, size: size))
        CVPixelBufferUnlockBaseAddress(buffer, [])
        adaptor.append(buffer, withPresentationTime: CMTime(value: CMTimeValue(index), timescale: fps))
    }
    input.markAsFinished()
    let done = DispatchSemaphore(value: 0)
    writer.finishWriting { done.signal() }
    done.wait()
    if writer.status != .completed { fatalError("video: \(String(describing: writer.error))") }
    print("video: \(frames.count) frames")
}

struct Scene: Decodable { let id: String }
struct Timing: Decodable { let duration: Double; let offset: Double }

func mix() throws {
    let scenes = try JSONDecoder().decode([Scene].self, from: Data(contentsOf: URL(fileURLWithPath: "scenes.json")))
    let timings = try JSONDecoder().decode([String: Timing].self, from: Data(contentsOf: URL(fileURLWithPath: "out/timings.json")))
    let composition = AVMutableComposition()
    let video = AVURLAsset(url: silent)
    let videoTrack = composition.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)!
    let source = video.tracks(withMediaType: .video)[0]
    try videoTrack.insertTimeRange(CMTimeRange(start: .zero, duration: video.duration), of: source, at: .zero)
    let audioTrack = composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)!

    var start = 0.0
    for scene in scenes {
        let timing = timings[scene.id]!
        let voice = AVURLAsset(url: URL(fileURLWithPath: "out/voice/\(scene.id).aiff"))
        if let track = voice.tracks(withMediaType: .audio).first {
            let at = CMTime(seconds: start + timing.offset, preferredTimescale: 600)
            try audioTrack.insertTimeRange(CMTimeRange(start: .zero, duration: voice.duration), of: track, at: at)
        }
        start += timing.duration
    }

    try? FileManager.default.removeItem(at: output)
    let export = AVAssetExportSession(asset: composition, presetName: AVAssetExportPresetHighestQuality)!
    export.outputURL = output
    export.outputFileType = .mp4
    let done = DispatchSemaphore(value: 0)
    export.exportAsynchronously { done.signal() }
    done.wait()
    if export.status != .completed { fatalError("export: \(String(describing: export.error))") }
    try? FileManager.default.removeItem(at: silent)
    print("wrote \(output.path), \(String(format: "%.1f", start)) s")
}

try writeVideo()
try mix()
