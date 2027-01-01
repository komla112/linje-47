import SwiftUI

@main
struct BilkjopsguideApp: App {
    @Environment(\.scenePhase) private var phase

    var body: some Scene {
        WindowGroup {
            GuideScreen()
                .background(Color("Paper").ignoresSafeArea())
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    if let url = activity.webpageURL { GuideRoutes.open(url.absoluteString) }
                }
                .onChange(of: phase, initial: true) {
                    if phase == .active {
                        Task {
                            let url = await Task.detached(priority: .utility) { SharedCarInbox.take() }.value
                            if let url { GuideRoutes.open("share:" + url.absoluteString) }
                        }
                    }
                }
        }
    }
}

private struct GuideScreen: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> GuideController { GuideController() }
    func updateUIViewController(_ controller: GuideController, context: Context) {}
}
