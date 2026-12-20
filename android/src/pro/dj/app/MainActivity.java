package pro.dj.app;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Collections;

/** Окно на весь экран, внутри которого работает та же программа, что и на Windows (папка assets/app). */
public class MainActivity extends Activity {
    private static final String TAG = "DJPro";
    private static final String HOST = "appassets.androidplatform.net"; // зарезервированный адрес, в сеть не ходит
    private static final int PICK = 1, ASK_NOTIFY = 2, ASK_MIC = 3;

    private FrameLayout root;
    private WebView web;
    private ValueCallback<Uri[]> picking;
    private PermissionRequest micRequest;
    private boolean serviceOn;

    /** Не сообщает странице, что окно скрыто: иначе в фоне тормозят таймеры и сбивается ритм мелодий. */
    private static class StageView extends WebView {
        StageView(Context c) { super(c); }

        @Override
        protected void onWindowVisibilityChanged(int visibility) { super.onWindowVisibilityChanged(View.VISIBLE); }
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(10, 11, 12));
        root.setOnApplyWindowInsetsListener((v, in) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets c = in.getInsets(WindowInsets.Type.displayCutout());
                v.setPadding(c.left, c.top, c.right, c.bottom);
            } else if (in.getDisplayCutout() != null) {
                v.setPadding(in.getDisplayCutout().getSafeInsetLeft(), in.getDisplayCutout().getSafeInsetTop(),
                        in.getDisplayCutout().getSafeInsetRight(), in.getDisplayCutout().getSafeInsetBottom());
            }
            return in;
        });
        setContentView(root);
        addWeb();
    }

    private void addWeb() {
        web = new StageView(this);
        web.setBackgroundColor(Color.rgb(10, 11, 12));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true); // чтение выбранных музыкальных файлов
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        // Страница грузится, когда известен настоящий размер окна в горизонтальном положении
        web.addOnLayoutChangeListener(new View.OnLayoutChangeListener() {
            @Override
            public void onLayoutChange(View v, int l, int t, int r, int b, int ol, int ot, int or, int ob) {
                int width = r - l, height = b - t;
                if (width <= 0 || height <= 0 || (width < height && !isInMultiWindowMode())) return;
                v.removeOnLayoutChangeListener(this);
                v.post(() -> load(width, height));
            }
        });
    }

    /** Телефон: раскладка высотой 400 точек. Планшет: обычная, но не мельче, чем нужно программе. */
    private void load(int width, int height) {
        float d = getResources().getDisplayMetrics().density, w = width / d, h = height / d;
        boolean phone = h < 600;
        float k = phone ? Math.max(400f / h, 700f / w) : Math.max(1f, Math.max(1120f / w, 690f / h));
        web.loadUrl("https://" + HOST + "/index.html?vw=" + Math.round(w * k) + (phone ? "&phone=1" : ""));
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) hideBars();
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        // Страница сама закрывает окошко или возвращается на пульт; с пульта приложение сворачивается, музыка играет дальше
        web.evaluateJavascript("window.androidBack ? androidBack() : false", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    @Override
    protected void onStop() {
        super.onStop();
        // Свёрнутому приложению Android отдаёт с микрофона тишину, поэтому запись голоса заканчиваем и сохраняем
        if (web != null) web.evaluateJavascript("window.flushStudio && void flushStudio(); window.stopMic && void stopMic()", null);
    }

    @Override
    protected void onDestroy() {
        stopService(new Intent(this, PlaybackService.class));
        if (web != null) { root.removeView(web); web.destroy(); web = null; }
        super.onDestroy();
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != PICK || picking == null) return;
        Uri[] out = null;
        if (result == RESULT_OK && data != null) {
            ClipData clip = data.getClipData();
            if (clip != null) {
                out = new Uri[clip.getItemCount()];
                for (int i = 0; i < out.length; i++) out[i] = clip.getItemAt(i).getUri();
            } else if (data.getData() != null) out = new Uri[] { data.getData() };
        }
        picking.onReceiveValue(out);
        picking = null;
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        if (code == ASK_MIC) answerMic();
    }

    private boolean micAllowed() { return checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED; }

    private void answerMic() {
        PermissionRequest r = micRequest;
        micRequest = null;
        if (r == null) return;
        if (micAllowed()) r.grant(new String[] { PermissionRequest.RESOURCE_AUDIO_CAPTURE }); else r.deny();
    }

    private class Chrome extends WebChromeClient {
        /** Страница просит микрофон. Камеру и прочее не даём никому, микрофон только своей странице. */
        @Override
        public void onPermissionRequest(PermissionRequest r) {
            String[] want = r.getResources();
            if (!HOST.equals(r.getOrigin().getHost()) || want.length != 1 || !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(want[0])) { r.deny(); return; }
            if (micRequest != null) micRequest.deny();
            micRequest = r;
            if (micAllowed()) answerMic(); else requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, ASK_MIC);
        }

        @Override
        public void onPermissionRequestCanceled(PermissionRequest r) { if (r == micRequest) micRequest = null; }

        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (picking != null) picking.onReceiveValue(null);
            picking = cb;
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*")
                    .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            try {
                startActivityForResult(i, PICK);
            } catch (RuntimeException e) {
                Log.e(TAG, "picker", e);
                picking = null;
                return false;
            }
            return true;
        }

        @Override
        public boolean onConsoleMessage(ConsoleMessage m) {
            Log.println(m.messageLevel() == ConsoleMessage.MessageLevel.ERROR ? Log.ERROR : Log.INFO, TAG, m.message() + " @" + m.sourceId() + ":" + m.lineNumber());
            return true;
        }
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest rq) {
            Uri u = rq.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String path = u.getPath();
            try {
                InputStream in = getAssets().open("app" + path);
                return new WebResourceResponse(type(path), path.endsWith(".flac") ? null : "utf-8", in);
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest rq, WebResourceError e) {
            Log.e(TAG, rq.getUrl() + ": " + e.getDescription());
            if (rq.isForMainFrame()) fail(v, rq.getUrl().getPath() + ": " + e.getDescription());
        }

        @Override
        public void onReceivedHttpError(WebView v, WebResourceRequest rq, WebResourceResponse r) {
            Log.e(TAG, rq.getUrl() + ": " + r.getStatusCode());
            if (rq.isForMainFrame()) fail(v, rq.getUrl().getPath() + ": " + r.getStatusCode());
        }

        /** Стандартная страница ошибки чёрная на чёрном, поэтому показываем свою. */
        private void fail(WebView v, String what) {
            v.post(() -> v.loadDataWithBaseURL(null, "<body style='background:#0A0B0C;color:#8DFFC4;font:20px sans-serif;padding:30px'><h2>DJPro</h2><p>"
                    + android.text.TextUtils.htmlEncode(what) + "</p></body>", "text/html", "utf-8", null));
        }

        private String type(String p) {
            if (p.endsWith(".html")) return "text/html";
            if (p.endsWith(".js")) return "text/javascript";
            if (p.endsWith(".css")) return "text/css";
            if (p.endsWith(".svg")) return "image/svg+xml";
            if (p.endsWith(".flac")) return "audio/flac";
            return "application/octet-stream";
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest rq) { return !HOST.equals(rq.getUrl().getHost()); }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            // Обычно это нехватка памяти: поднимаем страницу заново, сохранённое остаётся на месте
            Log.e(TAG, "renderer gone, crash=" + d.didCrash());
            if (v == web) { root.removeView(web); web.destroy(); setActive(false); addWeb(); }
            return true;
        }
    }

    private void setActive(boolean on) {
        if (on == serviceOn) return;
        Intent i = new Intent(this, PlaybackService.class);
        try {
            if (on) startForegroundService(i); else stopService(i);
            serviceOn = on;
        } catch (RuntimeException e) { // система запретила запуск из фона: музыка играет и без службы
            Log.w(TAG, "service", e);
        }
        if (on && Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                && !getPreferences(MODE_PRIVATE).getBoolean("asked", false)) {
            getPreferences(MODE_PRIVATE).edit().putBoolean("asked", true).apply();
            requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, ASK_NOTIFY);
        }
    }

    /** Вызывается со страницы. Файл приходит частями, чтобы длинная запись не занимала всю память. */
    public class Bridge {
        private Uri uri;
        private OutputStream out;

        @JavascriptInterface
        public void active(boolean on) { runOnUiThread(() -> setActive(on)); }

        @JavascriptInterface
        public synchronized String saveBegin(String name) {
            abort();
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(MediaStore.MediaColumns.MIME_TYPE, "audio/x-wav");
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Music/DJPro");
            v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            try {
                uri = getContentResolver().insert(MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), v);
                if (uri == null) return "MediaStore";
                out = getContentResolver().openOutputStream(uri);
                return out == null ? "MediaStore" : "";
            } catch (Exception e) { abort(); return String.valueOf(e.getMessage()); }
        }

        @JavascriptInterface
        public synchronized String saveChunk(String base64) {
            try { out.write(Base64.decode(base64, Base64.DEFAULT)); return ""; }
            catch (Exception e) { abort(); return String.valueOf(e.getMessage()); }
        }

        @JavascriptInterface
        public synchronized String saveEnd() {
            try {
                out.close(); out = null;
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                getContentResolver().update(uri, v, null, null);
                uri = null;
                return "";
            } catch (Exception e) { abort(); return String.valueOf(e.getMessage()); }
        }

        private void abort() {
            try { if (out != null) out.close(); } catch (IOException e) { Log.w(TAG, e); }
            if (uri != null) getContentResolver().delete(uri, null, null);
            out = null; uri = null;
        }
    }
}
