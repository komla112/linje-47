import AppIntents
import Foundation

@MainActor
enum GuideRoutes {
    enum Destination: String { case search, saved }

    static weak var controller: GuideController?
    private static var pending: String?

    static func open(_ destination: Destination) {
        open(destination.rawValue)
    }

    static func open(_ route: String) {
        if let controller { controller.open(route) }
        else { pending = route }
    }

    static func attach(_ controller: GuideController) {
        self.controller = controller
        if let pending {
            controller.open(pending)
            self.pending = nil
        }
    }
}

struct FindCarIntent: AppIntent {
    static let title: LocalizedStringResource = "Finn bil"
    static let description = IntentDescription("Åpner søket for nye biler.")
    static let openAppWhenRun = true

    @MainActor
    func perform() async throws -> some IntentResult {
        GuideRoutes.open(.search)
        return .result()
    }
}

struct SavedCarsIntent: AppIntent {
    static let title: LocalizedStringResource = "Se lagrede biler"
    static let description = IntentDescription("Åpner bilene du har lagret.")
    static let openAppWhenRun = true

    @MainActor
    func perform() async throws -> some IntentResult {
        GuideRoutes.open(.saved)
        return .result()
    }
}

struct GuideShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: FindCarIntent(), phrases: [
            "Finn bil med \(.applicationName)", "Søk etter bil i \(.applicationName)"
        ], shortTitle: "Finn bil", systemImageName: "magnifyingglass")
        AppShortcut(intent: SavedCarsIntent(), phrases: [
            "Se lagrede biler i \(.applicationName)"
        ], shortTitle: "Lagrede biler", systemImageName: "heart")
    }
}
