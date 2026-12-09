// Speeds the tightened take up by RATE without raising its pitch, so a reel
// talks faster: out/speech.wav and out/speech.json are rewritten in place.
// Run in a reel's folder: swift ../speed.swift 1.18
import AVFoundation

let rate = Float(CommandLine.arguments[1])!
let wav = URL(fileURLWithPath: "out/speech.wav")
let source = try AVAudioFile(forReading: wav)
let format = source.processingFormat
let input = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(source.length))!
try source.read(into: input)

let engine = AVAudioEngine()
let player = AVAudioPlayerNode()
let pitch = AVAudioUnitTimePitch()
pitch.rate = rate
engine.attach(player)
engine.attach(pitch)
engine.connect(player, to: pitch, format: format)
engine.connect(pitch, to: engine.mainMixerNode, format: format)
try engine.enableManualRenderingMode(.offline, format: format, maximumFrameCount: 4096)
try engine.start()
player.scheduleBuffer(input)
player.play()

let total = AVAudioFramePosition(Double(source.length) / Double(rate))
let chunk = AVAudioPCMBuffer(pcmFormat: engine.manualRenderingFormat, frameCapacity: engine.manualRenderingMaximumFrameCount)!
let settings: [String: Any] = [
    AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: format.sampleRate, AVNumberOfChannelsKey: format.channelCount,
    AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false,
]
let faster = URL(fileURLWithPath: "out/speech-faster.wav")
try? FileManager.default.removeItem(at: faster)
do {
    let output = try AVAudioFile(forWriting: faster, settings: settings, commonFormat: .pcmFormatFloat32, interleaved: false)
    while engine.manualRenderingSampleTime < total {
        let frames = min(AVAudioFrameCount(total - engine.manualRenderingSampleTime), chunk.frameCapacity)
        guard try engine.renderOffline(frames, to: chunk) == .success else { fatalError("render failed") }
        try output.write(from: chunk)
    }
}
engine.stop()
try FileManager.default.removeItem(at: wav)
try FileManager.default.moveItem(at: faster, to: wav)

let json = URL(fileURLWithPath: "out/speech.json")
var take = try JSONSerialization.jsonObject(with: Data(contentsOf: json)) as! [String: Any]
var alignment = take["alignment"] as! [String: Any]
for key in ["character_start_times_seconds", "character_end_times_seconds"] {
    alignment[key] = (alignment[key] as! [Double]).map { $0 / Double(rate) }
}
take["alignment"] = alignment
try JSONSerialization.data(withJSONObject: take).write(to: json)
print(String(format: "%.2fx: %.2f s -> %.2f s", rate, Double(source.length) / format.sampleRate, Double(total) / format.sampleRate))
