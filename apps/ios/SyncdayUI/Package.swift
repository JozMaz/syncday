// swift-tools-version: 6.2

import PackageDescription

// Shared by the app and the widget extension. macOS is listed only so
// `swift test` can run on the host without a simulator.
let package = Package(
    name: "SyncdayUI",
    platforms: [.iOS(.v26), .macOS(.v26)],
    products: [
        .library(name: "SyncdayUI", targets: ["SyncdayUI"]),
    ],
    dependencies: [
        .package(path: "../SyncdayCore"),
    ],
    targets: [
        .target(name: "SyncdayUI", dependencies: ["SyncdayCore"]),
        .testTarget(name: "SyncdayUITests", dependencies: ["SyncdayUI"]),
    ]
)
