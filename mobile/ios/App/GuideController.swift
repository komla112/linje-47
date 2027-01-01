import EventKit
import EventKitUI
import SafariServices
import UIKit
import UniformTypeIdentifiers
import UserNotifications
import WebKit

private let guideHost = "bundled"
private let guideURL = URL(string: "bilguide://bundled/index.html")!
private let journeyKey = "bilkjopsguide.journey.v1"
private let backupByteLimit = 1_000_000
private let costDraftByteLimit = 256_000

private final class GuideAssets: NSObject, WKURLSchemeHandler {
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == guideHost,
              let folder = Bundle.main.resourceURL?.appendingPathComponent("site", isDirectory: true) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let parts = url.path.split(separator: "/")
        let isRoot = parts.count == 1 && ["index.html", "app.js", "app.css", "brand.svg", "logo.svg"].contains(String(parts[0]))
        let isImage = parts.count == 2 && parts[0] == "media"
            && parts[1].range(of: #"^[a-zA-Z0-9_.-]+\.webp$"#, options: .regularExpression) != nil
        guard isRoot || isImage else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let file = parts.reduce(folder) { $0.appendingPathComponent(String($1)) }
        guard let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let types = ["html": "text/html", "css": "text/css", "js": "text/javascript", "webp": "image/webp", "svg": "image/svg+xml"]
        let mime = types[file.pathExtension] ?? "application/octet-stream"
        task.didReceive(URLResponse(url: url, mimeType: mime, expectedContentLength: data.count,
                                   textEncodingName: isImage ? nil : "utf-8"))
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

private final class GuideMessages: NSObject, WKScriptMessageHandler {
    weak var target: GuideController?

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.receive(message)
    }
}

final class GuideController: UIViewController, WKNavigationDelegate, EKEventEditViewDelegate, UIDocumentPickerDelegate,
                             UNUserNotificationCenterDelegate {
    private var web: WKWebView!
    private var pendingRoute: String?
    private var ready = false
    private var calendarStore: EKEventStore?
    private var backupExportDirectory: URL?
    private lazy var costDraftFile: URL? = {
        do {
            let files = FileManager.default
            var directory = try files.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                          appropriateFor: nil, create: true)
                .appendingPathComponent("CostDrafts", isDirectory: true)
            try files.createDirectory(at: directory, withIntermediateDirectories: true)
            var attributes = URLResourceValues()
            attributes.isExcludedFromBackup = true
            try directory.setResourceValues(attributes)
            return directory.appendingPathComponent("drafts.json")
        } catch {
            return nil
        }
    }()

    override func loadView() {
        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(GuideAssets(), forURLScheme: "bilguide")
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = false
        let messages = GuideMessages()
        messages.target = self
        configuration.userContentController.add(messages, name: "bilGuide")
#if DEBUG
        let process = ProcessInfo.processInfo
        if process.arguments.contains("--verify-purchase-flow"),
           let scenario = process.environment["BILGUIDE_IOS_UI_SCENARIO"] {
            configuration.userContentController.addUserScript(
                WKUserScript(source: scenario, injectionTime: .atDocumentEnd, forMainFrameOnly: true)
            )
        }
#endif
        web = WKWebView(frame: .zero, configuration: configuration)
        web.navigationDelegate = self
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.backgroundColor = UIColor(named: "Paper")
        web.underPageBackgroundColor = UIColor(named: "Paper")
        web.scrollView.keyboardDismissMode = .interactive
        view = web
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        GuideRoutes.attach(self)
        UNUserNotificationCenter.current().delegate = self
        registerForTraitChanges([UITraitPreferredContentSizeCategory.self]) { (controller: GuideController, _) in
            controller.updateTextSize()
        }
        loadGuide()
    }

    private func updateTextSize() {
        guard ready else { return }
        let base: CGFloat = 17
        let pointSize = UIFontMetrics(forTextStyle: .body).scaledValue(for: base, compatibleWith: traitCollection)
        call("bilGuideTextSize", String(Int((pointSize / base * 100).rounded())))
    }

