import AppKit
import Combine

extension NSScreen {
    var displayID: CGDirectDisplayID {
        (deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber)?.uint32Value ?? 0
    }
}

/// A click-through, full-screen window that sits directly beneath the focused window.
final class Overlay: NSWindow {
    private let blurView = NSVisualEffectView()
    private let tintView = NSView()
    var lastTarget: Int?

    init(frame: NSRect) {
        super.init(contentRect: frame, styleMask: .borderless, backing: .buffered, defer: false)
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        ignoresMouseEvents = true
        isReleasedWhenClosed = false
        sharingType = .none
        collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenAuxiliary]

        let root = NSView(frame: NSRect(origin: .zero, size: frame.size))
        root.autoresizingMask = [.width, .height]
        blurView.material = .hudWindow
        blurView.blendingMode = .behindWindow
        blurView.state = .active
        blurView.frame = root.bounds
        blurView.autoresizingMask = [.width, .height]
        tintView.wantsLayer = true
        tintView.frame = root.bounds
        tintView.autoresizingMask = [.width, .height]
        root.addSubview(blurView)
        root.addSubview(tintView)
        contentView = root
    }

    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }

    func style(tint: NSColor, dim: Double, blur: Double, frame newFrame: NSRect) {
        if frame != newFrame { setFrame(newFrame, display: false) }
        tintView.layer?.backgroundColor = tint.withAlphaComponent(dim).cgColor
        blurView.alphaValue = blur
        blurView.isHidden = blur <= 0.01
    }
}

final class Dimmer: NSObject {
    static let shared = Dimmer()

    private var overlays: [CGDirectDisplayID: Overlay] = [:]
    private var timer: Timer?
    private var bag = Set<AnyCancellable>()
    private var started = false
    private let settings = Settings.shared

    func start() {
        guard !started else { return }
        started = true
        let ws = NSWorkspace.shared.notificationCenter
        ws.addObserver(self, selector: #selector(refresh), name: NSWorkspace.didActivateApplicationNotification, object: nil)
        ws.addObserver(self, selector: #selector(refresh), name: NSWorkspace.activeSpaceDidChangeNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(screensChanged), name: NSApplication.didChangeScreenParametersNotification, object: nil)
        // Catches window raises/closes inside the same app.
        timer = Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { [weak self] _ in self?.refresh() }
        settings.objectWillChange
            .sink { [weak self] _ in DispatchQueue.main.async { self?.refresh() } }
            .store(in: &bag)
        refresh()
    }

    @objc private func screensChanged() {
        overlays.values.forEach { $0.orderOut(nil) }
        overlays.removeAll()
        refresh()
    }

    private func hideAll() {
        for o in overlays.values {
            if o.isVisible { o.orderOut(nil) }
            o.lastTarget = nil
        }
    }

    @objc func refresh() {
        guard settings.enabled else { hideAll(); return }

        let front = NSWorkspace.shared.frontmostApplication
        let myPID = ProcessInfo.processInfo.processIdentifier
        if front?.processIdentifier == myPID { return }   // menu bar panel is open; leave things as they are
        if let id = front?.bundleIdentifier, settings.excludedApps.contains(id) { hideAll(); return }

        let primaryHeight = NSScreen.screens.first?.frame.height ?? 0
        let infos = (CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]]) ?? []

        // Front-to-back: the first match per screen is that screen's topmost window of the active app.
        var targets: [CGDirectDisplayID: Int] = [:]
        var activeScreen: CGDirectDisplayID?

        for info in infos {
            guard let pid = info[kCGWindowOwnerPID as String] as? pid_t, pid == front?.processIdentifier,
                  let layer = info[kCGWindowLayer as String] as? Int, layer == 0,
                  let number = info[kCGWindowNumber as String] as? Int,
                  let boundsRef = info[kCGWindowBounds as String],
                  let cg = CGRect(dictionaryRepresentation: boundsRef as! CFDictionary) else { continue }
            if let alpha = info[kCGWindowAlpha as String] as? Double, alpha < 0.01 { continue }
            if cg.width < 40 || cg.height < 40 { continue }

            let cocoa = CGRect(x: cg.minX, y: primaryHeight - cg.maxY, width: cg.width, height: cg.height)
            let center = CGPoint(x: cocoa.midX, y: cocoa.midY)
            guard let screen = NSScreen.screens.first(where: { $0.frame.contains(center) })
                    ?? NSScreen.screens.first(where: { $0.frame.intersects(cocoa) }) else { continue }

            let id = screen.displayID
            if activeScreen == nil { activeScreen = id }
            if targets[id] == nil { targets[id] = number }
        }

        for screen in NSScreen.screens {
            let id = screen.displayID
            let overlay = overlays[id] ?? {
                let o = Overlay(frame: screen.frame)
                overlays[id] = o
                return o
            }()

            let skipDisplay = settings.excludedDisplays.contains(screen.localizedName)
            let skipInactive = settings.activeDisplayOnly && activeScreen != nil && id != activeScreen
            if skipDisplay || skipInactive {
                if overlay.isVisible { overlay.orderOut(nil) }
                overlay.lastTarget = nil
                continue
            }

            overlay.style(tint: settings.tintNSColor, dim: settings.dim, blur: settings.blur, frame: screen.frame)

            if let target = targets[id] {
                if overlay.lastTarget != target || !overlay.isVisible || overlay.level != .normal {
                    overlay.level = .normal
                    overlay.order(.below, relativeTo: target)
                    overlay.lastTarget = target
                }
            } else if overlay.lastTarget != -1 || !overlay.isVisible {
                // Nothing from the active app on this screen: dim the whole screen.
                overlay.level = .floating
                overlay.orderFront(nil)
                overlay.lastTarget = -1
            }
        }
    }
}
