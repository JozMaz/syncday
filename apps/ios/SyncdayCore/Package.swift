// swift-tools-version: 6.2

import PackageDescription

// macOS is listed only so `swift test` can run the logic on the host without a
// simulator; the app itself ships on iOS alone.
let package = Package(
    name: "SyncdayCore",
    platforms: [.iOS(.v26), .macOS(.v26)],
    products: [
        .library(name: "SyncdayCore", targets: ["SyncdayCore"]),
    ],
    targets: [
        .target(name: "SyncdayCore"),
        .testTarget(name: "SyncdayCoreTests", dependencies: ["SyncdayCore"]),
    ]
)
