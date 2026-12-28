// Frames to H.264, then the tightened voice over the reel's bed of Apple Loops
// (music.json) and the sounds its scenes cued: swift ../encode.swift <reel>,
// run in that reel's folder, writes out/<reel>.mp4. The bed ducks under every
// word, the music opening a pocket where speech is understood, and the mix
// names any word the bed still crowds. SKIP_VIDEO=1 mixes the sound again over
// the last render's video; STEMS=1 also writes the ducked music and sounds.
import AVFoundation
import AppKit

let reel = CommandLine.arguments[1]
let fps: Int32 = 30
let rate = 44_100.0
let size = CGSize(width: 1080, height: 1920)
let output = URL(fileURLWithPath: "out/\(reel).mp4")
let silent = URL(fileURLWithPath: "out/silent.mp4")
let mixed = URL(fileURLWithPath: "out/mix.wav")
let library = "/Library/Audio/Apple Loops/Apple/"
let soundLevel: Float = 0.6
let soundDuck: Float = 0.75
let musicDuck: Float = 0.3
let musicPocket: Float = 0.6
let clearBy = 12.0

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
    struct Word: Decodable { let text: String; let start: Double; let end: Double }
    struct Scene: Decodable { let id: String; let start: Double; let voiceStart: Double; let voiceEnd: Double; let words: [Word] }
    let duration: Double
    let scenes: [Scene]
}

struct Cue: Decodable { let sound: String; let at: Double; let level: Float }

/**
 * `drop` is the scene whose first word the beat grid starts on. A loop plays
 * from the start of scene `from` (or "start") to the start of `to` (or "finish"):
 * on the `bpm` grid (108 unless set) from the drop on, or at its own tempo if it
 * is `free`, fading in over `fade` seconds. The loops come from the Apple Loops
 * pack `folder` (Tom Misch unless set).
 */
struct Music: Decodable {
    struct Loop: Decodable { let file: String; let level: Float; let from: String; let to: String; let free: Bool?; let fade: Double? }
    let folder: String?
    let bpm: Double?
    let drop: String
    let loops: [Loop]
}

let seconds = { (value: Double) in CMTime(seconds: value, preferredTimescale: 44_100) }

func load<T: Decodable>(_ type: T.Type, _ path: String) throws -> T {
    try JSONDecoder().decode(type, from: Data(contentsOf: URL(fileURLWithPath: path)))
}

/** The loops laid out on their tracks, each quiet under the voice and up once it stops. */
func arrange(_ music: Music, _ timeline: Timeline) throws -> (AVMutableComposition, AVMutableAudioMix) {
    let end = timeline.duration
    let scene = { (id: String) -> Timeline.Scene in timeline.scenes.first { $0.id == id }! }
    let time = { (mark: String) -> Double in mark == "start" ? 0 : mark == "finish" ? end : scene(mark).start }
    let drop = scene(music.drop).voiceStart
    let voiceEnd = timeline.scenes.last!.voiceEnd
    let loops = library + (music.folder ?? "Tom Misch") + "/"
    let beat = 60.0 / (music.bpm ?? 108)

    let composition = AVMutableComposition()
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
        let level = AVMutableAudioMixInputParameters(track: track)
        if from > 0 { level.setVolume(0, at: .zero) }
        let under = loop.level * 0.17
        let after = loop.level * 0.3
        let fadeIn = loop.fade ?? (free ? 0.6 : 0.05)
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
    let audioMix = AVMutableAudioMix()
    audioMix.inputParameters = params
    return (composition, audioMix)
}

