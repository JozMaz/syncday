// swift-tools-version: 6.2

import PackageDescription

// macOS is listed only so `swift test` can run on the host without a simulator.
let package = Package(
    name: "DayoData",
    platforms: [.iOS(.v26), .macOS(.v26)],
    products: [
        .library(name: "DayoData", targets: ["DayoData"]),
    ],
    dependencies: [
        .package(path: "../DayoCore"),
        .package(url: "https://github.com/groue/GRDB.swift.git", from: "7.11.0"),
    ],
    targets: [
        .target(
            name: "DayoData",
            dependencies: ["DayoCore", .product(name: "GRDB", package: "GRDB.swift")]
        ),
        .testTarget(name: "DayoDataTests", dependencies: ["DayoData"]),
    ]
)
