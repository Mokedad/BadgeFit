import Foundation
import Capacitor
import UIKit

/**
 * The push-up counter's sensor: the iPhone's proximity sensor (the one that darkens the screen on
 * a call), so a phone lying face up under the chest feels each rep with no camera at all. It
 * only says near or far; frontend/src/lib/police/rep-counter.js turns that into reps. The screen
 * goes dark while something is close, as on a call, and lights again when it moves away.
 *
 * Usage from JS:
 *   const P = registerPlugin('Proximity')
 *   const { available } = await P.start()      // false on an iPad or a phone without the sensor
 *   P.addListener('change', ({ near }) => ...)
 *   P.buzz()                                     // a light tap for each rep
 *   await P.stop()
 */
@objc(ProximityPlugin)
public class ProximityPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ProximityPlugin"
    public let jsName = "Proximity"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buzz", returnType: CAPPluginReturnPromise),
    ]
    private var watching = false
    private let tap = UIImpactFeedbackGenerator(style: .medium)

    @objc func start(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let device = UIDevice.current
            device.isProximityMonitoringEnabled = true
            // A device without the sensor turns it straight back off.
            guard device.isProximityMonitoringEnabled else {
                call.resolve(["available": false])
                return
            }
            if !self.watching {
                self.watching = true
                NotificationCenter.default.addObserver(self, selector: #selector(self.changed),
                    name: UIDevice.proximityStateDidChangeNotification, object: device)
            }
            self.tap.prepare()
            call.resolve(["available": true, "near": device.proximityState])
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.off()
            call.resolve()
        }
    }

    @objc func buzz(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.tap.impactOccurred()
            self.tap.prepare()
            call.resolve()
        }
    }

    @objc private func changed() {
        notifyListeners("change", data: ["near": UIDevice.current.proximityState])
    }

    private func off() {
        if watching {
            NotificationCenter.default.removeObserver(self, name: UIDevice.proximityStateDidChangeNotification, object: UIDevice.current)
            watching = false
        }
        UIDevice.current.isProximityMonitoringEnabled = false
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
        DispatchQueue.main.async { UIDevice.current.isProximityMonitoringEnabled = false }
    }
}