/** The arranged loops as left and right samples, `frames` long. */
func render(_ composition: AVComposition, _ audioMix: AVAudioMix, frames: Int) throws -> [[Float]] {
    var channels = [[Float]](repeating: [Float](repeating: 0, count: frames), count: 2)
    let tracks = composition.tracks(withMediaType: .audio)
    if tracks.isEmpty { return channels }
    let reader = try AVAssetReader(asset: composition)
    let out = AVAssetReaderAudioMixOutput(audioTracks: tracks, audioSettings: [
        AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: rate, AVNumberOfChannelsKey: 2, AVLinearPCMBitDepthKey: 32,
        AVLinearPCMIsFloatKey: true, AVLinearPCMIsBigEndianKey: false, AVLinearPCMIsNonInterleaved: false,
    ])
    out.audioMix = audioMix
    reader.add(out)
    reader.startReading()
    while let buffer = out.copyNextSampleBuffer() {
        guard let block = CMSampleBufferGetDataBuffer(buffer) else { continue }
        let start = Int((CMSampleBufferGetPresentationTimeStamp(buffer).seconds * rate).rounded())
        let count = CMBlockBufferGetDataLength(block) / 4
        var chunk = [Float](repeating: 0, count: count)
        chunk.withUnsafeMutableBytes { _ = CMBlockBufferCopyDataBytes(block, atOffset: 0, dataLength: count * 4, destination: $0.baseAddress!) }
        for i in 0..<count / 2 where start + i >= 0 && start + i < frames {
            channels[0][start + i] = chunk[2 * i]
            channels[1][start + i] = chunk[2 * i + 1]
        }
    }
    if reader.status != .completed { fatalError("music: \(String(describing: reader.error))") }
    return channels
}

func mono(_ path: String) throws -> [Float] {
    let file = try AVAudioFile(forReading: URL(fileURLWithPath: path))
    if file.processingFormat.sampleRate != rate { fatalError("\(path) is not 44.1 kHz") }
    let buffer = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(file.length))!
    try file.read(into: buffer)
    let count = Int(file.processingFormat.channelCount)
    var out = [Float](repeating: 0, count: Int(buffer.frameLength))
    for c in 0..<count {
        let channel = buffer.floatChannelData![c]
        for i in out.indices { out[i] += channel[i] / Float(count) }
    }
    return out
}

/** Every cued sound at its moment and level, `frames` long. */
func sounds(_ cues: [Cue], frames: Int) throws -> [Float] {
    var out = [Float](repeating: 0, count: frames)
    var cache: [String: [Float]] = [:]
    for cue in cues {
        let sound = try cache[cue.sound] ?? mono("../out/sfx/\(cue.sound).wav")
        cache[cue.sound] = sound
        let start = Int((max(0, cue.at) * rate).rounded())
        for (i, s) in sound.enumerated() where start + i < frames { out[start + i] += s * cue.level * soundLevel }
    }
    return out
}

/**
 * How much the voice is speaking at each sample, 0 to 1: on from 40 ms before
 * a word to 120 ms after it, so the bed is already down for its first sound.
 */
func speaking(_ voice: [Float], frames: Int) -> [Float] {
    let hop = Int(rate / 100)
    let levels = stride(from: 0, to: voice.count, by: hop).map { i -> Float in
        let part = voice[i..<min(i + hop, voice.count)]
        return (part.reduce(0) { $0 + $1 * $1 } / Float(part.count)).squareRoot()
    }
    let threshold = (levels.max() ?? 0) * 0.06
    var held = [Float](repeating: 0, count: levels.count)
    for (i, level) in levels.enumerated() where level > threshold {
        for j in max(0, i - 4)...min(levels.count - 1, i + 12) { held[j] = 1 }
    }
    var k: Float = 0
    let eased = held.map { target -> Float in
        k += (target - k) * (target > k ? 0.5 : 0.08)
        return k
    }
    return (0..<frames).map { i in
        let j = i / hop
        guard j + 1 < eased.count else { return 0 }
        return eased[j] + (eased[j + 1] - eased[j]) * Float(i % hop) / Float(hop)
    }
}

/**
 * The 1 to 4 kHz band, where consonants decide whether a word is understood,
 * filtered forwards and back so it lines up with the signal it came from.
 */
