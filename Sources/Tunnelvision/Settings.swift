import SwiftUI
import AppKit

// MARK: - Presets

/// Built-in presets.
enum Preset: String, CaseIterable, Identifiable {
    case flow, relax, warm
    var id: String { rawValue }
    var title: String { rawValue.capitalized }

    // Flow: heavy dim + blur. Relax: light dim, cool tint. Warm: softer, warm tint.
    var dim: Double {
        switch self { case .flow: 0.85; case .relax: 0.35; case .warm: 0.55 }
    }
    var blur: Double {
        switch self { case .flow: 0.6; case .relax: 0.0; case .warm: 0.0 }
    }
    var rgb: [Double] {
        switch self {
        case .flow: [0, 0, 0]
        case .relax: [0.05, 0.12, 0.28]
        case .warm: [0.28, 0.13, 0.02]
        }
    }
}

/// A user-created preset.
struct CustomPreset: Codable, Identifiable, Equatable {
    var id = UUID()
    var name: String
    var dim: Double
    var blur: Double
    var rgb: [Double]
}

extension Color {
    init(rgb: [Double]) {
        let c = rgb.count == 3 ? rgb : [0, 0, 0]
        self.init(red: c[0], green: c[1], blue: c[2])
    }
    var rgbComponents: [Double] {
        let c = NSColor(self).usingColorSpace(.sRGB) ?? .black
        return [Double(c.redComponent), Double(c.greenComponent), Double(c.blueComponent)]
    }
}

// MARK: - Settings

final class Settings: ObservableObject {
    static let shared = Settings()
    static let unsavedID = "custom"

    private let d = UserDefaults.standard
    private var applying = false

    @Published var enabled: Bool { didSet { d.set(enabled, forKey: "enabled") } }
    @Published var presetID: String { didSet { d.set(presetID, forKey: "presetID") } }
    @Published var customPresets: [CustomPreset] { didSet { saveCustomPresets() } }

    @Published var dim: Double {
        didSet { d.set(dim, forKey: "dim"); markEdited() }
    }
    @Published var blur: Double {
        didSet { d.set(blur, forKey: "blur"); markEdited() }
    }
    @Published var tint: Color {
        didSet {
            let new = tint.rgbComponents
            d.set(new, forKey: "tint")
            // Ignore tiny round-trip differences from the colour picker.
            let old = oldValue.rgbComponents
            if zip(old, new).contains(where: { abs($0 - $1) > 0.003 }) { markEdited() }
        }
    }

    @Published var activeDisplayOnly: Bool { didSet { d.set(activeDisplayOnly, forKey: "activeDisplayOnly") } }
    @Published var excludedApps: [String] { didSet { d.set(excludedApps, forKey: "excludedApps") } }
    @Published var excludedDisplays: [String] { didSet { d.set(excludedDisplays, forKey: "excludedDisplays") } }

    private init() {
        enabled = d.object(forKey: "enabled") as? Bool ?? true
        presetID = d.string(forKey: "presetID") ?? Preset.flow.rawValue
        dim = d.object(forKey: "dim") as? Double ?? Preset.flow.dim
        blur = d.object(forKey: "blur") as? Double ?? Preset.flow.blur
        tint = Color(rgb: d.array(forKey: "tint") as? [Double] ?? Preset.flow.rgb)
        activeDisplayOnly = d.bool(forKey: "activeDisplayOnly")
        excludedApps = d.stringArray(forKey: "excludedApps") ?? []
        excludedDisplays = d.stringArray(forKey: "excludedDisplays") ?? []
        if let data = d.data(forKey: "customPresets"),
           let list = try? JSONDecoder().decode([CustomPreset].self, from: data) {
            customPresets = list
        } else {
            customPresets = []
        }
    }

    var tintNSColor: NSColor { NSColor(tint).usingColorSpace(.sRGB) ?? .black }

    // MARK: Preset handling

    var presetName: String {
        if let p = Preset(rawValue: presetID) { return p.title }
        if let c = customPresets.first(where: { $0.id.uuidString == presetID }) { return c.name }
        return "Custom"
    }

    var isSavedCustomSelected: Bool {
        customPresets.contains { $0.id.uuidString == presetID }
    }

    func select(_ id: String) {
        if id == Settings.unsavedID { return }
        applying = true
        defer { applying = false }
        if let p = Preset(rawValue: id) {
            dim = p.dim; blur = p.blur; tint = Color(rgb: p.rgb)
        } else if let c = customPresets.first(where: { $0.id.uuidString == id }) {
            dim = c.dim; blur = c.blur; tint = Color(rgb: c.rgb)
        } else {
            return
        }
        presetID = id
    }

    func saveCurrent(as name: String) {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return }
        let preset = CustomPreset(name: trimmed, dim: dim, blur: blur, rgb: tint.rgbComponents)
        customPresets.append(preset)
        presetID = preset.id.uuidString
    }

    func deleteSelectedCustom() {
        guard isSavedCustomSelected else { return }
        customPresets.removeAll { $0.id.uuidString == presetID }
        select(Preset.flow.rawValue)
    }

    private func markEdited() {
        if !applying && presetID != Settings.unsavedID { presetID = Settings.unsavedID }
    }

    private func saveCustomPresets() {
        if let data = try? JSONEncoder().encode(customPresets) { d.set(data, forKey: "customPresets") }
    }
}
