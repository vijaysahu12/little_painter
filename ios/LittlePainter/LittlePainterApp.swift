import SwiftUI
import WebKit
import AVFoundation

@main
struct LittlePainterApp: App {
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

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let text = message.body as? String, !text.isEmpty else { return }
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
        let bridge = "window.Android={speak:function(t){try{window.webkit.messageHandlers.speak.postMessage(String(t))}catch(e){}},vibrate:function(k){try{window.webkit.messageHandlers.haptic.postMessage(String(k))}catch(e){}},speakKid:function(t){try{window.webkit.messageHandlers.speakKid.postMessage(String(t))}catch(e){}}};"
        config.userContentController.addUserScript(
            WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let noSelect = "var s=document.createElement('style');s.textContent='*{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}';document.head.appendChild(s);"
        config.userContentController.addUserScript(
            WKUserScript(source: noSelect, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        config.userContentController.add(context.coordinator, name: "speak")
        config.userContentController.add(context.coordinator, name: "haptic")
        config.userContentController.add(context.coordinator, name: "speakKid")

        let web = WKWebView(frame: .zero, configuration: config)
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.pinchGestureRecognizer?.isEnabled = false
        web.allowsLinkPreview = false
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 1.0, green: 0.62, blue: 0.26, alpha: 1)

        if let url = Bundle.main.url(forResource: "index", withExtension: "html") {
            web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        }
        return web
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