func speechBand(_ signal: [Float]) -> [Float] {
    func biquad(_ input: [Float], high: Bool, at frequency: Double) -> [Float] {
        let w = 2 * Double.pi * frequency / rate, alpha = sin(w) / (2 * 0.7071), c = cos(w), a0 = 1 + alpha
        let b0 = Float((high ? (1 + c) : (1 - c)) / 2 / a0), b1 = Float((high ? -(1 + c) : (1 - c)) / a0)
        let a1 = Float(-2 * c / a0), a2 = Float((1 - alpha) / a0)
        var (x1, x2, y1, y2): (Float, Float, Float, Float) = (0, 0, 0, 0)
        return input.map { x in
            let y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2
            (x2, x1, y2, y1) = (x1, x, y1, y)
            return y
        }
    }
    let once = { (x: [Float]) in biquad(biquad(x, high: true, at: 1000), high: false, at: 4000) }
    return Array(once(Array(once(signal).reversed())).reversed())
}

/** How far above the bed, its music and its sounds each word stands in the speech band, in dB. */
func clarity(_ voice: [Float], music: [Float], sounds: [Float], _ words: [Timeline.Word]) -> [(word: String, at: Double, db: Double, music: Double, sounds: Double)] {
    let bed = zip(music, sounds).map { $0 + $1 }
    let v = speechBand(voice), m = speechBand(music), s = speechBand(sounds), b = speechBand(bed)
    let rms = { (x: [Float], from: Int, to: Int) in max((x[from..<to].reduce(0) { $0 + Double($1 * $1) } / Double(to - from)).squareRoot(), 1e-9) }
    return words.compactMap { word in
        let from = Int(word.start * rate)
        let to = min(max(Int(word.end * rate), from + Int(rate * 0.08)), v.count, b.count)
        guard to > from else { return nil }
        let over = { (x: [Float]) in 20 * log10(rms(v, from, to) / rms(x, from, to)) }
        return (word.text, word.start, over(b), over(m), over(s))
    }
}

func write(_ channels: [[Float]], to url: URL) throws {
    let format = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 2)!
    let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(channels[0].count))!
    buffer.frameLength = buffer.frameCapacity
    for c in 0..<2 { channels[c].withUnsafeBufferPointer { buffer.floatChannelData![c].update(from: $0.baseAddress!, count: $0.count) } }
    try? FileManager.default.removeItem(at: url)
    let file = try AVAudioFile(forWriting: url, settings: [
        AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: rate, AVNumberOfChannelsKey: 2,
        AVLinearPCMBitDepthKey: 24, AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false,
    ], commonFormat: .pcmFormatFloat32, interleaved: false)
    try file.write(from: buffer)
}

/**
 * Voice, ducked music and ducked sounds, peaking at -1 dBFS, to out/mix.wav.
 * Under a word the music drops a little and its speech band most of the way.
 */
