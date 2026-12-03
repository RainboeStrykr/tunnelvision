// swift-tools-version:5.9
import PackageDescription

let package = Package(
    name: "Tunnelvision",
    platforms: [.macOS(.v14)],
    targets: [
        .executableTarget(name: "Tunnelvision", path: "Sources/Tunnelvision")
    ]
)
