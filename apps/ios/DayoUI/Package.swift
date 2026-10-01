// swift-tools-version: 6.2

import PackageDescription

// Shared by the app and the widget extension. macOS is listed only so
// `swift test` can run on the host without a simulator.
let package = Package(
    name: "DayoUI",
    platforms: [.iOS(.v26), .macOS(.v26)],
    products: [
        .library(name: "DayoUI", targets: ["DayoUI"]),
    ],
    dependencies: [
        .package(path: "../DayoCore"),
    ],
    targets: [
        .target(name: "DayoUI", dependencies: ["DayoCore"]),
        .testTarget(name: "DayoUITests", dependencies: ["DayoUI"]),
    ]
)
