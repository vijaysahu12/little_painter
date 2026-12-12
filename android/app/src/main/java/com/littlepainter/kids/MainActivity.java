package com.littlepainter.kids;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.util.Locale;

/** Full-screen WebView that shows the colouring game stored in assets/index.html. */
public class MainActivity extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private boolean ttsReady = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        web.setBackgroundColor(0xFFFFE9A8);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "Android");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");

        tts = new TextToSpeech(getApplicationContext(), new TextToSpeech.OnInitListener() {
            @Override
            public void onInit(int status) {
                if (status == TextToSpeech.SUCCESS && tts != null) {
                    try {
                        tts.setLanguage(Locale.US);
                        tts.setSpeechRate(0.9f);
                        tts.setPitch(1.15f);
                        ttsReady = true;
                    } catch (Exception ignored) { }
                }
            }
        });
        hideBars();

        // Android 13+: system back gesture is delivered through this callback
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                    new android.window.OnBackInvokedCallback() {
                        @Override
                        public void onBackInvoked() { handleBack(); }
                    });
        }
    }

    /** Called from the page: Android.speak("Apple") */
    private class Bridge {
        /** Same as speak, but in a high, happy "kid" voice for cheers. */
        @JavascriptInterface
        public void speakKid(String text) {
            if (ttsReady && tts != null && text != null) {
                try {
                    tts.setPitch(1.75f);
                    tts.setSpeechRate(1.05f);
                    if (Build.VERSION.SDK_INT >= 21) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "lpk");
                    else tts.speak(text, TextToSpeech.QUEUE_FLUSH, null);
                } catch (Exception ignored) { }
            }
        }

        @JavascriptInterface
        public void speak(String text) {
            if (ttsReady && tts != null && text != null) {
                try { tts.setPitch(1.15f); tts.setSpeechRate(0.9f); } catch (Exception ignored) { }
                try {
                    if (Build.VERSION.SDK_INT >= 21) {
                        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "lp");
                    } else {
                        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null);
                    }
                } catch (Exception ignored) { }
            }
        }

        /** Short buzz for the games: "tap", "ok", "bad" or "win". */
        @JavascriptInterface
        public void vibrate(String kind) {
            try {
                Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator()) return;
                long[] p;
                if ("bad".equals(kind)) p = new long[]{0, 60, 70, 60};
                else if ("win".equals(kind)) p = new long[]{0, 40, 60, 40, 60, 120};
                else if ("ok".equals(kind)) p = new long[]{0, 35};
                else p = new long[]{0, 15};
                if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(p, -1));
                else v.vibrate(p, -1);
            } catch (Exception ignored) { }
        }
    }

    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    /** Back button: picture screen goes to the menu, menu closes the app. */
    @Override
    public void onBackPressed() { handleBack(); }

    private void handleBack() {
        web.evaluateJavascript("(window.onBack&&window.onBack())?'1':'0'", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if (v == null || !v.contains("1")) finish();
            }
        });
    }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); tts = null; }
        if (web != null) { web.destroy(); }
        super.onDestroy();
    }
}