    private func loadGuide() {
        ready = false
        web.load(URLRequest(url: guideURL))
    }

    private func call(_ function: String, _ arguments: String?...) {
        let literals = arguments.map { value in
            (try? JSONEncoder().encode(value)).flatMap { String(data: $0, encoding: .utf8) } ?? "null"
        }
        web.evaluateJavaScript("window.\(function)(\(literals.joined(separator: ",")))")
    }

    func open(_ route: String) {
        if ready { call("bilGuideRoute", route) }
        else { pendingRoute = route }
    }

    func receive(_ message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.host == guideHost,
              message.frameInfo.request.url?.scheme == guideURL.scheme,
              let payload = message.body as? [String: Any],
              let type = payload["type"] as? String else { return }
        let value = payload["value"] as? String
        switch type {
        case "ready":
            let drafts = costDraftFile.flatMap { try? String(contentsOf: $0, encoding: .utf8) }
            ready = true
            updateTextSize()
            call("bilGuideStart", UserDefaults.standard.string(forKey: journeyKey), drafts)
            if let pendingRoute { open(pendingRoute); self.pendingRoute = nil }
        case "save":
            if let value, value.utf8.count <= 2_000_000 { UserDefaults.standard.set(value, forKey: journeyKey) }
        case "save-cost-drafts":
            if let value, value.utf8.count <= costDraftByteLimit, let costDraftFile {
                try? Data(value.utf8).write(to: costDraftFile, options: .atomic)
            }
        case "share":
            if let value, value.count <= 4000 { share(value) }
        case "copy-text":
            if let value, value.count <= 4000 { UIPasteboard.general.string = value }
        case "report-email":
            if let value { reportEmail(value) }
        case "calendar":
            if let value, value.count <= 240 { calendar(value) }
        case "schedule-reminder":
            if let value { scheduleReminder(value) }
        case "cancel-reminder":
            if let value {
                UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [value])
                UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: [value])
            }
        case "export-backup":
            if let value, value.utf8.count <= backupByteLimit { exportBackup(value) }
        case "import-backup":
            pickBackup(UIDocumentPickerViewController(forOpeningContentTypes: [.json], asCopy: true))
        case "open":
            if let value, let url = URL(string: value) { presentSource(url) }
        default: break
        }
    }

    private struct Reminder: Codable {
        let key: String
        let car: String
        let at: Double
        let title: String
        let route: String
    }

    private func scheduleReminder(_ encoded: String) {
        guard encoded.utf8.count < 2000,
              let reminder = try? JSONDecoder().decode(Reminder.self, from: Data(encoded.utf8)),
              reminder.key.range(of: #"^(drive|quote)\.[a-z0-9-]+(\.[a-z0-9-]+)?$"#, options: .regularExpression) != nil,
              reminder.route == "drive:" + reminder.car || reminder.route == "quotes:" + reminder.car else { return }
        Task {
            let center = UNUserNotificationCenter.current()
            do {
                guard try await center.requestAuthorization(options: [.alert, .sound]) else {
                    call("bilGuideReminder", #"{"error":"Tillat varsler i iPhone-innstillingene for å sette påminnelse."}"#)
                    return
                }
                let delay = reminder.at / 1000 - Date().timeIntervalSince1970
                guard delay >= 1 else {
                    call("bilGuideReminder", #"{"error":"Velg et tidspunkt frem i tid."}"#)
                    return
                }
                let content = UNMutableNotificationContent()
                content.title = reminder.title
                content.sound = .default
                content.userInfo = ["route": reminder.route]
                let trigger = UNTimeIntervalNotificationTrigger(timeInterval: delay, repeats: false)
                try await center.add(UNNotificationRequest(identifier: reminder.key, content: content, trigger: trigger))
                call("bilGuideReminder", encoded)
            } catch {
                call("bilGuideReminder", #"{"error":"Påminnelsen kunne ikke lagres."}"#)
            }
        }
    }

    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter,
                                            didReceive response: UNNotificationResponse) async {
        if let route = response.notification.request.content.userInfo["route"] as? String {
            await GuideRoutes.open(route)
        }
    }

    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter,
                                            willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
        [.banner, .list, .sound]
    }

    private func presentSource(_ url: URL) {
        guard url.scheme == "https", url.host != nil, url.user == nil, url.password == nil,
              presentedViewController == nil else { return }
        present(SFSafariViewController(url: url), animated: true)
    }

    private func share(_ text: String) {
        guard presentedViewController == nil else { return }
        let sheet = UIActivityViewController(activityItems: [text], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        present(sheet, animated: true)
    }

    private func reportEmail(_ raw: String) {
        struct Draft: Decodable { let subject: String; let body: String }
        guard raw.utf8.count <= 6000,
              let draft = try? JSONDecoder().decode(Draft.self, from: Data(raw.utf8)),
              draft.subject.count <= 250, draft.body.count <= 2600 else { return }
        var mail = URLComponents()
        mail.scheme = "mailto"
        mail.path = "hei@enkelflyt.no"
        mail.queryItems = [URLQueryItem(name: "subject", value: draft.subject),
                           URLQueryItem(name: "body", value: draft.body)]
        guard let url = mail.url else { return }
        UIApplication.shared.open(url, options: [:]) { [weak self] opened in
            if !opened { self?.call("bilGuideMessage", "Ingen e-postapp er tilgjengelig.") }
        }
    }

    private func pickBackup(_ picker: UIDocumentPickerViewController) {
        guard presentedViewController == nil else { return }
        picker.delegate = self
        present(picker, animated: true)
    }

    private func exportBackup(_ text: String) {
        guard presentedViewController == nil else { return }
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        let file = directory.appendingPathComponent("Bilkjopsguide-sikkerhetskopi.json")
        backupExportDirectory = directory
        do {
            try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false)
            try Data(text.utf8).write(to: file, options: [.atomic, .completeFileProtection])
            pickBackup(UIDocumentPickerViewController(forExporting: [file], asCopy: true))
        } catch {
            removeBackupExport()
            call("bilGuideMessage", "Kunne ikke lage sikkerhetskopien.")
        }
    }

    private func removeBackupExport() {
        guard let directory = backupExportDirectory else { return }
        try? FileManager.default.removeItem(at: directory)
        backupExportDirectory = nil
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        removeBackupExport()
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        if backupExportDirectory != nil {
            removeBackupExport()
            call("bilGuideMessage", "Sikkerhetskopien er lagret")
            return
        }
        guard let url = urls.first, url.isFileURL else { return }
        let granted = url.startAccessingSecurityScopedResource()
        defer { if granted { url.stopAccessingSecurityScopedResource() } }
        do {
            let file = try FileHandle(forReadingFrom: url)
            defer { try? file.close() }
            let data = try file.read(upToCount: backupByteLimit + 1) ?? Data()
            guard data.count <= backupByteLimit, let text = String(data: data, encoding: .utf8) else {
                call("bilGuideMessage", "Velg en JSON-sikkerhetskopi på inntil 1 MB.")
                return
            }
            call("bilGuideBackup", text)
        } catch {
            call("bilGuideMessage", "Kunne ikke åpne sikkerhetskopien.")
        }
    }

    private func calendar(_ title: String) {
        guard presentedViewController == nil else { return }
        let store = EKEventStore()
        calendarStore = store
        let event = EKEvent(eventStore: store)
        let now = Date()
        event.title = title
        event.startDate = Calendar.current.date(byAdding: .day, value: 1, to: now) ?? now
        event.endDate = event.startDate.addingTimeInterval(45 * 60)
        let editor = EKEventEditViewController()
        editor.eventStore = store
        editor.event = event
        editor.editViewDelegate = self
        present(editor, animated: true)
    }

    func eventEditViewController(_ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction) {
        controller.dismiss(animated: true)
        calendarStore = nil
        if action == .saved { call("bilGuideMessage", "Prøvekjøring lagt i kalenderen") }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url == guideURL ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        loadGuide()
    }
}
