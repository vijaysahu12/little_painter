package com.littlepainter.kids;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.net.Uri;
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

import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.UpdateAvailability;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;

import java.util.Locale;

/** Full-screen WebView that shows the colouring game stored in assets/index.html. */
public class MainActivity extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    /** Volume of the spoken words, 0 to 1, set from the page's volume setting. */
    private volatile float voiceVolume = 1f;

    private static final int UPDATE_REQUEST = 41;
    private AppUpdateManager updates;
    /** The update page is offered once each time the app is opened, not after every return. */
    private boolean updateOffered = false;

    private Bundle voiceParams() {
        Bundle b = new Bundle();
        b.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, voiceVolume);
        return b;
    }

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
                        curLang = Locale.US;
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
                    useLang(Locale.US);
                    tts.setPitch(1.75f);
                    tts.setSpeechRate(1.05f);
                    if (Build.VERSION.SDK_INT >= 21) tts.speak(text, TextToSpeech.QUEUE_FLUSH, voiceParams(), "lpk");
                    else tts.speak(text, TextToSpeech.QUEUE_FLUSH, null);
                } catch (Exception ignored) { }
            }
        }

        @JavascriptInterface
        public void speak(String text) {
            if (ttsReady && tts != null && text != null) {
                try { useLang(Locale.US); tts.setPitch(1.15f); tts.setSpeechRate(0.9f); } catch (Exception ignored) { }
                try {
                    if (Build.VERSION.SDK_INT >= 21) {
                        tts.speak(text, TextToSpeech.QUEUE_FLUSH, voiceParams(), "lp");
                    } else {
                        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null);
                    }
                } catch (Exception ignored) { }
            }
        }

        /** Shooting Star voice in a chosen language, e.g. speakLang("नमस्ते", "hi-IN", "Hello").
         *  Uses the phone's own text-to-speech. If that language is not installed it says the
         *  fallback in English instead and returns false. */
        @JavascriptInterface
        public boolean speakLang(String text, String lang, String fallback) {
            if (!ttsReady || tts == null || text == null) return false;
            try {
                Locale loc = Locale.forLanguageTag(lang == null ? "en-US" : lang);
                boolean ok = tts.isLanguageAvailable(loc) >= TextToSpeech.LANG_AVAILABLE;
                useLang(ok ? loc : Locale.US);
                tts.setPitch(1.15f);
                tts.setSpeechRate(0.9f);
                String say = ok ? text : (fallback != null && fallback.length() > 0 ? fallback : text);
                if (Build.VERSION.SDK_INT >= 21) tts.speak(say, TextToSpeech.QUEUE_FLUSH, voiceParams(), "lpl");
                else tts.speak(say, TextToSpeech.QUEUE_FLUSH, null);
                return ok;
            } catch (Exception e) {
                return false;
            }
        }

        /** "any": allow upright and sideways (Shooting Star); "landscape": the rest of the app.
         *  Upright follows the phone's own auto-rotate setting. */
        @JavascriptInterface
        public void setOrientation(final String mode) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    setRequestedOrientation("any".equals(mode)
                            ? ActivityInfo.SCREEN_ORIENTATION_FULL_USER
                            : ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
                }
            });
        }

        @JavascriptInterface
        public void setVoiceVolume(float volume) {
            voiceVolume = Math.max(0f, Math.min(1f, volume));
        }

        /** The Exit button on the start screen, after the player confirms. */
        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() { finishAndRemoveTask(); }
            });
        }

        /** Google Play's own rating sheet. Play decides whether it really appears. */
        @JavascriptInterface
        public void requestReview() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        final ReviewManager manager = ReviewManagerFactory.create(MainActivity.this);
                        manager.requestReviewFlow().addOnCompleteListener(task -> {
                            if (task.isSuccessful()) manager.launchReviewFlow(MainActivity.this, task.getResult());
                        });
                    } catch (Exception ignored) { }
                }
            });
        }

        /** The "Rate the app" button (behind the parent gate). */
        @JavascriptInterface
        public void openStorePage() {
            String id = getPackageName();
            if (!open(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + id)))) {
                open(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + id)));
            }
        }

        /** Opens the parent's email app with the feedback filled in. False if there is none. */
        @JavascriptInterface
        public boolean composeEmail(String to, String subject, String body) {
            Intent mail = new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:" + Uri.encode(to, "@")));
            mail.putExtra(Intent.EXTRA_SUBJECT, subject);
            mail.putExtra(Intent.EXTRA_TEXT, body);
            return open(mail);
        }

        /** Stops any speech right away (used when a game pauses). */
        @JavascriptInterface
        public void stopSpeech() {
            try { if (tts != null) tts.stop(); } catch (Exception ignored) { }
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

    private boolean open(Intent intent) {
        try { startActivity(intent); return true; } catch (Exception e) { return false; }
    }

    private Locale curLang = null;

    private void useLang(Locale loc) {
        if (tts == null || loc.equals(curLang)) return;
        try { tts.setLanguage(loc); curLang = loc; } catch (Exception ignored) { }
    }

    /** App going to the background: tell the page (it pauses the game and saves), stop speech. */
    @Override
    protected void onPause() {
        if (web != null) {
            web.evaluateJavascript("window.onAppPause&&window.onAppPause()", null);
            web.onPause();
        }
        if (tts != null) { try { tts.stop(); } catch (Exception ignored) { } }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            web.evaluateJavascript("window.onAppResume&&window.onAppResume()", null);
        }
        checkForUpdate();
    }

    /** A newer version on Google Play: show Play's own full-screen update page.
     *  An update that was interrupted is always picked up again. */
    private void checkForUpdate() {
        try {
            if (updates == null) updates = AppUpdateManagerFactory.create(this);
            updates.getAppUpdateInfo().addOnSuccessListener(info -> {
                boolean resume = info.updateAvailability()
                        == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS;
                boolean fresh = !updateOffered
                        && info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE
                        && info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE);
                if (!resume && !fresh) return;
                updateOffered = true;
                try {
                    updates.startUpdateFlowForResult(info, MainActivity.this,
                            AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build(), UPDATE_REQUEST);
                } catch (Exception ignored) { }
            });
        } catch (Exception ignored) { }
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

    /** Back button: the page handles it (it asks before exiting from the start screen). */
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
