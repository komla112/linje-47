package no.bilkjopsguide.app;

import android.annotation.SuppressLint;
import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.CalendarContract;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.File;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String LOCAL_HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + LOCAL_HOST + "/index.html";
    private static final String JOURNEY = "journey";
    private static final String COST_DRAFTS = "cost_drafts";
    private static final int COST_DRAFT_LIMIT = 256_000;
    private static final int IMPORT_BACKUP = 101;
    private static final int EXPORT_BACKUP = 102;
    private static final int BACKUP_LIMIT = 1_000_000;
    private static final int REMINDER_PERMISSION = 103;
    private static boolean checkedPendingExport;
    private FrameLayout frame;
    private WebView web;
    private boolean ready;
    private String pendingRoute;
    private boolean pickingBackup;
    private boolean handlingBackup;
    private String pendingImport;
    private String pendingReminder;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (state != null) {
            pickingBackup = state.getBoolean("pickingBackup");
            pendingReminder = state.getString("pendingReminder");
        }
        if (!checkedPendingExport) {
            checkedPendingExport = true;
            // Keep the staged file when Android is restoring the picker request.
            if (!pickingBackup) pendingExport().delete();
        }
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
        frame = new FrameLayout(this);
        frame.setBackgroundColor(getColor(R.color.paper));
        FrameLayout windowContent = new FrameLayout(this);
        windowContent.addView(frame, new FrameLayout.LayoutParams(-1, -1));
        setContentView(windowContent);
        applyInsets(windowContent);
        handleShortcut(getIntent());
        createWebView();
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        state.putBoolean("pickingBackup", pickingBackup);
        state.putString("pendingReminder", pendingReminder);
        super.onSaveInstanceState(state);
    }

    @Override
    public void onConfigurationChanged(Configuration configuration) {
        super.onConfigurationChanged(configuration);
        if (ready) updateTextSize();
    }

    private void applyInsets(FrameLayout windowContent) {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            getWindow().getInsetsController().setSystemBarsAppearance(
                    getResources().getBoolean(R.bool.light_status_bar) ? WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS : 0,
                    WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
            getWindow().setNavigationBarContrastEnforced(false);
            View navigationBackdrop = new View(this);
            navigationBackdrop.setBackgroundColor(getColor(R.color.navigation_background));
            windowContent.addView(navigationBackdrop, new FrameLayout.LayoutParams(0, 0));
            windowContent.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets keyboard = insets.getInsets(WindowInsets.Type.ime());
                Insets navigation = insets.getInsets(WindowInsets.Type.navigationBars());
                frame.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard.bottom));
                FrameLayout.LayoutParams backdrop = navigation.bottom>0
                        ? new FrameLayout.LayoutParams(-1, navigation.bottom, Gravity.BOTTOM)
                        : new FrameLayout.LayoutParams(Math.max(navigation.left, navigation.right), -1,
                                navigation.left>0 ? Gravity.LEFT : Gravity.RIGHT);
                navigationBackdrop.setLayoutParams(backdrop);
                navigationBackdrop.setVisibility(keyboard.bottom>0 ? View.GONE : View.VISIBLE);
                return WindowInsets.CONSUMED;
            });
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    getResources().getBoolean(R.bool.light_status_bar) ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0);
            getWindow().setStatusBarColor(getColor(R.color.paper));
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void createWebView() {
        ready = false;
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.paper));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setSupportMultipleWindows(false);
        // The page uses the system body scale for both its text and its layout breakpoint.
        web.getSettings().setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "BilGuideNative");
        web.setWebViewClient(new GuideClient());
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(HOME);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleShortcut(intent);
    }

    private void handleShortcut(Intent intent) {
        String action = intent == null ? null : intent.getAction();
        if ("no.bilkjopsguide.app.FIND".equals(action)) pendingRoute = "search";
        if ("no.bilkjopsguide.app.SAVED".equals(action)) pendingRoute = "saved";
        if ("no.bilkjopsguide.app.REMINDER".equals(action)) pendingRoute = intent.getStringExtra("reminderRoute");
        if (Intent.ACTION_SEND.equals(action) && "text/plain".equals(intent.getType())) {
            CharSequence shared = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
            if (shared != null && shared.length() <= 4096) pendingRoute = "share:" + shared;
            intent.removeExtra(Intent.EXTRA_TEXT);
        }
        if (Intent.ACTION_VIEW.equals(action) && intent.getData() != null &&
                "https".equals(intent.getData().getScheme()) && "bilkjopsguiden.no".equals(intent.getData().getHost())) {
            pendingRoute = intent.getDataString();
        }
        routeWhenReady();
    }

    private void routeWhenReady() {
        if (ready && pendingRoute != null) {
            call("bilGuideRoute", pendingRoute);
            pendingRoute = null;
        }
    }

    // Android 13 and later use the dispatcher registered in onCreate.
    @Override
    @SuppressLint("GestureBackNavigation")
    public void onBackPressed() {
        goBack();
    }

    private void goBack() {
        if (!ready) { finish(); return; }
        web.evaluateJavascript("window.bilGuideBack()", result -> {
            if (!"true".equals(result)) finish();
        });
    }

    private void call(String function, String value) {
        if (web != null) web.evaluateJavascript("window." + function + "(" + JSONObject.quote(value) + ")", null);
    }

    private void updateTextSize() {
        var metrics = getResources().getDisplayMetrics();
        float bodySize = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 16, metrics);
        int percent = Math.round(bodySize * 100 / (16 * metrics.density));
        call("bilGuideTextSize", Integer.toString(percent));
    }

    private final class Bridge {
        @JavascriptInterface
        public String readCostDrafts() {
            return getPreferences(MODE_PRIVATE).getString(COST_DRAFTS, "");
        }

        @JavascriptInterface
        public boolean saveCostDrafts(String drafts) {
            // Commit on the bridge thread so an immediate process stop preserves the edit.
            return drafts != null && drafts.length() <= COST_DRAFT_LIMIT &&
                    getPreferences(MODE_PRIVATE).edit().putString(COST_DRAFTS, drafts).commit();
        }

        @JavascriptInterface
        public void send(String json) {
            if (json == null || json.length() > 4_000_000) return;
            try {
                JSONObject message = new JSONObject(json);
                String type = message.getString("type");
                String value = message.optString("value", "");
                runOnUiThread(() -> receive(type, value));
            } catch (JSONException ignored) {
                // The page sends a JSON object for each supported action.
            }
        }
    }

    private void receive(String type, String value) {
        if (isFinishing() || web == null) return;
        switch (type) {
            case "ready":
                updateTextSize();
                call("bilGuideStart", getPreferences(MODE_PRIVATE).getString(JOURNEY, ""));
                ready = true;
                routeWhenReady();
                if (pendingImport != null) {
                    call("bilGuideBackup", pendingImport);
                    pendingImport = null;
                }
                break;
            case "save":
                if (value.length() <= 2_000_000) getPreferences(MODE_PRIVATE).edit().putString(JOURNEY, value).apply();
                break;
            case "share":
                if (value.length() <= 4000) {
                    Intent share = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, value);
                    open(Intent.createChooser(share, "Del med"), "Deling er ikke tilgjengelig på enheten.");
                }
                break;
            case "copy-text":
                if (value.length() <= 4000) getSystemService(ClipboardManager.class)
                        .setPrimaryClip(ClipData.newPlainText("Bilkjøpsguiden", value));
                break;
            case "report-email":
                reportEmail(value);
                break;
            case "calendar":
                if (value.length() <= 240) calendar(value);
                break;
            case "schedule-reminder":
                scheduleReminder(value);
                break;
            case "cancel-reminder":
                if (value.matches("(drive|quote)\\.[a-z0-9-]{1,150}(\\.[a-z0-9-]{1,150})?")) {
                    GuideReminders.cancel(this, value);
                }
                break;
            case "import-backup":
                pickBackup(new Intent(Intent.ACTION_OPEN_DOCUMENT), IMPORT_BACKUP);
                break;
            case "export-backup":
                byte[] bytes = value.getBytes(StandardCharsets.UTF_8);
                if (bytes.length <= BACKUP_LIMIT && !pickingBackup && !handlingBackup) {
                    try {
                        Files.write(pendingExport().toPath(), bytes);
                        pickBackup(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                                .putExtra(Intent.EXTRA_TITLE, "Bilkjopsguide-sikkerhetskopi.json"), EXPORT_BACKUP);
                    } catch (IOException exception) {
                        pendingExport().delete();
                        call("bilGuideMessage", "Kunne ikke klargjøre sikkerhetskopien.");
                    }
                }
                break;
            case "open":
                Uri uri = Uri.parse(value);
                if ("https".equals(uri.getScheme()) && uri.getHost() != null && uri.getUserInfo() == null) {
                    open(new Intent(Intent.ACTION_VIEW, uri), "Fant ingen nettleser som kan åpne kilden.");
                }
                break;
            default:
                break;
        }
    }

    private void reportEmail(String raw) {
        if (raw.length() > 6000) return;
        try {
            JSONObject draft = new JSONObject(raw);
            String subject = draft.getString("subject");
            String body = draft.getString("body");
            if (subject.length() > 250 || body.length() > 2600) return;
            Uri address = Uri.parse("mailto:hei@enkelflyt.no?subject=" + Uri.encode(subject) + "&body=" + Uri.encode(body));
            open(new Intent(Intent.ACTION_SENDTO, address), "Ingen e-postapp er tilgjengelig.");
        } catch (JSONException ignored) {
            // Only drafts built by the local guide use this action.
        }
    }

    private void scheduleReminder(String value) {
        if (value.length() > 2000) return;
        if (Build.VERSION.SDK_INT >= 33 &&
                checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            pendingReminder = value;
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REMINDER_PERMISSION);
            return;
        }
        finishReminder(value);
    }

    private void finishReminder(String value) {
        if (!GuideReminders.enabled(this)) {
            call("bilGuideReminder", "{\"error\":\"Tillat varsler i Android-innstillingene for å sette påminnelse.\"}");
            return;
        }
        try {
            JSONObject entry = new JSONObject(value);
            String key = entry.getString("key");
            String id = entry.getString("car");
            String route = entry.getString("route");
            if (!id.matches("[a-z0-9-]{1,150}") ||
                    !(key.equals("drive." + id) || key.matches("quote\\." + id + "\\.[a-z0-9-]{1,150}")) ||
                    !(route.equals("drive:" + id) || route.equals("quotes:" + id)) ||
                    entry.getLong("at") <= System.currentTimeMillis() || entry.getString("title").length() > 300) {
                throw new JSONException("Invalid reminder");
            }
            GuideReminders.schedule(this, entry);
            call("bilGuideReminder", value);
        } catch (JSONException | IllegalStateException | SecurityException exception) {
            call("bilGuideReminder", "{\"error\":\"Påminnelsen kunne ikke lagres.\"}");
        }
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] permissions, int[] grants) {
        super.onRequestPermissionsResult(request, permissions, grants);
        if (request == REMINDER_PERMISSION && pendingReminder != null) {
            String value = pendingReminder;
            pendingReminder = null;
            finishReminder(value);
        }
    }

    private void calendar(String title) {
        long start = System.currentTimeMillis() + 24L * 60 * 60 * 1000;
        Intent intent = new Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI)
                .putExtra(CalendarContract.Events.TITLE, title)
                .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, start)
                .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, start + 45 * 60 * 1000);
        open(intent, "Fant ingen kalenderapp som kan opprette avtalen.");
    }

    private void open(Intent intent, String fallback) {
        try { startActivity(intent); }
        catch (ActivityNotFoundException exception) { call("bilGuideMessage", fallback); }
    }

    private void pickBackup(Intent intent, int request) {
        if (pickingBackup || handlingBackup) return;
        intent.setType("application/json").addCategory(Intent.CATEGORY_OPENABLE);
        try {
            startActivityForResult(intent, request);
            pickingBackup = true;
        } catch (ActivityNotFoundException exception) {
            if (request == EXPORT_BACKUP) pendingExport().delete();
            call("bilGuideMessage", "Fant ingen filvelger.");
        }
    }

    private File pendingExport() {
        return new File(getCacheDir(), "pending-journey-export.json");
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != IMPORT_BACKUP && request != EXPORT_BACKUP) return;
        pickingBackup = false;
        Uri uri = data == null ? null : data.getData();
        if (result != RESULT_OK || uri == null || !"content".equals(uri.getScheme())) {
            if (request == EXPORT_BACKUP) pendingExport().delete();
            return;
        }
        byte[] exportBytes = null;
        if (request == EXPORT_BACKUP) {
            File staged = pendingExport();
            // A later export can reuse this path while the document provider is still writing.
            try {
                exportBytes = Files.readAllBytes(staged.toPath());
            } catch (IOException exception) {
                call("bilGuideMessage", "Kunne ikke åpne sikkerhetskopien. Prøv å lagre den på nytt.");
                return;
            } finally {
                staged.delete();
            }
        }
        handleBackupFile(request, uri, exportBytes);
    }

    private void handleBackupFile(int request, Uri uri, byte[] exportBytes) {
        handlingBackup = true;
        new Thread(() -> {
            try {
                if (request == IMPORT_BACKUP) {
                    String text = readBackup(uri);
                    runOnUiThread(() -> {
                        if (ready) call("bilGuideBackup", text);
                        else pendingImport = text;
                    });
                } else {
                    try (var output = getContentResolver().openOutputStream(uri, "wt")) {
                        if (output == null) throw new IOException("Could not open backup destination");
                        output.write(exportBytes);
                    }
                    runOnUiThread(() -> call("bilGuideMessage", "Sikkerhetskopien er lagret"));
                }
            } catch (IOException | SecurityException exception) {
                String message = request == EXPORT_BACKUP
                        ? "Kunne ikke lagre sikkerhetskopien. Prøv en annen mappe."
                        : "Kunne ikke åpne filen. Velg en JSON-sikkerhetskopi på inntil 1 MB.";
                runOnUiThread(() -> call("bilGuideMessage", message));
            } finally {
                runOnUiThread(() -> handlingBackup = false);
            }
        }, "backup-file").start();
    }

    private String readBackup(Uri uri) throws IOException {
        try (var input = getContentResolver().openInputStream(uri)) {
            if (input == null) throw new IOException("Could not open backup file");
            ByteArrayOutputStream contents = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            int read;
            while ((read = input.read(buffer)) != -1) {
                if (contents.size() + read > BACKUP_LIMIT) throw new IOException("Backup exceeds size limit");
                contents.write(buffer, 0, read);
            }
            return StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(contents.toByteArray())).toString();
        }
    }

    private final class GuideClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !HOME.equals(request.getUrl().toString());
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (!LOCAL_HOST.equals(uri.getHost())) return null;
            String path = uri.getPath();
            if (path == null) return notFound();
            String type;
            if (path.equals("/index.html")) type = "text/html";
            else if (path.equals("/app.css")) type = "text/css";
            else if (path.equals("/app.js")) type = "text/javascript";
            else if (path.equals("/brand.svg") || path.equals("/logo.svg")) type = "image/svg+xml";
            else if (path.matches("/media/[A-Za-z0-9_.-]+\\.webp")) type = "image/webp";
            else return notFound();
            try {
                return new WebResourceResponse(type, type.equals("image/webp") ? null : "utf-8",
                        getAssets().open("site" + path));
            } catch (IOException exception) {
                return notFound();
            }
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) retry();
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            frame.removeView(view);
            view.destroy();
            web = null;
            createWebView();
            return true;
        }
    }

    private WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private void retry() {
        new AlertDialog.Builder(this).setTitle("Kunne ikke åpne bilguiden")
                .setPositiveButton("Prøv igjen", (dialog, which) -> web.loadUrl(HOME))
                .setNegativeButton("Lukk", (dialog, which) -> finish()).show();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            frame.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
