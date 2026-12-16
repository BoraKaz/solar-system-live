package com.boriskats.solarsystem;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ScrollView;
import android.widget.TextView;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String TAG = "SolarSystemLive";
    private static final String APP_HOST = "appassets.solarsystem.local";
    private static final String START_URL = "https://" + APP_HOST + "/www/index.html";
    private static final String FALLBACK_URL = "file:///android_asset/www/index.html";
    private static final int REQ_LOCATION = 41;
    private static final int BAR_COLOR = 0xFF06091A;
    private static final String CRASH_FILE = "last_crash.txt";

    private WebView webView;
    private View container;
    private GeolocationPermissions.Callback pendingGeoCallback;
    private String pendingGeoOrigin;
    private boolean usedFallback;
    private String previousCrash;

    // ---------------------------------------------------------------- crash log
    private void installCrashHandler() {
        try {
            final Thread.UncaughtExceptionHandler previous = Thread.getDefaultUncaughtExceptionHandler();
            Thread.setDefaultUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() {
                @Override
                public void uncaughtException(Thread t, Throwable e) {
                    try { writeCrash("Uncaught exception on thread " + t.getName(), e); } catch (Throwable ignored) { }
                    if (previous != null) previous.uncaughtException(t, e);
                    else { android.os.Process.killProcess(android.os.Process.myPid()); System.exit(10); }
                }
            });
        } catch (Throwable ignored) { }
    }

    private void writeCrash(String where, Throwable e) {
        try {
            StringWriter sw = new StringWriter();
            sw.write("Solar System Live crash report\n");
            sw.write("When: " + new java.util.Date().toString() + "\n");
            sw.write("Where: " + where + "\n");
            sw.write("Device: " + Build.MANUFACTURER + " " + Build.MODEL + ", Android " + Build.VERSION.RELEASE + " (API " + Build.VERSION.SDK_INT + ")\n\n");
            PrintWriter pw = new PrintWriter(sw);
            e.printStackTrace(pw);
            pw.flush();
            FileOutputStream out = new FileOutputStream(new File(getFilesDir(), CRASH_FILE));
            out.write(sw.toString().getBytes("UTF-8"));
            out.close();
        } catch (Throwable ignored) { }
    }

    private String readAndClearCrash() {
        File f = new File(getFilesDir(), CRASH_FILE);
        if (!f.exists()) return null;
        try {
            FileInputStream in = new FileInputStream(f);
            byte[] buf = new byte[(int) Math.min(f.length(), 64 * 1024)];
            int n = 0, r;
            while (n < buf.length && (r = in.read(buf, n, buf.length - n)) > 0) n += r;
            in.close();
            return new String(buf, 0, n, "UTF-8");
        } catch (Throwable t) {
            return "Could not read crash log: " + t;
        } finally {
            //noinspection ResultOfMethodCallIgnored
            f.delete();
        }
    }

    private void showCrashDialog(String text) {
        try {
            TextView tv = new TextView(this);
            tv.setText(text);
            tv.setTextIsSelectable(true);
            tv.setTextSize(12);
            int pad = (int) (16 * getResources().getDisplayMetrics().density);
            tv.setPadding(pad, pad, pad, pad);
            ScrollView sv = new ScrollView(this);
            sv.addView(tv);
            new AlertDialog.Builder(this)
                .setTitle("Solar System Live closed unexpectedly last time")
                .setView(sv)
                .setPositiveButton("Close", new DialogInterface.OnClickListener() {
                    @Override public void onClick(DialogInterface d, int which) { d.dismiss(); }
                })
                .show();
        } catch (Throwable t) {
            Log.w(TAG, "crash dialog failed", t);
        }
    }

    // ---------------------------------------------------------------- lifecycle
    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        installCrashHandler();
        try { previousCrash = readAndClearCrash(); } catch (Throwable ignored) { }

        try {
            requestWindowFeature(Window.FEATURE_NO_TITLE);
        } catch (Throwable ignored) { }

        // Window flags that do not need the decor view yet.
        try {
            Window w = getWindow();
            w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            w.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
            w.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            w.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
        } catch (Throwable t) {
            Log.w(TAG, "window flags failed", t);
        }

        try {
            buildWebView(savedInstanceState);
        } catch (Throwable t) {
            Log.e(TAG, "WebView setup failed", t);
            writeCrash("WebView setup in onCreate", t);
            showFallbackScreen(t);
        }

        // The decor view only exists after setContentView. Window.getInsetsController() calls
        // DecorView.getWindowInsetsController(), which throws NullPointerException before that
        // (this crashed 1.1 on launch). Apply bar styling now, and never let it kill the activity.
        applySystemBars();

        if (previousCrash != null) {
            final String text = previousCrash;
            try {
                getWindow().getDecorView().post(new Runnable() {
                    @Override public void run() { showCrashDialog(text); }
                });
            } catch (Throwable t) {
                showCrashDialog(text);
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void buildWebView(Bundle savedInstanceState) {
        webView = new WebView(this);
        webView.setBackgroundColor(BAR_COLOR);
        try { webView.setLayerType(View.LAYER_TYPE_HARDWARE, null); } catch (Throwable ignored) { }
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        try { s.setDatabaseEnabled(true); } catch (Throwable ignored) { }
        try { s.setGeolocationEnabled(true); } catch (Throwable ignored) { }
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        try { s.setMediaPlaybackRequiresUserGesture(false); } catch (Throwable ignored) { }
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setLongClickable(false);
        webView.setOnLongClickListener(new View.OnLongClickListener() {
            @Override public boolean onLongClick(View v) { return true; }
        });
        // Serve the bundled web app from a private https origin, so it is a secure context
        // (needed for geolocation and motion/orientation sensors) and works fully offline.
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                // Runs on a WebView background thread: any exception here would kill the app.
                try {
                    Uri u = request.getUrl();
                    if (u == null || !APP_HOST.equals(u.getHost())) return null;
                    String path = u.getPath() == null ? "" : u.getPath();
                    if (path.length() == 0 || path.equals("/")) path = "/www/index.html";
                    if (path.contains("..")) return notFound();
                    if (path.startsWith("/")) path = path.substring(1);
                    try {
                        InputStream in = getAssets().open(path);
                        String mime = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "application/javascript"
                            : path.endsWith(".css") ? "text/css" : path.endsWith(".png") ? "image/png"
                            : (path.endsWith(".jpg") || path.endsWith(".jpeg")) ? "image/jpeg" : path.endsWith(".svg") ? "image/svg+xml"
                            : path.endsWith(".json") ? "application/json" : "application/octet-stream";
                        return new WebResourceResponse(mime, mime.startsWith("image/") ? null : "utf-8", in);
                    } catch (IOException e) {
                        return notFound();
                    }
                } catch (Throwable t) {
                    Log.w(TAG, "intercept failed", t);
                    return null;
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                try {
                    String url = request.getUrl().toString();
                    if (usedFallback && url.startsWith("file:///android_asset/")) return false;
                    return !APP_HOST.equals(request.getUrl().getHost());
                } catch (Throwable t) {
                    return false;
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, android.webkit.WebResourceError error) {
                // If the https origin cannot be served, fall back to the plain asset URL (as in 1.0).
                try {
                    if (request.isForMainFrame() && !usedFallback) {
                        usedFallback = true;
                        view.getSettings().setAllowFileAccess(true);
                        view.loadUrl(FALLBACK_URL);
                    }
                } catch (Throwable ignored) { }
            }

        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                try {
                    if (origin == null || !origin.startsWith("https://" + APP_HOST)) { callback.invoke(origin, false, false); return; }
                    if (Build.VERSION.SDK_INT < 23 || hasLocationPermission()) {
                        callback.invoke(origin, true, false);
                        return;
                    }
                    pendingGeoCallback = callback;
                    pendingGeoOrigin = origin;
                    requestPermissions(new String[] { android.Manifest.permission.ACCESS_COARSE_LOCATION }, REQ_LOCATION);
                } catch (Throwable t) {
                    Log.w(TAG, "geolocation prompt failed", t);
                    try { callback.invoke(origin, false, false); } catch (Throwable ignored) { }
                }
            }
        });

        android.widget.FrameLayout frame = new android.widget.FrameLayout(this);
        frame.setBackgroundColor(BAR_COLOR);
        frame.addView(webView, new android.widget.FrameLayout.LayoutParams(android.widget.FrameLayout.LayoutParams.MATCH_PARENT, android.widget.FrameLayout.LayoutParams.MATCH_PARENT));
        container = frame;
        setContentView(frame);

        if (savedInstanceState == null) {
            webView.loadUrl(START_URL);
        } else {
            try { webView.restoreState(savedInstanceState); } catch (Throwable ignored) { webView.loadUrl(START_URL); }
            if (webView.getUrl() == null) webView.loadUrl(START_URL);
        }
    }

    private void showFallbackScreen(Throwable t) {
        try {
            TextView tv = new TextView(this);
            tv.setTextColor(Color.WHITE);
            tv.setBackgroundColor(BAR_COLOR);
            tv.setPadding(32, 96, 32, 32);
            tv.setTextIsSelectable(true);
            tv.setText("Solar System Live could not start the web view.\n\n" + Log.getStackTraceString(t));
            container = tv;
            setContentView(tv);
        } catch (Throwable ignored) { }
    }

    /** Status bar and navigation bar stay visible; app content stays clear of them. */
    private void applySystemBars() {
        try {
            Window w = getWindow();
            try { w.setStatusBarColor(BAR_COLOR); } catch (Throwable ignored) { }
            try { w.setNavigationBarColor(BAR_COLOR); } catch (Throwable ignored) { }
            if (Build.VERSION.SDK_INT >= 28) {
                try {
                    WindowManager.LayoutParams lp = w.getAttributes();
                    lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT;
                    w.setAttributes(lp);
                } catch (Throwable ignored) { }
            }
            if (Build.VERSION.SDK_INT >= 29) {
                try { w.setStatusBarContrastEnforced(false); } catch (Throwable ignored) { }
                try { w.setNavigationBarContrastEnforced(false); } catch (Throwable ignored) { }
            }
            View decor = w.getDecorView();
            if (Build.VERSION.SDK_INT >= 30) {
                try {
                    WindowInsetsController c = decor != null ? decor.getWindowInsetsController() : null;
                    if (c != null) {
                        c.show(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                        c.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
                    }
                } catch (Throwable t) {
                    Log.w(TAG, "insets controller failed", t);
                }
            }
            if (decor != null) {
                try {
                    int flags = decor.getSystemUiVisibility();
                    flags &= ~(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
                    if (Build.VERSION.SDK_INT >= 23) flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                    if (Build.VERSION.SDK_INT >= 26) flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    decor.setSystemUiVisibility(flags | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
                } catch (Throwable ignored) { }
            }
            applyInsetsPadding();
        } catch (Throwable t) {
            Log.w(TAG, "applySystemBars failed", t);
        }
    }

    private void applyInsetsPadding() {
        final View root = container;
        if (root == null) return;
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                // Edge-to-edge is enforced for targetSdk 35+ on Android 15/16: pad the content by the
                // system bars, cutout and keyboard so nothing sits under the status bar.
                try { getWindow().setDecorFitsSystemWindows(false); } catch (Throwable ignored) { }
                root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                    @Override
                    public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                        try {
                            android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                            v.setPadding(i.left, i.top, i.right, i.bottom);
                            return WindowInsets.CONSUMED;
                        } catch (Throwable t) {
                            return insets;
                        }
                    }
                });
                root.requestApplyInsets();
            } else {
                root.setFitsSystemWindows(true);
            }
        } catch (Throwable t) {
            Log.w(TAG, "insets failed", t);
            try { root.setFitsSystemWindows(true); } catch (Throwable ignored) { }
        }
    }

    private static WebResourceResponse notFound() {
        Map<String, String> headers = new HashMap<String, String>();
        headers.put("Cache-Control", "no-store");
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", headers, new ByteArrayInputStream(new byte[0]));
    }

    private boolean hasLocationPermission() {
        try {
            return checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        } catch (Throwable t) {
            return false;
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        try {
            if (requestCode == REQ_LOCATION && pendingGeoCallback != null) {
                boolean granted = false;
                if (grantResults != null) for (int g : grantResults) if (g == PackageManager.PERMISSION_GRANTED) granted = true;
                pendingGeoCallback.invoke(pendingGeoOrigin, granted, false);
                pendingGeoCallback = null;
                pendingGeoOrigin = null;
            }
        } catch (Throwable t) {
            Log.w(TAG, "permission result failed", t);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applySystemBars();
    }

    @Override
    protected void onResume() {
        super.onResume();
        try { if (webView != null) webView.onResume(); } catch (Throwable ignored) { }
    }

    @Override
    protected void onPause() {
        try { if (webView != null) webView.onPause(); } catch (Throwable ignored) { }
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        try { if (webView != null) webView.saveState(outState); } catch (Throwable ignored) { }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        try {
            if (webView != null && webView.canGoBack()) { webView.goBack(); return; }
        } catch (Throwable ignored) { }
        super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        try { if (webView != null) webView.destroy(); } catch (Throwable ignored) { }
        super.onDestroy();
    }
}
