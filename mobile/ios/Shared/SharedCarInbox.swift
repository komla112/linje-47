import Foundation

enum SharedCarInbox {
    private static let group = "group.no.bilkjopsguide.app"

    static func carURL(in text: String) -> URL? {
        guard text.utf8.count <= 4096,
              let detector = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue) else { return nil }
        let range = NSRange(text.startIndex..<text.endIndex, in: text)
        return detector.matches(in: text, range: range).compactMap(\.url).first {
            $0.scheme?.lowercased() == "https" && $0.host != nil && $0.user == nil && $0.password == nil
        }
    }

    private static var mailbox: URL? {
        FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)?
            .appendingPathComponent("shared-car-url.txt")
    }

    static func store(_ url: URL) throws {
        guard let mailbox else { throw CocoaError(.fileNoSuchFile) }
        try Data(url.absoluteString.utf8).write(to: mailbox, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    static func take() -> URL? {
        guard let mailbox else { return nil }
        let reading = mailbox.deletingLastPathComponent().appendingPathComponent(UUID().uuidString)
        do { try FileManager.default.moveItem(at: mailbox, to: reading) }
        catch { return nil }
        defer { try? FileManager.default.removeItem(at: reading) }
        guard let text = try? String(contentsOf: reading, encoding: .utf8) else { return nil }
        return carURL(in: text)
    }
}
