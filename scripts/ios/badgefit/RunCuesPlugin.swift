import Foundation
import Capacitor
import AVFoundation
import UIKit
import MediaPlayer

/**
 * Hayden in your pocket (frontend/src/lib/police/pocket.js): his voice with the screen locked or
 * another app in front, over the member's music, which dips while he talks and comes back after.
 *
 *   keep({ on })        a silent audio session that mixes with other audio, so the app stays awake
 *                       during a run, a walk or a gym session (needs the `audio` background mode)
 *   schedule({ cues })  [{ in: seconds from now, text }]: said by the phone itself at their times
 *   clear()             forgets the scheduled lines (the app is on screen and speaks for itself)
 *   say({ text })       one line now, through the same session, in the phone's own voice
 *   play({ audio })     one clip now (base64 WAV: Hayden's natural voice from the server), with
 *                       the music turned down under it; answers { ms } when it starts
 * A scheduled cue may carry `audio` too: the clip is played, the phone's voice only without one.
 *   beat({ plan, now }) arms the pace tick: [{ in: seconds from now, gap: seconds between ticks
 *                       (0 quiet), vol }]. The phone starts it itself when the app leaves the screen;
 *                       with `now` it plays it from now on, on screen too, for the whole run (the
 *                       page then stays quiet). Answers { now: true } when this build can do that.
 *   beatStop()          takes the tick back for good (paused, finished, left the run)
 *   remote({ on, title, playing })  Test day in the phone's Now Playing, so the Apple Watch (its
 *                       Now Playing) and AirPods start and stop the timer: "remote" events
 *                       { cmd: play | pause | toggle | next }. Not mixed with other audio while on.
 */
