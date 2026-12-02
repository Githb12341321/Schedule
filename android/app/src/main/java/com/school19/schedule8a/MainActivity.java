package com.school19.schedule8a;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final String VIRTUAL_HOST = "app.local";
    private WebView webView;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");
        webView.setWebViewClient(new LocalAssetWebViewClient());
        webView.loadUrl("https://" + VIRTUAL_HOST + "/index.html");

        applySystemBarsTheme(NikaSync.prefs(this).getString(NikaSync.KEY_THEME, "auto"));
        runSyncInBackground(false);
    }

    @Override
    protected void onResume() {
        super.onResume();
        ScheduleWidgetProvider.refreshAllWidgets(this);
        runSyncInBackground(false);
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        applySystemBarsTheme(NikaSync.prefs(this).getString(NikaSync.KEY_THEME, "auto"));
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    private void runSyncInBackground(boolean force) {
        new Thread(() -> {
            if (!NikaSync.isOnline(MainActivity.this)) {
                runOnUiThread(() -> {
                    if (webView != null) {
                        webView.evaluateJavascript(
                                "if (window.onNativeSyncStatus) window.onNativeSyncStatus(false, 'Офлайн (нет сети)');",
                                null
                        );
                    }
                });
                return;
            }
            try {
                NikaSync.SyncResult result = NikaSync.syncFromNikaSoft(MainActivity.this, force);
                ScheduleWidgetProvider.refreshAllWidgets(MainActivity.this);
                final String label = result.statusLabel.replace("'", "");
                runOnUiThread(() -> {
                    if (webView != null) {
                        if (result.updated) {
                            webView.evaluateJavascript(
                                    "if (window.onNativeScheduleUpdated && window.AndroidBridge) window.onNativeScheduleUpdated(window.AndroidBridge.getInitialPayload(), '" + label + "');",
                                    null
                            );
                        } else {
                            webView.evaluateJavascript(
                                    "if (window.onNativeSyncStatus) window.onNativeSyncStatus(true, '" + label + "');",
                                    null
                            );
                        }
                    }
                });
            } catch (Exception e) {
                runOnUiThread(() -> {
                    if (webView != null) {
                        webView.evaluateJavascript(
                                "if (window.onNativeSyncStatus) window.onNativeSyncStatus(false, 'Офлайн · кэш');",
                                null
                        );
                    }
                });
            }
        }).start();
    }

    @SuppressWarnings("deprecation")
    private void applySystemBarsTheme(String themePref) {
        boolean isNight;
        if ("dark".equals(themePref)) {
            isNight = true;
        } else if ("light".equals(themePref)) {
            isNight = false;
        } else {
            int uiMode = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
            isNight = (uiMode == Configuration.UI_MODE_NIGHT_YES);
        }

        Window window = getWindow();
        int bgColor = isNight ? Color.parseColor("#080A0F") : Color.parseColor("#F4F6FB");
        window.setStatusBarColor(bgColor);
        window.setNavigationBarColor(bgColor);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            View decor = window.getDecorView();
            int flags = decor.getSystemUiVisibility();
            if (isNight) {
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            } else {
                flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            }
            decor.setSystemUiVisibility(flags);
        }
    }

    private class AndroidBridge {
        @JavascriptInterface
        public String getInitialPayload() {
            return NikaSync.readBestScheduleJson(MainActivity.this, true);
        }

        @JavascriptInterface
        public boolean isOnline() {
            return NikaSync.isOnline(MainActivity.this);
        }

        @JavascriptInterface
        public boolean canPinWidget() {
            return true;
        }

        @JavascriptInterface
        public void openAppSettings() {
            runOnUiThread(() -> {
                Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                intent.setData(Uri.fromParts("package", getPackageName(), null));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
            });
        }

        @JavascriptInterface
        public void pinWidget() {
            runOnUiThread(() -> {
                String launcherPkg = "";
                try {
                    Intent homeIntent = new Intent(Intent.ACTION_MAIN);
                    homeIntent.addCategory(Intent.CATEGORY_HOME);
                    ResolveInfo ri = getPackageManager().resolveActivity(homeIntent, PackageManager.MATCH_DEFAULT_ONLY);
                    if (ri != null && ri.activityInfo != null && ri.activityInfo.packageName != null) {
                        launcherPkg = ri.activityInfo.packageName;
                    }
                } catch (Exception ignored) {}

                String lowerLauncher = launcherPkg.toLowerCase(java.util.Locale.ROOT);
                boolean isOriginOrFuntouch = lowerLauncher.contains("bbk")
                        || lowerLauncher.contains("vivo")
                        || lowerLauncher.contains("iqoo");

                boolean requested = false;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    AppWidgetManager mgr = getSystemService(AppWidgetManager.class);
                    if (mgr != null && mgr.isRequestPinAppWidgetSupported()) {
                        try {
                            ComponentName provider = new ComponentName(MainActivity.this, ScheduleWidgetProvider.class);
                            requested = mgr.requestPinAppWidget(provider, null, null);
                        } catch (Exception ignored) {}
                    }
                }

                final boolean ok = requested;
                final boolean vivoHint = isOriginOrFuntouch;
                if (webView != null) {
                    webView.evaluateJavascript(
                            "if (window.onWidgetPinResult) window.onWidgetPinResult(" + ok + ", " + vivoHint + ");",
                            null
                    );
                }
            });
        }

        @JavascriptInterface
        public void savePreferences(String classId, int subgroup, String theme) {
            savePreferencesWithVibe(classId, subgroup, theme, null);
        }

        @JavascriptInterface
        public void savePreferencesWithVibe(String classId, int subgroup, String theme, String vibe) {
            android.content.SharedPreferences.Editor ed = NikaSync.prefs(MainActivity.this).edit()
                    .putString(NikaSync.KEY_CLASS_ID, classId != null ? classId : "023")
                    .putInt(NikaSync.KEY_SUBGROUP, subgroup)
                    .putString(NikaSync.KEY_THEME, theme != null ? theme : "auto");
            if (vibe != null && !vibe.isEmpty()) {
                ed.putString(NikaSync.KEY_VIBE, vibe);
            }
            ed.apply();
            runOnUiThread(() -> applySystemBarsTheme(theme));
            ScheduleWidgetProvider.refreshAllWidgets(MainActivity.this);
        }

        @JavascriptInterface
        public void syncNow() {
            runSyncInBackground(true);
        }
    }

    private class LocalAssetWebViewClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri != null && VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())) {
                return false;
            }
            if (uri != null) {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            }
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri == null || !VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())) {
                return null;
            }
            String path = uri.getPath();
            if (path == null || path.equals("/") || path.isEmpty()) {
                path = "/index.html";
            }
            if (path.startsWith("/")) {
                path = path.substring(1);
            }

            try {
                if ("data/schedule.json".equals(path) || "data/8a.json".equals(path)) {
                    boolean full = "data/schedule.json".equals(path);
                    File live = new File(getFilesDir(), NikaSync.getLiveFileName(full));
                    if (live.exists()) {
                        return new WebResourceResponse("application/json", "UTF-8", new FileInputStream(live));
                    }
                }
                InputStream is = getAssets().open("web/" + path);
                return new WebResourceResponse(guessMimeType(path), "UTF-8", is);
            } catch (Exception e) {
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null,
                        new ByteArrayInputStream("Not Found".getBytes(StandardCharsets.UTF_8)));
            }
        }

        private String guessMimeType(String path) {
            if (path.endsWith(".html")) return "text/html";
            if (path.endsWith(".css")) return "text/css";
            if (path.endsWith(".js") || path.endsWith(".mjs")) return "application/javascript";
            if (path.endsWith(".json")) return "application/json";
            if (path.endsWith(".svg")) return "image/svg+xml";
            if (path.endsWith(".png")) return "image/png";
            if (path.endsWith(".webmanifest")) return "application/manifest+json";
            return "application/octet-stream";
        }
    }
}
