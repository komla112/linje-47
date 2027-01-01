import UIKit
import UniformTypeIdentifiers

@MainActor
final class ShareViewController: UIViewController {
    private var candidate: URL?
    private let message = UILabel()
    private let action = UIButton(type: .system)

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        preferredContentSize = CGSize(width: 400, height: 250)

        let heading = UILabel()
        heading.text = "Finn bilen i Bilkjøpsguiden"
        heading.font = .preferredFont(forTextStyle: .title2)
        heading.adjustsFontForContentSizeCategory = true
        heading.accessibilityTraits = .header
        heading.numberOfLines = 0
        message.text = "Leser lenken …"
        message.textColor = .secondaryLabel
        message.font = .preferredFont(forTextStyle: .body)
        message.adjustsFontForContentSizeCategory = true
        message.numberOfLines = 0

        var button = UIButton.Configuration.filled()
        button.title = "Lagre lenken"
        button.cornerStyle = .capsule
        action.configuration = button
        action.isEnabled = false
        action.addTarget(self, action: #selector(save), for: .touchUpInside)
        let dismiss = UIButton(type: .system)
        dismiss.setTitle("Lukk", for: .normal)
        dismiss.addTarget(self, action: #selector(close), for: .touchUpInside)

        let content = UIStackView(arrangedSubviews: [heading, message, action, dismiss])
        content.axis = .vertical
        content.spacing = 14
        let scroll = UIScrollView()
        scroll.addSubview(content)
        view.addSubview(scroll)
        scroll.translatesAutoresizingMaskIntoConstraints = false
        content.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            scroll.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            scroll.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
            scroll.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            scroll.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
            content.leadingAnchor.constraint(equalTo: scroll.contentLayoutGuide.leadingAnchor, constant: 24),
            content.trailingAnchor.constraint(equalTo: scroll.contentLayoutGuide.trailingAnchor, constant: -24),
            content.topAnchor.constraint(equalTo: scroll.contentLayoutGuide.topAnchor, constant: 24),
            content.bottomAnchor.constraint(equalTo: scroll.contentLayoutGuide.bottomAnchor, constant: -16),
            content.widthAnchor.constraint(equalTo: scroll.frameLayoutGuide.widthAnchor, constant: -48),
            action.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
            dismiss.heightAnchor.constraint(greaterThanOrEqualToConstant: 44)
        ])
        Task { await readLink() }
    }

    private func readLink() async {
        let items = (extensionContext?.inputItems as? [NSExtensionItem] ?? [])
        let providers = items.flatMap { $0.attachments ?? [] }
        for kind in [UTType.url, .plainText] {
            for provider in providers where provider.hasItemConformingToTypeIdentifier(kind.identifier) {
                let item = try? await provider.loadItem(forTypeIdentifier: kind.identifier, options: nil)
                let text = (item as? URL)?.absoluteString ?? (item as? String) ??
                    (item as? Data).flatMap { String(data: $0, encoding: .utf8) }
                if let text, let url = SharedCarInbox.carURL(in: text) {
                    candidate = url
                    message.text = url.host
                    action.isEnabled = true
                    return
                }
            }
        }
        message.text = "Velg en nettlenke for å finne en bil."
    }

    @objc private func save() {
        guard let candidate else { return }
        do {
            try SharedCarInbox.store(candidate)
            message.text = "Lenken er lagret. Åpne Bilkjøpsguiden for å se forslag."
            self.candidate = nil
            action.isHidden = true
            UIAccessibility.post(notification: .announcement, argument: message.text)
        } catch {
            message.text = "Lenken kunne ikke lagres."
        }
    }

    @objc private func close() {
        extensionContext?.completeRequest(returningItems: nil)
    }
}
