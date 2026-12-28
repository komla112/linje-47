import SwiftUI

@main
struct BilkjopsguideApp: App {
    var body: some Scene {
        WindowGroup {
            GuideScreen()
                .background(Color("Paper").ignoresSafeArea())
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    if let url = activity.webpageURL { GuideRoutes.open(url.absoluteString) }
                }
        }
    }
}

private struct GuideScreen: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> GuideController { GuideController() }
    func updateUIViewController(_ controller: GuideController, context: Context) {}
}
