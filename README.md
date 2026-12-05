# Tunnelvision

<p align="center">
  <img src="Resources/logo.png" alt="Tunnelvision Logo" width="128" />
</p>

A macOS menu bar app that helps you focus by dimming everything except your active window. Create tunnel vision—literally.

![Tunnelvision Screenshot](screenshot.jpg)

## Features

- **Smart Dimming**: Automatically dims background windows and screens while keeping your active window bright
- **Customizable Effects**: Adjust dimming intensity, blur strength, and tint color to your preference
- **Built-in Presets**: Choose from Flow (heavy dim + blur), Relax (light dim, cool tint), or Warm (soft, warm tint)
- **Custom Presets**: Save your own combinations for different tasks or times of day
- **Multi-Display Support**: Works seamlessly across multiple monitors
- **Display Control**: Dim all displays or just the active one; exclude specific displays entirely
- **App Exceptions**: Keep certain apps always bright (useful for reference materials, chat apps, etc.)
- **Menu Bar Integration**: Lives quietly in your menu bar with no Dock icon
- **Launch at Login**: Optional auto-start when you log in

## Requirements

- macOS 14.0 (Sonoma) or later

## Installation

Head to Releases for more info.

## Usage

### Basic Operation

1. Launch Tunnelvision—a viewfinder icon appears in your menu bar
2. Click the icon to open the settings panel
3. Toggle the **Enabled** switch to activate dimming
4. The active window stays bright; everything else dims automatically

### Presets

**Built-in Presets:**
- **Flow**: Heavy dimming (85%) + blur (60%)—ideal for deep focus work
- **Relax**: Light dimming (35%), cool blue tint—easy on the eyes for reading
- **Warm**: Medium dimming (55%), warm orange tint—comfortable for evening work

**Creating Custom Presets:**
1. Adjust the dimming, blur, and tint sliders to your liking
2. Click **Save as Preset…**
3. Name your preset and save it for later use

### Display Options

- **All displays**: Dims all connected monitors
- **Active display only**: Only dims the display with your active window
- **Exclude specific displays**: Toggle individual displays to leave them untouched (useful for dashboards or monitoring screens)

### App Exceptions

Add apps to the "Always bright" list to disable dimming when they're active. Perfect for:
- Video players or streaming apps
- Communication apps you want to keep visible
- Reference materials or documentation browsers

Click **Add App…** and select from your running applications.

### Launch at Login

Enable **Launch at login** in the settings to have Tunnelvision start automatically when you log in.

## How It Works

Tunnelvision creates transparent overlay windows that sit just below your active window on each display. These overlays apply a tinted layer with configurable opacity and blur effects. The app:

- Monitors window focus changes in real-time
- Repositions overlays to stay below the active window
- Adapts to screen configuration changes
- Respects excluded apps and displays
- Uses efficient polling (10Hz) to catch window state changes

## Development

### Project Structure

```
Tunnelvision/
├── Sources/Tunnelvision/
│   ├── TunnelvisionApp.swift  # Main app entry point
│   ├── MenuView.swift          # Menu bar UI and settings
│   ├── Settings.swift          # Settings model and presets
│   ├── Dimmer.swift            # Core dimming logic and overlays
│   └── LogoView.swift          # App logo view
├── Resources/
│   └── AppIcon.iconset/        # App icon assets
├── Package.swift               # Swift package definition
├── build.sh                    # Build script
└── make_dmg.sh                 # DMG creation script
```

## Technical Details

- **Language**: Swift + SwiftUI
- **Minimum macOS**: 14.0 (Sonoma)
- **Architecture**: Menu bar app (`.accessory` activation policy, no Dock icon)
- **Window Management**: Uses `CGWindowListCopyWindowInfo` to track window hierarchy
- **Persistence**: Settings stored in `UserDefaults`
- **UI Framework**: SwiftUI with AppKit integration

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## Demo

https://github.com/user-attachments/assets/demo-video.mp4

<video src="demo-video.mp4" controls>
  Your browser does not support the video tag.
</video>