@objc(RunCuesPlugin)
public class RunCuesPlugin: CAPPlugin, CAPBridgedPlugin, AVSpeechSynthesizerDelegate, AVAudioPlayerDelegate {
    public let identifier = "RunCuesPlugin"
    public let jsName = "RunCues"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "keep", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "schedule", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clear", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "say", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "play", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hush", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "beat", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "beatStop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remote", returnType: CAPPluginReturnPromise),
    ]

    private let speech = AVSpeechSynthesizer()
    private var keeper: AVAudioPlayer?
    private var clip: AVAudioPlayer?
    private var watch: Timer?
    private var timers: [Timer] = []
    private var on = false
    private var remoteOn = false

    // The pace tick: one tick and the silence after it, looped sample-exact by the audio engine.
    private let engine = AVAudioEngine()
    private let ticker = AVAudioPlayerNode()
    private let tickFormat = AVAudioFormat(standardFormatWithSampleRate: 44100, channels: 1)!
    private var tickerReady = false
    private var beatTimers: [Timer] = []
    private var beatGap: Double = 0
    private var beatVol: Float = 0.35

    // The pace tick, armed while the app is on screen and started by the phone itself when the app
    // leaves the screen (locking the phone, save mode, another app). The page hands the plan over
    // while it is awake, so nothing depends on the web page still running at that moment.
    private var armedPlan: [(t: Double, gap: Double, vol: Float)] = []
    private var armedAt: Date? = nil
    // `beat` with `now`: the phone plays the tick for the whole run, on screen and off, so nothing
    // has to change hands at the moment the phone locks or goes into Low Power Mode.
    private var continuous = false
    private var mending = false
    private var leaving: UIBackgroundTaskIdentifier = .invalid

    public override func load() {
        speech.delegate = self
        // A change of audio route or session (a line being said, headphones) stops the engine.
        NotificationCenter.default.addObserver(forName: .AVAudioEngineConfigurationChange, object: engine, queue: .main) { [weak self] _ in
            guard let self = self, self.beatGap > 0 else { return }
            self.playBeat(self.beatGap, self.beatVol)
        }
        NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in
            guard let self = self else { return }
            self.holdOn()
            if !self.continuous { self.startArmed() }
        }
        // Locking the phone (or Low Power Mode's quick auto-lock) starts here, a moment before the
        // app leaves the screen: the session has to be ours by then, or the phone stops the app.
        NotificationCenter.default.addObserver(forName: UIApplication.willResignActiveNotification, object: nil, queue: .main) { [weak self] _ in
            self?.holdOn()
        }
        NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
            guard let self = self else { return }
            // On screen again: the page plays the tick, unless the phone plays it the whole run.
            if self.continuous { self.mend() } else { self.stopBeat() }
        }
        // Other parts of the app share the one audio session: a rest tone or the page's own sounds
        // can switch it to a category that is silenced with the screen locked, or switch it off.
        // Put it back at once instead of on the next 3-second check, which may never come.
        NotificationCenter.default.addObserver(forName: AVAudioSession.routeChangeNotification, object: nil, queue: .main) { [weak self] note in
            let raw = note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt
            guard let self = self, let r = raw.flatMap(AVAudioSession.RouteChangeReason.init(rawValue:)) else { return }
            if r == .categoryChange || r == .override || r == .routeConfigurationChange {
                DispatchQueue.main.async { self.mend() }
            }
        }
        // A phone call, Siri or an alarm stops the session; once it ends, carry on.
        NotificationCenter.default.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] note in
            let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
            guard let self = self, raw.flatMap(AVAudioSession.InterruptionType.init(rawValue:)) == .ended else { return }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.mend() }
        }
        NotificationCenter.default.addObserver(forName: AVAudioSession.mediaServicesWereResetNotification, object: nil, queue: .main) { [weak self] _ in
            guard let self = self else { return }
            self.keeper = nil
            self.mend()
        }
    }

    /// Leaving the screen: the web page's own audio may let go of the session as it goes quiet,
    /// which stops ours with it, and the phone suspends an app that is not playing. A few seconds'
    /// grace and a few checks in them, so the session is ours again before the phone decides.
    private func holdOn() {
        guard on else { return }
        mend()
        if leaving == .invalid {
            leaving = UIApplication.shared.beginBackgroundTask(withName: "BadgeFit run audio") { [weak self] in self?.letGo() }
            DispatchQueue.main.asyncAfter(deadline: .now() + 10) { [weak self] in self?.letGo() }
        }
        for d in [0.3, 1.0, 2.0, 4.0, 8.0] {
            DispatchQueue.main.asyncAfter(deadline: .now() + d) { [weak self] in self?.mend() }
        }
    }

    private func letGo() {
        guard leaving != .invalid else { return }
        UIApplication.shared.endBackgroundTask(leaving)
        leaving = .invalid
    }

    /// While a session is on: our session category, the silent keeper playing, and the tick
    /// running if it should be. Safe to call often; changes nothing that is already right.
    private func mend() {
        guard on, !mending else { return }
        mending = true
        defer { mending = false }
        let s = AVAudioSession.sharedInstance()
        // Listening to the member (the microphone) has its own category: left alone.
        if s.category != .playAndRecord {
            let mixing = s.categoryOptions.contains(.mixWithOthers)
            if s.category != .playback || (remoteOn ? mixing : !mixing) { session(duck: talking) }
        }
        try? s.setActive(true)
        if keeper == nil {
            keeper = try? AVAudioPlayer(data: RunCuesPlugin.silence())
            keeper?.numberOfLoops = -1
            keeper?.volume = 0
        }
        if keeper?.isPlaying != true { keeper?.play() }
        if beatGap > 0 && (!engine.isRunning || !ticker.isPlaying) { playBeat(beatGap, beatVol) }
    }

    /// Starts the armed plan as of now: the step playing now at once, the later steps at their times.
    /// `keepGoing`: a tick already playing at the same pace carries on in step instead of restarting
    /// (the page hands a fresh plan at each step change, just as the phone itself moves on).
    private func startArmed(keepGoing: Bool = false) {
        guard let at = armedAt, !armedPlan.isEmpty else { return }
        let e = Date().timeIntervalSince(at)
        var current: (gap: Double, vol: Float)? = nil
        for step in armedPlan where step.t <= e { current = (step.gap, step.vol) }
        let same = keepGoing && current != nil && current!.gap > 0 && abs(current!.gap - beatGap) < 0.0005
            && current!.vol == beatVol && engine.isRunning && ticker.isPlaying
        beatTimers.forEach { $0.invalidate() }
        beatTimers = []
        if !same { stopBeat() }
        for step in armedPlan where step.t > e {
            let t = Timer(timeInterval: step.t - e, repeats: false) { [weak self] _ in
                guard let self = self else { return }
                if abs(step.gap - self.beatGap) < 0.0005 && step.vol == self.beatVol && self.ticker.isPlaying { return }
                self.playBeat(step.gap, step.vol)
            }
            RunLoop.main.add(t, forMode: .common)
            beatTimers.append(t)
        }
        if !same, let c = current { playBeat(c.gap, c.vol) }
    }

    /// One soft high tick (1900 Hz falling to 1150 Hz, 50 ms) and then silence, `gap` seconds long.
    private func tickBuffer(_ gap: Double, _ vol: Float) -> AVAudioPCMBuffer? {
        let rate = tickFormat.sampleRate
        let frames = AVAudioFrameCount(max(0.12, gap) * rate)
        guard let b = AVAudioPCMBuffer(pcmFormat: tickFormat, frameCapacity: frames), let d = b.floatChannelData?[0] else { return nil }
        b.frameLength = frames
        for i in 0..<Int(frames) { d[i] = 0 }
        var phase = 0.0
        let len = min(Int(0.05 * rate), Int(frames))
        for i in 0..<len {
            let t = Double(i) / rate
            let f = 1900 * pow(1150.0 / 1900.0, min(t, 0.03) / 0.03)
            phase += 2 * Double.pi * f / rate
            let env = t < 0.004 ? t / 0.004 : exp(-(t - 0.004) * 150)
            d[i] = Float(sin(phase) * env) * vol
        }
        return b
    }

    private func playBeat(_ gap: Double, _ vol: Float) {
        beatGap = gap; beatVol = vol
        ticker.stop()
        guard gap > 0 else { return }
        if !tickerReady {
            engine.attach(ticker)
            engine.connect(ticker, to: engine.mainMixerNode, format: tickFormat)
            tickerReady = true
        }
        if !engine.isRunning {
            do { try engine.start() } catch { return }
        }
        guard let b = tickBuffer(gap, vol) else { return }
        ticker.scheduleBuffer(b, at: nil, options: .loops, completionHandler: nil)
        ticker.play()
    }

    private func stopBeat() {
        beatTimers.forEach { $0.invalidate() }
        beatTimers = []
        beatGap = 0
        ticker.stop()
        if engine.isRunning { engine.stop() }
    }

    /// Arms the tick: `plan` items { in, gap, vol } with `in` counted from now. Starts at once when
    /// the app is already off screen or with `now`; otherwise it waits for the app to leave the screen.
    @objc func beat(_ call: CAPPluginCall) {
        let plan = call.getArray("plan", JSObject.self) ?? []
        let now = call.getBool("now") ?? false
        DispatchQueue.main.async {
            guard self.on else { call.reject("no session"); return }
            self.armedPlan = plan.prefix(80).map { step in
                (t: (step["in"] as? NSNumber)?.doubleValue ?? 0,
                 gap: (step["gap"] as? NSNumber)?.doubleValue ?? 0,
                 vol: Float((step["vol"] as? NSNumber)?.doubleValue ?? 0.35))
            }.sorted { $0.t < $1.t }
            self.armedAt = Date()
            self.continuous = now
            if now {
                self.mend()
                self.startArmed(keepGoing: true)
            } else if UIApplication.shared.applicationState == .background { self.startArmed() } else { self.stopBeat() }
            call.resolve(["now": now])
        }
    }

    @objc func remote(_ call: CAPPluginCall) {
        let want = call.getBool("on") ?? false
        let title = call.getString("title") ?? "Test day"
        let playing = call.getBool("playing") ?? false
        DispatchQueue.main.async {
            let cc = MPRemoteCommandCenter.shared()
            if want {
                if !self.remoteOn {
                    self.remoteOn = true
                    self.session(duck: false)
                    if self.keeper == nil {
                        self.keeper = try? AVAudioPlayer(data: RunCuesPlugin.silence())
                        self.keeper?.numberOfLoops = -1
                        self.keeper?.volume = 0
                    }
                    self.keeper?.play()
                    let pairs: [(MPRemoteCommand, String)] = [(cc.playCommand, "play"), (cc.pauseCommand, "pause"), (cc.togglePlayPauseCommand, "toggle"), (cc.nextTrackCommand, "next")]
                    for (command, name) in pairs {
                        command.isEnabled = true
                        command.addTarget { [weak self] _ in
                            self?.notifyListeners("remote", data: ["cmd": name])
                            return .success
                        }
                    }
                }
                MPNowPlayingInfoCenter.default().nowPlayingInfo = [
                    MPMediaItemPropertyTitle: title,
                    MPMediaItemPropertyArtist: "BadgeFit",
                    MPNowPlayingInfoPropertyPlaybackRate: playing ? 1.0 : 0.0,
                ]
            } else if self.remoteOn {
                self.remoteOn = false
                for command in [cc.playCommand, cc.pauseCommand, cc.togglePlayPauseCommand, cc.nextTrackCommand] {
                    command.removeTarget(nil)
                }
                MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
                if self.on { self.session(duck: false) } else {
                    self.keeper?.stop(); self.keeper = nil
                    try? AVAudioSession.sharedInstance().setActive(false, options: [.notifyOthersOnDeactivation])
                }
            }
            call.resolve()
        }
    }

    /// Takes the tick back for good: the run is paused, finished or left.
    @objc func beatStop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.armedPlan = []
            self.armedAt = nil
            self.continuous = false
            self.stopBeat()
            call.resolve()
        }
    }

    /// One second of silence as a WAV file in memory (8 kHz, 16-bit, mono).
    private static func silence() -> Data {
        let samples = 8000
        let dataSize = UInt32(samples * 2)
        var d = Data()
        func u32(_ v: UInt32) { var x = v.littleEndian; d.append(Data(bytes: &x, count: 4)) }
        func u16(_ v: UInt16) { var x = v.littleEndian; d.append(Data(bytes: &x, count: 2)) }
        d.append("RIFF".data(using: .ascii)!); u32(36 + dataSize)
        d.append("WAVE".data(using: .ascii)!)
        d.append("fmt ".data(using: .ascii)!); u32(16); u16(1); u16(1); u32(8000); u32(16000); u16(2); u16(16)
        d.append("data".data(using: .ascii)!); u32(dataSize)
        d.append(Data(count: Int(dataSize)))
        return d
    }

    /// The session Hayden talks through: plays with the screen locked and the silent switch on,
    /// beside other audio. `duck`: other audio turned down (while a line is being said).
    private func session(duck: Bool) {
        let s = AVAudioSession.sharedInstance()
        // Now Playing (remote) needs the app's own, unmixed session; otherwise it plays beside the music.
        let options: AVAudioSession.CategoryOptions = remoteOn ? [] : duck ? [.mixWithOthers, .duckOthers] : [.mixWithOthers]
        try? s.setCategory(.playback, mode: duck ? .voicePrompt : .default, options: options)
        try? s.setActive(true)
    }

    private func startKeeper() {
        if AVAudioSession.sharedInstance().category != .playAndRecord { session(duck: talking) }
        if keeper == nil {
            keeper = try? AVAudioPlayer(data: RunCuesPlugin.silence())
            keeper?.numberOfLoops = -1
            keeper?.volume = 0
        }
        if keeper?.isPlaying != true { keeper?.play() }
    }

    @objc func keep(_ call: CAPPluginCall) {
        let want = call.getBool("on") ?? false
        DispatchQueue.main.async {
            self.on = want
            self.watch?.invalidate(); self.watch = nil
            if want {
                self.startKeeper()
                // Another part of the app may change the audio session (a rest tone): put it back.
                self.watch = Timer.scheduledTimer(withTimeInterval: 3, repeats: true) { _ in self.mend() }
                RunLoop.main.add(self.watch!, forMode: .common)
            } else {
                self.continuous = false
                self.armedPlan = []
                self.armedAt = nil
                self.stopBeat()
                self.dropCues()
                self.speech.stopSpeaking(at: .immediate)
                self.clip?.stop(); self.clip = nil
                self.keeper?.stop(); self.keeper = nil
                try? AVAudioSession.sharedInstance().setActive(false, options: [.notifyOthersOnDeactivation])
            }
            call.resolve()
        }
    }

    private func dropCues() {
        timers.forEach { $0.invalidate() }
        timers = []
    }

    @objc func schedule(_ call: CAPPluginCall) {
        let cues = call.getArray("cues", JSObject.self) ?? []
        DispatchQueue.main.async {
            self.dropCues()
            for cue in cues.prefix(80) {
                guard let text = cue["text"] as? String, !text.isEmpty else { continue }
                let audio = (cue["audio"] as? String).flatMap { Data(base64Encoded: $0) }
                let after = (cue["in"] as? NSNumber)?.doubleValue ?? 0
                guard after > 0 else { continue }
                let t = Timer(timeInterval: after, repeats: false) { _ in
                    if let audio = audio, self.playClip(audio) > 0 { return }
                    self.speak(text)
                }
                RunLoop.main.add(t, forMode: .common)
                self.timers.append(t)
            }
            call.resolve(["scheduled": self.timers.count])
        }
    }

    @objc func clear(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.dropCues()
            call.resolve()
        }
    }

    @objc func say(_ call: CAPPluginCall) {
        guard let text = call.getString("text"), !text.isEmpty else {
            call.reject("nothing to say")
            return
        }
        DispatchQueue.main.async {
            self.speak(text)
            call.resolve()
        }
    }

    @objc func play(_ call: CAPPluginCall) {
        guard let b64 = call.getString("audio"), let data = Data(base64Encoded: b64) else {
            call.reject("no audio")
            return
        }
        DispatchQueue.main.async {
            let ms = self.playClip(data)
            if ms > 0 { call.resolve(["ms": ms]) } else { call.reject("could not play") }
        }
    }

    @objc func hush(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.clip?.stop(); self.clip = nil
            self.speech.stopSpeaking(at: .immediate)
            self.ended()
            call.resolve()
        }
    }

    private var talking: Bool { speech.isSpeaking || clip?.isPlaying == true }

    /// Plays one clip over the music (turned down meanwhile); its length in ms, 0 when it cannot.
    private func playClip(_ data: Data) -> Int {
        guard let p = try? AVAudioPlayer(data: data) else { return 0 }
        session(duck: true)
        clip?.stop()
        speech.stopSpeaking(at: .immediate)
        clip = p
        p.delegate = self
        guard p.play() else { clip = nil; ended(); return 0 }
        return max(1, Int(p.duration * 1000))
    }

    public func audioPlayerDidFinishPlaying(_ player: AVAudioPlayer, successfully flag: Bool) {
        if player === clip { clip = nil; ended() }
    }

    private func speak(_ text: String) {
        session(duck: true)
        let u = AVSpeechUtterance(string: text)
        u.voice = RunCuesPlugin.voice()
        u.rate = AVSpeechUtteranceDefaultSpeechRate * 0.95
        u.pitchMultiplier = 0.8
        speech.speak(u)
    }

    /// A male English voice when the phone has one (Hayden), else the phone's English voice.
    private static func voice() -> AVSpeechSynthesisVoice? {
        let english = AVSpeechSynthesisVoice.speechVoices().filter { $0.language.hasPrefix("en") }
        let male = english.filter { $0.gender == .male }
        // The best-sounding male voice (premium, then enhanced), Australian or British first.
        let order: (AVSpeechSynthesisVoice) -> Int = { v in (v.language == "en-AU" ? 2 : v.language == "en-GB" ? 1 : 0) }
        let best = male.sorted { ($0.quality.rawValue, order($0)) > ($1.quality.rawValue, order($1)) }.first
        return best ?? AVSpeechSynthesisVoice(language: "en-AU") ?? AVSpeechSynthesisVoice(language: "en-US")
    }

    public func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) { ended() }
    public func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) { ended() }

    /// Music back up once nothing is left to say; the silent session stays while a session is on.
    private func ended() {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) {
            guard !self.talking else { return }
            if self.on { self.session(duck: false) } else {
                try? AVAudioSession.sharedInstance().setActive(false, options: [.notifyOthersOnDeactivation])
            }
        }
    }
}
