import Foundation
import Capacitor
import AVFoundation
import UIKit

/**
 * The agility timer's beep: one short, high, sharp tone for go, the finish line and the 20 s
 * cut-off, loud enough to hear from the far cones and played even with the phone on silent.
 * The page's own beeps follow the ring/silent switch (the app's audio session is .ambient), and
 * a runner can't check a switch mid-test, so this one asks for .playback while the timer is open
 * and hands the session back with release(). Music keeps playing and only turns down for it.
 *
 * Usage from JS (frontend/src/lib/police/sharp-beep.js):
 *   const B = registerPlugin('SharpBeep')
 *   await B.prepare()   // in the tap that starts the timer: renders the tone, sets the session
 *   B.play()            // as close to instant as the phone allows, with a firm tap
 *   B.release()         // when the timer closes: the switch counts again
 */
@objc(SharpBeepPlugin)
public class SharpBeepPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SharpBeepPlugin"
    public let jsName = "SharpBeep"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "prepare", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "play", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "release", returnType: CAPPluginReturnPromise),
    ]
    private var player: AVAudioPlayer?
    private let tap = UIImpactFeedbackGenerator(style: .heavy)

    // 3.1 kHz, where a phone speaker is loudest and the ear is keenest; 180 ms with a 3 ms edge.
    static let freq = 3100.0, dur = 0.18, rate = 44100

    static func samples() -> [Int16] {
        let n = Int(dur * Double(rate)), edge = Int(0.003 * Double(rate))
        var peak = 0.0
        for k in 0..<1024 { let x = 2 * Double.pi * Double(k) / 1024; peak = max(peak, abs(sin(x) + 0.33 * sin(3 * x))) }
        return (0..<n).map { i -> Int16 in
            let x = 2 * Double.pi * freq * Double(i) / Double(rate)
            let env = min(1.0, Double(i) / Double(edge), Double(n - i) / Double(edge))
            return Int16(((sin(x) + 0.33 * sin(3 * x)) / peak * env * 0.97 * 32767).rounded())
        }
    }

    static func wav() -> Data {
        let s = samples()
        var d = Data()
        func u32(_ v: UInt32) { var x = v.littleEndian; d.append(Data(bytes: &x, count: 4)) }
        func u16(_ v: UInt16) { var x = v.littleEndian; d.append(Data(bytes: &x, count: 2)) }
        d.append("RIFF".data(using: .ascii)!); u32(UInt32(36 + s.count * 2)); d.append("WAVEfmt ".data(using: .ascii)!)
        u32(16); u16(1); u16(1); u32(UInt32(rate)); u32(UInt32(rate * 2)); u16(2); u16(16)
        d.append("data".data(using: .ascii)!); u32(UInt32(s.count * 2))
        for v in s { var x = v.littleEndian; d.append(Data(bytes: &x, count: 2)) }
        return d
    }

    private func loud() throws {
        let session = AVAudioSession.sharedInstance()
        if session.category != .playback {
            try session.setCategory(.playback, mode: .default, options: [.mixWithOthers, .duckOthers])
        }
        try session.setActive(true)
    }

    @objc func prepare(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            do {
                if self.player == nil { self.player = try AVAudioPlayer(data: SharpBeepPlugin.wav()) }
                self.player?.volume = 1
                self.player?.prepareToPlay()
                try self.loud()
                self.tap.prepare()
                call.resolve()
            } catch { call.reject("could not set up the beep") }
        }
    }

    @objc func play(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let p = self.player else { call.reject("not prepared"); return }
            // A spoken line in between may have changed the session; ask again (no-op if not).
            try? self.loud()
            p.currentTime = 0
            p.play()
            self.tap.impactOccurred()
            call.resolve()
        }
    }

    @objc func release(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.player?.stop()
            let session = AVAudioSession.sharedInstance()
            try? session.setActive(false, options: [.notifyOthersOnDeactivation])
            // Back to the app's usual kind, which keeps to the ring/silent switch.
            try? session.setCategory(.ambient, mode: .default, options: [])
            call.resolve()
        }
    }
}
