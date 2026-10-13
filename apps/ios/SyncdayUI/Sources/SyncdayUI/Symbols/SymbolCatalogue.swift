/// A named shelf of SF Symbols in the icon picker.
public struct SymbolGroup: Hashable, Sendable {
    public let title: String
    public let symbols: [String]

    public init(title: String, symbols: [String]) {
        self.title = title
        self.symbols = symbols
    }
}

/// The icons an activity can wear, grouped the way people look for them. The
/// tests check every name against the system catalogue, since a stored symbol
/// is a plain string and a typo would only show up as a blank tile.
public enum SymbolCatalogue {
    public static let defaultSymbol = "star.fill"

    public static let groups: [SymbolGroup] = [
        SymbolGroup(title: String(localized: "Work", comment: "A shelf of icons in the icon picker"), symbols: [
            "laptopcomputer", "desktopcomputer", "briefcase.fill",
            "building.2.fill", "person.2.fill", "person.3.fill",
            "video.fill", "phone.fill", "envelope.fill",
            "tray.full.fill", "calendar", "checklist",
            "list.bullet", "chart.bar.fill", "chart.line.uptrend.xyaxis",
            "doc.text.fill", "folder.fill", "paperclip",
            "printer.fill", "keyboard", "terminal.fill",
            "hammer.fill", "wrench.and.screwdriver.fill", "ruler.fill",
            "pencil.and.outline", "signature",
        ]),
        SymbolGroup(title: String(localized: "Study", comment: "A shelf of icons in the icon picker"), symbols: [
            "book.fill", "books.vertical.fill", "graduationcap.fill",
            "brain.head.profile", "lightbulb.fill", "magnifyingglass",
            "globe", "character.book.closed.fill", "text.book.closed.fill",
            "newspaper.fill", "bookmark.fill", "highlighter",
            "function", "sum", "testtube.2",
            "atom",
        ]),
        SymbolGroup(title: String(localized: "Health", comment: "A shelf of icons in the icon picker"), symbols: [
            "figure.run", "figure.walk", "figure.strengthtraining.traditional",
            "figure.yoga", "figure.pool.swim", "figure.outdoor.cycle",
            "figure.hiking", "figure.mind.and.body", "figure.dance",
            "figure.climbing", "figure.rolling", "sportscourt.fill",
            "dumbbell.fill", "heart.fill", "bolt.heart.fill",
            "lungs.fill", "stethoscope", "pills.fill",
            "cross.case.fill", "bandage.fill", "drop.fill",
            "bed.double.fill", "moon.fill", "zzz",
            "powersleep",
        ]),
        SymbolGroup(title: String(localized: "Food", comment: "A shelf of icons in the icon picker"), symbols: [
            "fork.knife", "takeoutbag.and.cup.and.straw.fill", "cup.and.saucer.fill",
            "mug.fill", "carrot.fill", "birthday.cake.fill",
            "wineglass.fill", "waterbottle.fill", "cart.fill",
            "basket.fill", "refrigerator.fill", "oven.fill",
            "frying.pan.fill", "popcorn.fill", "fish.fill",
        ]),
        SymbolGroup(title: String(localized: "Home", comment: "A shelf of icons in the icon picker"), symbols: [
            "house.fill", "sofa.fill", "bathtub.fill",
            "shower.fill", "washer.fill", "dryer.fill",
            "dishwasher.fill", "lamp.desk.fill", "sink.fill",
            "trash.fill", "key.fill", "lightswitch.on",
            "humidifier.fill", "chair.fill", "window.awning",
        ]),
        SymbolGroup(title: String(localized: "Travel", comment: "A shelf of icons in the icon picker"), symbols: [
            "car.fill", "bus.fill", "tram.fill",
            "airplane", "bicycle", "scooter",
            "ferry.fill", "fuelpump.fill", "map.fill",
            "location.fill", "signpost.right.fill", "suitcase.fill",
            "beach.umbrella.fill", "tent.fill", "binoculars.fill",
        ]),
        SymbolGroup(title: String(localized: "Social", comment: "A shelf of icons in the icon picker"), symbols: [
            "bubble.left.and.bubble.right.fill", "person.crop.circle.fill", "hand.wave.fill",
            "heart.text.square.fill", "gift.fill", "party.popper.fill",
            "figure.2", "figure.and.child.holdinghands", "hands.clap.fill",
            "theatermasks.fill",
        ]),
        SymbolGroup(title: String(localized: "Leisure", comment: "A shelf of icons in the icon picker"), symbols: [
            "gamecontroller.fill", "music.note", "headphones",
            "guitars.fill", "pianokeys", "mic.fill",
            "camera.fill", "photo.fill", "film.fill",
            "tv.fill", "paintbrush.fill", "paintpalette.fill",
            "scissors", "puzzlepiece.fill", "dice.fill",
            "trophy.fill",
        ]),
        SymbolGroup(title: String(localized: "Money", comment: "A shelf of icons in the icon picker"), symbols: [
            "creditcard.fill", "banknote.fill", "wallet.pass.fill",
            "chart.pie.fill", "building.columns.fill", "doc.plaintext.fill",
            "archivebox.fill", "shippingbox.fill", "tag.fill",
            "percent",
        ]),
        SymbolGroup(title: String(localized: "Nature", comment: "A shelf of icons in the icon picker"), symbols: [
            "leaf.fill", "tree.fill", "sun.max.fill",
            "cloud.fill", "cloud.rain.fill", "snowflake",
            "wind", "flame.fill", "pawprint.fill",
            "dog.fill", "cat.fill", "bird.fill",
            "ladybug.fill", "camera.macro", "mountain.2.fill",
        ]),
        SymbolGroup(title: String(localized: "Other", comment: "A shelf of icons in the icon picker"), symbols: [
            "star.fill", "flag.fill", "bell.fill",
            "clock.fill", "hourglass", "timer",
            "target", "sparkles", "bolt.fill",
            "pause.circle.fill", "checkmark.seal.fill", "questionmark",
            "ellipsis", "circle.fill",
        ]),
    ]

    public static let all: [String] = groups.flatMap(\.symbols)
}
