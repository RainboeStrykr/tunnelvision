import SwiftUI

@main
struct TunnelvisionApp: App {
    @StateObject private var settings = Settings.shared

    init() {
        NSApplication.shared.setActivationPolicy(.accessory)   // menu bar only, no Dock icon
        Dimmer.shared.start()
    }

    var body: some Scene {
        MenuBarExtra {
            MenuView()
        } label: {
            Image(systemName: settings.enabled ? "viewfinder.circle.fill" : "viewfinder.circle")
        }
        .menuBarExtraStyle(.window)
    }
}
