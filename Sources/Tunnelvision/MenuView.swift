import SwiftUI
import AppKit
import ServiceManagement

struct MenuView: View {
    @ObservedObject private var s = Settings.shared
    @State private var launchAtLogin = SMAppService.mainApp.status == .enabled
    @State private var naming = false
    @State private var newName = ""

    var body: some View {
        VStack(spacing: 0) {
            header
            Form {
                presetSection
                appearanceSection
                displaySection
                appsSection
                generalSection
            }
            .formStyle(.grouped)
        }
        .frame(width: 340, height: 600)
    }

    // MARK: Header

    private var header: some View {
        HStack(spacing: 12) {
            LogoView().frame(width: 40, height: 40)
            VStack(alignment: .leading, spacing: 1) {
                Text("Tunnelvision").font(.headline)
                Text(s.enabled ? "On · \(s.presetName)" : "Off")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Spacer()
            Toggle("Enabled", isOn: $s.enabled)
                .toggleStyle(.switch)
                .labelsHidden()
        }
        .padding(.horizontal, 16)
        .padding(.top, 14)
        .padding(.bottom, 4)
    }

    // MARK: Sections

    private var presetSection: some View {
        Section("Preset") {
            Picker("Preset", selection: Binding(get: { s.presetID }, set: { s.select($0) })) {
                Section {
                    ForEach(Preset.allCases) { p in Text(p.title).tag(p.rawValue) }
                }
                if !s.customPresets.isEmpty {
                    Section("My Presets") {
                        ForEach(s.customPresets) { c in Text(c.name).tag(c.id.uuidString) }
                    }
                }
                if s.presetID == Settings.unsavedID {
                    Section { Text("Custom (unsaved)").tag(Settings.unsavedID) }
                }
            }

            if naming {
                HStack {
                    TextField("Preset name", text: $newName)
                        .textFieldStyle(.roundedBorder)
                        .onSubmit(commitName)
                    Button("Save", action: commitName)
                        .disabled(newName.trimmingCharacters(in: .whitespaces).isEmpty)
                    Button("Cancel") { naming = false; newName = "" }
                }
            } else {
                HStack {
                    Button("Save as Preset…") { naming = true }
                    Spacer()
                    if s.isSavedCustomSelected {
                        Button("Delete Preset", role: .destructive) { s.deleteSelectedCustom() }
                    }
                }
            }
        }
    }

    private var appearanceSection: some View {
        Section("Appearance") {
            VStack(alignment: .leading, spacing: 2) {
                LabeledContent("Dimming") {
                    Text("\(Int(s.dim * 100))%").monospacedDigit()
                }
                Slider(value: $s.dim, in: 0...0.95) { Text("Dimming") }
                    .labelsHidden()
            }

            VStack(alignment: .leading, spacing: 2) {
                LabeledContent("Blur") {
                    Text("\(Int(s.blur * 100))%").monospacedDigit()
                }
                Slider(value: $s.blur, in: 0...1) { Text("Blur") }
                    .labelsHidden()
            }

            ColorPicker("Tint colour", selection: $s.tint, supportsOpacity: false)
        }
    }

    private var displaySection: some View {
        Section("Displays") {
            Picker("Dim", selection: $s.activeDisplayOnly) {
                Text("All displays").tag(false)
                Text("Active display only").tag(true)
            }
            if NSScreen.screens.count > 1 {
                ForEach(NSScreen.screens, id: \.displayID) { screen in
                    let name = screen.localizedName
                    Toggle("Leave \(name) untouched", isOn: Binding(
                        get: { s.excludedDisplays.contains(name) },
                        set: { on in
                            s.excludedDisplays.removeAll { $0 == name }
                            if on { s.excludedDisplays.append(name) }
                        }))
                }
            }
        }
    }

    private var appsSection: some View {
        Section("Always bright") {
            ForEach(s.excludedApps, id: \.self) { id in
                LabeledContent(appName(id)) {
                    Button {
                        s.excludedApps.removeAll { $0 == id }
                    } label: {
                        Image(systemName: "minus.circle")
                    }
                    .buttonStyle(.borderless)
                    .help("Remove")
                }
            }
            Menu("Add App…") {
                ForEach(runningApps, id: \.bundleIdentifier) { app in
                    Button(app.localizedName ?? app.bundleIdentifier ?? "App") {
                        if let id = app.bundleIdentifier, !s.excludedApps.contains(id) {
                            s.excludedApps.append(id)
                        }
                    }
                }
            }
        }
    }

    private var generalSection: some View {
        Section {
            Toggle("Launch at login", isOn: Binding(
                get: { launchAtLogin },
                set: { on in
                    do {
                        if on { try SMAppService.mainApp.register() } else { try SMAppService.mainApp.unregister() }
                    } catch {}
                    launchAtLogin = SMAppService.mainApp.status == .enabled
                }))
            Button("Quit Tunnelvision") { NSApplication.shared.terminate(nil) }
        }
    }

    // MARK: Helpers

    private func commitName() {
        s.saveCurrent(as: newName)
        newName = ""
        naming = false
    }

    private var runningApps: [NSRunningApplication] {
        NSWorkspace.shared.runningApplications.filter {
            $0.activationPolicy == .regular && $0.bundleIdentifier != nil
        }
    }

    private func appName(_ id: String) -> String {
        if let url = NSWorkspace.shared.urlForApplication(withBundleIdentifier: id) {
            return FileManager.default.displayName(atPath: url.path)
        }
        return id
    }
}
