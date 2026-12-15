import Foundation
import Capacitor
import UIKit
import Vision

/**
 * The camera form coach's eyes: Apple's own body tracking (Vision, VNDetectHumanBodyPoseRequest),
 * run on the phone. The app's camera picture stays in the web view; a small copy of one frame at a
 * time (a JPEG a few hundred pixels across) comes here, the joints found in it go back, and the
 * frame is dropped. Nothing is saved or sent anywhere. frontend/src/lib/police/body-pose.js calls
 * it; frontend/src/lib/police/form-coach.js turns the joints into reps, phases and a score.
 *
 * Usage from JS:
 *   const P = registerPlugin('BodyPose')
 *   const { available } = await P.available()
 *   const { joints } = await P.detect({ image: '<base64 JPEG>' })
 *   // joints: { leftShoulder: { x, y, c }, ... } with x and y from 0 to 1 across and down the picture
 */
@objc(BodyPosePlugin)
public class BodyPosePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BodyPosePlugin"
    public let jsName = "BodyPose"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "detect", returnType: CAPPluginReturnPromise),
    ]
    private let queue = DispatchQueue(label: "au.com.badgefit.bodypose", qos: .userInitiated)

    private static let names: [(VNHumanBodyPoseObservation.JointName, String)] = [
        (.nose, "nose"), (.leftEye, "leftEye"), (.rightEye, "rightEye"), (.leftEar, "leftEar"), (.rightEar, "rightEar"),
        (.neck, "neck"), (.leftShoulder, "leftShoulder"), (.rightShoulder, "rightShoulder"),
        (.leftElbow, "leftElbow"), (.rightElbow, "rightElbow"), (.leftWrist, "leftWrist"), (.rightWrist, "rightWrist"),
        (.root, "root"), (.leftHip, "leftHip"), (.rightHip, "rightHip"),
        (.leftKnee, "leftKnee"), (.rightKnee, "rightKnee"), (.leftAnkle, "leftAnkle"), (.rightAnkle, "rightAnkle"),
    ]

    @objc func available(_ call: CAPPluginCall) {
        call.resolve(["available": true])
    }

    @objc func detect(_ call: CAPPluginCall) {
        guard let b64 = call.getString("image"),
              let data = Data(base64Encoded: b64.replacingOccurrences(of: "data:image/jpeg;base64,", with: "")),
              let image = UIImage(data: data), let cg = image.cgImage else {
            call.reject("no picture", "bad-image")
            return
        }
        queue.async {
            let request = VNDetectHumanBodyPoseRequest()
            let handler = VNImageRequestHandler(cgImage: cg, orientation: .up, options: [:])
            do {
                try handler.perform([request])
                guard let body = (request.results as? [VNHumanBodyPoseObservation])?.first,
                      let points = try? body.recognizedPoints(.all) else {
                    call.resolve(["joints": [String: Any](), "found": false])
                    return
                }
                var out: [String: Any] = [:]
                for (joint, name) in BodyPosePlugin.names {
                    guard let p = points[joint], p.confidence > 0.1 else { continue }
                    // Vision measures up from the bottom; the app measures down from the top.
                    out[name] = ["x": Double(p.location.x), "y": Double(1 - p.location.y), "c": Double(p.confidence)]
                }
                call.resolve(["joints": out, "found": !out.isEmpty])
            } catch {
                call.reject("body tracking failed", "failed")
            }
        }
    }
}
