import SwiftUI
import WebKit
import AVFoundation
import StoreKit

/// Which ways the screen may turn. Sideways everywhere, except Shooting Star which may also be upright.
final class AppDelegate: NSObject, UIApplicationDelegate {
    static var orientationLock: UIInterfaceOrientationMask = .landscape

    func application(_ application: UIApplication, supportedInterfaceOrientationsFor window: UIWindow?) -> UIInterfaceOrientationMask {
        AppDelegate.orientationLock
    }

    static func set(_ mask: UIInterfaceOrientationMask) {
        orientationLock = mask
        for scene in UIApplication.shared.connectedScenes {
            guard let ws = scene as? UIWindowScene else { continue }
            ws.windows.first?.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations()
            ws.requestGeometryUpdate(.iOS(interfaceOrientations: mask)) { _ in }
        }
    }
}

@main
struct LittlePainterApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .statusBarHidden(true)
                .persistentSystemOverlays(.hidden)
        }
    }
}

/// Speaks the words the game sends through window.Android.speak(text).
final class Speaker: NSObject, WKScriptMessageHandler {
    private let synth = AVSpeechSynthesizer()
    weak var web: WKWebView?
    /// Volume of the spoken words, 0 to 1, set from the page's volume setting.
    private var voiceVolume: Float = 1

    override init() {
        super.init()
        // Tell the page when the app goes to the background / comes back, so games pause and save.
        NotificationCenter.default.addObserver(forName: UIApplication.willResignActiveNotification, object: nil, queue: .main) { [weak self] _ in
            self?.synth.stopSpeaking(at: .immediate)
            self?.web?.evaluateJavaScript("window.onAppPause&&window.onAppPause()", completionHandler: nil)
        }
        NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
            self?.web?.evaluateJavaScript("window.onAppResume&&window.onAppResume()", completionHandler: nil)
        }
    }

    /// Asks the App Store which version is out and tells the page; the page decides whether it is newer.
    private func checkForUpdate() {
        guard let id = Bundle.main.bundleIdentifier,
              let url = URL(string: "https://itunes.apple.com/lookup?bundleId=\(id)") else { return }
        let request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 10)
        URLSession.shared.dataTask(with: request) { [weak self] data, _, _ in
            guard let data = data,
                  let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                  let results = json["results"] as? [[String: Any]],
                  let version = results.first?["version"] as? String,
                  version.allSatisfy({ $0.isNumber || $0 == "." }) else { return }
            DispatchQueue.main.async {
                self?.web?.evaluateJavaScript("window.RC&&RC.updateAvailable&&RC.updateAvailable('\(version)')", completionHandler: nil)
            }
        }.resume()
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let text = message.body as? String, !text.isEmpty else { return }
        if message.name == "stopSpeech" { synth.stopSpeaking(at: .immediate); return }
        if message.name == "voiceVolume" {
            voiceVolume = max(0, min(1, Float(text) ?? 1))
            return
        }
        if message.name == "review" {
            if let scene = UIApplication.shared.connectedScenes.first(where: { $0.activationState == .foregroundActive }) as? UIWindowScene {
                Task { @MainActor in AppStore.requestReview(in: scene) }
            }
            return
        }
        if message.name == "store" {
            // the message is the numeric App Store id
            if let url = URL(string: "https://apps.apple.com/app/id\(text)?action=write-review") { UIApplication.shared.open(url) }
            return
        }
        if message.name == "update" { checkForUpdate(); return }
        if message.name == "updatePage" {
            if let url = URL(string: "https://apps.apple.com/app/id\(text)") { UIApplication.shared.open(url) }
            return
        }
        if message.name == "email" {
            // body: {"to": address, "s": subject, "b": text}
            guard let data = text.data(using: .utf8),
                  let obj = try? JSONSerialization.jsonObject(with: data) as? [String: String] else { return }
            var mail = URLComponents()
            mail.scheme = "mailto"
            mail.path = obj["to"] ?? ""
            mail.queryItems = [URLQueryItem(name: "subject", value: obj["s"]), URLQueryItem(name: "body", value: obj["b"])]
            if let url = mail.url { UIApplication.shared.open(url) }
            return
        }
        if message.name == "orient" {
            AppDelegate.set(text == "any" ? [.landscape, .portrait] : .landscape)
            return
        }
        if message.name == "speakLang" {
            // body: {"t": text, "l": "hi-IN", "f": English fallback}
            guard let data = text.data(using: .utf8),
                  let obj = try? JSONSerialization.jsonObject(with: data) as? [String: String],
                  let t = obj["t"] else { return }
            let voice = AVSpeechSynthesisVoice(language: obj["l"] ?? "en-US")
            let say = voice != nil ? t : (obj["f"] ?? t)
            synth.stopSpeaking(at: .immediate)
            let u = AVSpeechUtterance(string: say)
            u.voice = voice ?? AVSpeechSynthesisVoice(language: "en-US")
            u.rate = 0.42
            u.pitchMultiplier = 1.15
            u.volume = voiceVolume
            synth.speak(u)
            return
        }
        if message.name == "haptic" {
            switch text {
            case "bad": UINotificationFeedbackGenerator().notificationOccurred(.error)
            case "win": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "ok": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
            default: UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
            return
        }
        let kid = message.name == "speakKid"
        synth.stopSpeaking(at: .immediate)
        let utterance = AVSpeechUtterance(string: text)
        utterance.voice = AVSpeechSynthesisVoice(language: "en-US")
        utterance.rate = kid ? 0.5 : 0.42
        utterance.pitchMultiplier = kid ? 1.9 : 1.15
        utterance.volume = voiceVolume
        synth.speak(utterance)
    }
}