func mix() throws {
    let timeline = try load(Timeline.self, "out/timeline.json")
    let cues = try load([Cue].self, "out/cues.json").filter { $0.at < timeline.duration }
    let frames = Int(timeline.duration * rate)
    let (composition, audioMix) = try arrange(load(Music.self, "music.json"), timeline)
    let music = try render(composition, audioMix, frames: frames)
    let effects = try sounds(cues, frames: frames)
    let voice = try mono("out/speech.wav")
    let key = speaking(voice, frames: frames)
    let bands = music.map(speechBand)

    var ducked = (music: [Float](repeating: 0, count: frames), sounds: [Float](repeating: 0, count: frames))
    var out = [[Float]](repeating: [Float](repeating: 0, count: frames), count: 2)
    for i in 0..<frames {
        let fx = effects[i] * (1 - soundDuck * key[i])
        let m = 1 - musicDuck * key[i], pocket = musicPocket * key[i]
        let left = (music[0][i] - pocket * bands[0][i]) * m, right = (music[1][i] - pocket * bands[1][i]) * m
        let v = i < voice.count ? voice[i] : 0
        out[0][i] = v + left + fx
        out[1][i] = v + right + fx
        ducked.music[i] = (left + right) / 2
        ducked.sounds[i] = fx
    }
    let peak = out.flatMap { $0 }.reduce(Float(0)) { max($0, abs($1)) }
    let gain = 0.891 / peak
    try write(out.map { $0.map { $0 * gain } }, to: mixed)
    if ProcessInfo.processInfo.environment["STEMS"] != nil {
        try write([ducked.music, ducked.music], to: URL(fileURLWithPath: "out/music.wav"))
        try write([ducked.sounds, ducked.sounds], to: URL(fileURLWithPath: "out/sounds.wav"))
    }

    let talking = (0..<min(frames, voice.count)).filter { key[$0] > 0.5 }
    let power = { (x: [Float]) in 10 * log10(talking.reduce(0.0) { $0 + Double(x[$1] * x[$1]) } / Double(talking.count)) }
    print(String(format: "music %.1f dB under the voice while it speaks", power(voice) - power(ducked.music)))

    let scores = clarity(voice, music: ducked.music, sounds: ducked.sounds, timeline.scenes.flatMap(\.words))
    let crowded = scores.filter { $0.db < clearBy }
    let closest = scores.min { $0.db < $1.db }!
    print(String(format: "mix: %.1f s, %d sounds, peak %.1f dBFS raised %.1f dB", timeline.duration, cues.count, 20 * log10(peak), 20 * log10(gain)))
    if crowded.isEmpty {
        print(String(format: "clarity: every word %.0f dB or more over the bed (closest: \"%@\" at %.1f dB)", clearBy, closest.word, closest.db))
    } else {
        print(String(format: "clarity: %d words less than %.0f dB over the bed:", crowded.count, clearBy))
        for w in crowded { print(String(format: "  %5.2f s  %@  %.1f dB (music %.1f, sounds %.1f)", w.at, w.word, w.db, w.music, w.sounds)) }
    }
}

/**
 * The video, copied as it is, with the mix under it in 256 kbps AAC, as
 * out/<reel>.mp4: one lossy pass fewer for a voice that Instagram encodes again.
 */
func mux() throws {
    let video = AVURLAsset(url: silent)
    let audio = AVURLAsset(url: mixed)
    let videoTrack = video.tracks(withMediaType: .video)[0]
    let videoReader = try AVAssetReader(asset: video)
    let audioReader = try AVAssetReader(asset: audio)
    let frames = AVAssetReaderTrackOutput(track: videoTrack, outputSettings: nil)
    let samples = AVAssetReaderTrackOutput(track: audio.tracks(withMediaType: .audio)[0], outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM])
    videoReader.add(frames)
    audioReader.add(samples)

    try? FileManager.default.removeItem(at: output)
    let writer = try AVAssetWriter(outputURL: output, fileType: .mp4)
    let videoInput = AVAssetWriterInput(mediaType: .video, outputSettings: nil, sourceFormatHint: (videoTrack.formatDescriptions.first as! CMFormatDescription))
    let audioInput = AVAssetWriterInput(mediaType: .audio, outputSettings: [
        AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: rate, AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: 256_000,
    ])
    writer.add(videoInput)
    writer.add(audioInput)
    videoReader.startReading()
    audioReader.startReading()
    writer.startWriting()
    writer.startSession(atSourceTime: .zero)

    let group = DispatchGroup()
    for (input, source, name) in [(videoInput, frames, "video"), (audioInput, samples, "audio")] {
        group.enter()
        input.requestMediaDataWhenReady(on: DispatchQueue(label: name)) {
            while input.isReadyForMoreMediaData {
                guard let buffer = source.copyNextSampleBuffer() else {
                    input.markAsFinished()
                    group.leave()
                    return
                }
                input.append(buffer)
            }
        }
    }
    group.wait()
    wait { done in writer.finishWriting(completionHandler: done) }
    if writer.status != .completed { fatalError("mux: \(String(describing: writer.error))") }
    print("wrote \(output.path)")
}

if ProcessInfo.processInfo.environment["SKIP_VIDEO"] == nil { try writeVideo() }
try mix()
if FileManager.default.fileExists(atPath: silent.path) { try mux() }