struct GameView: UIViewRepresentable {
    func makeCoordinator() -> Speaker { Speaker() }

    func makeUIView(context: Context) -> WKWebView {
        try? AVAudioSession.sharedInstance().setCategory(.playback, options: [.mixWithOthers])
        try? AVAudioSession.sharedInstance().setActive(true)

        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []

        // Same bridge name the Android app uses, so index.html is shared unchanged.
        let bridge = "window.Android={speak:function(t){try{window.webkit.messageHandlers.speak.postMessage(String(t))}catch(e){}},vibrate:function(k){try{window.webkit.messageHandlers.haptic.postMessage(String(k))}catch(e){}},speakKid:function(t){try{window.webkit.messageHandlers.speakKid.postMessage(String(t))}catch(e){}},speakLang:function(t,l,f){try{window.webkit.messageHandlers.speakLang.postMessage(JSON.stringify({t:String(t),l:String(l||'en-US'),f:String(f||'')}))}catch(e){}return true},stopSpeech:function(){try{window.webkit.messageHandlers.stopSpeech.postMessage('stop')}catch(e){}},setOrientation:function(m){try{window.webkit.messageHandlers.orient.postMessage(String(m))}catch(e){}},setVoiceVolume:function(v){try{window.webkit.messageHandlers.voiceVolume.postMessage(String(v))}catch(e){}},requestReview:function(){try{window.webkit.messageHandlers.review.postMessage('ask')}catch(e){}},openStorePage:function(){try{window.webkit.messageHandlers.store.postMessage(String(window.RC&&RC.config.iosAppId||''))}catch(e){}},checkForUpdate:function(){try{window.webkit.messageHandlers.update.postMessage('check')}catch(e){}},openUpdatePage:function(){try{window.webkit.messageHandlers.updatePage.postMessage(String(window.RC&&RC.config.iosAppId||''))}catch(e){}},composeEmail:function(to,s,b){try{window.webkit.messageHandlers.email.postMessage(JSON.stringify({to:String(to),s:String(s),b:String(b)}))}catch(e){}return true}};"
        config.userContentController.addUserScript(
            WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let noSelect = "var s=document.createElement('style');s.textContent='*{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}';document.head.appendChild(s);"
        config.userContentController.addUserScript(
            WKUserScript(source: noSelect, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        config.userContentController.add(context.coordinator, name: "speak")
        config.userContentController.add(context.coordinator, name: "haptic")
        config.userContentController.add(context.coordinator, name: "speakKid")
        config.userContentController.add(context.coordinator, name: "speakLang")
        config.userContentController.add(context.coordinator, name: "stopSpeech")
        config.userContentController.add(context.coordinator, name: "orient")
        config.userContentController.add(context.coordinator, name: "voiceVolume")
        for name in ["review", "store", "email", "update", "updatePage"] { config.userContentController.add(context.coordinator, name: name) }

        let web = WKWebView(frame: .zero, configuration: config)
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.pinchGestureRecognizer?.isEnabled = false
        web.allowsLinkPreview = false
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 1.0, green: 0.62, blue: 0.26, alpha: 1)

        context.coordinator.web = web
        if let url = Bundle.main.url(forResource: "index", withExtension: "html") {
            web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        }
        return web
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
