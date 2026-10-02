import Foundation

/// The icons offered for activities and habits, in the groups the picker shows.
struct SymbolGroup: Hashable {
    let title: String
    let symbols: [String]
}

enum SymbolCatalogue {
    static let groups: [SymbolGroup] = [
        SymbolGroup(title: "Work", symbols: [
            "laptopcomputer", "desktopcomputer", "briefcase.fill", "building.2.fill", "person.2.fill", "person.3.fill",
            "video.fill", "phone.fill", "envelope.fill", "tray.full.fill", "calendar", "checklist", "list.bullet",
            "chart.bar.fill", "chart.line.uptrend.xyaxis", "doc.text.fill", "folder.fill", "paperclip", "printer.fill",
            "keyboard", "terminal.fill", "hammer.fill", "wrench.and.screwdriver.fill", "ruler.fill",
            "pencil.and.outline", "signature",
        ]),
        SymbolGroup(title: "Study", symbols: [
            "book.fill", "books.vertical.fill", "graduationcap.fill", "brain.head.profile", "lightbulb.fill",
            "magnifyingglass", "globe", "character.book.closed.fill", "text.book.closed.fill", "newspaper.fill",
            "bookmark.fill", "highlighter", "function", "sum", "testtube.2", "atom",
        ]),
        SymbolGroup(title: "Health", symbols: [
            "figure.run", "figure.walk", "figure.strengthtraining.traditional", "figure.yoga", "figure.pool.swim",
            "figure.outdoor.cycle", "figure.hiking", "figure.mind.and.body", "figure.dance", "figure.climbing",
            "figure.rolling", "sportscourt.fill", "dumbbell.fill", "heart.fill", "bolt.heart.fill", "lungs.fill",
            "stethoscope", "pills.fill", "cross.case.fill", "bandage.fill", "drop.fill", "bed.double.fill", "moon.fill",
            "zzz", "powersleep",
        ]),
        SymbolGroup(title: "Food", symbols: [
            "fork.knife", "takeoutbag.and.cup.and.straw.fill", "cup.and.saucer.fill", "mug.fill", "carrot.fill",
            "birthday.cake.fill", "wineglass.fill", "waterbottle.fill", "cart.fill", "basket.fill", "refrigerator.fill",
            "oven.fill", "frying.pan.fill", "popcorn.fill", "fish.fill",
        ]),
        SymbolGroup(title: "Home", symbols: [
            "house.fill", "sofa.fill", "bathtub.fill", "shower.fill", "washer.fill", "dryer.fill", "dishwasher.fill",
            "lamp.desk.fill", "sink.fill", "trash.fill", "key.fill", "lightswitch.on", "humidifier.fill", "chair.fill",
            "window.awning",
        ]),
        SymbolGroup(title: "Travel", symbols: [
            "car.fill", "bus.fill", "tram.fill", "airplane", "bicycle", "scooter", "ferry.fill", "fuelpump.fill",
            "map.fill", "location.fill", "signpost.right.fill", "suitcase.fill", "beach.umbrella.fill", "tent.fill",
            "binoculars.fill",
        ]),
        SymbolGroup(title: "Social", symbols: [
            "bubble.left.and.bubble.right.fill", "person.crop.circle.fill", "hand.wave.fill", "heart.text.square.fill",
            "gift.fill", "party.popper.fill", "figure.2", "figure.and.child.holdinghands", "hands.clap.fill",
            "theatermasks.fill",
        ]),
        SymbolGroup(title: "Leisure", symbols: [
            "gamecontroller.fill", "music.note", "headphones", "guitars.fill", "pianokeys", "mic.fill", "camera.fill",
            "photo.fill", "film.fill", "tv.fill", "paintbrush.fill", "paintpalette.fill", "scissors",
            "puzzlepiece.fill", "dice.fill", "trophy.fill",
        ]),
        SymbolGroup(title: "Money", symbols: [
            "creditcard.fill", "banknote.fill", "wallet.pass.fill", "chart.pie.fill", "building.columns.fill",
            "doc.plaintext.fill", "archivebox.fill", "shippingbox.fill", "tag.fill", "percent",
        ]),
        SymbolGroup(title: "Nature", symbols: [
            "leaf.fill", "tree.fill", "sun.max.fill", "cloud.fill", "cloud.rain.fill", "snowflake", "wind",
            "flame.fill", "pawprint.fill", "dog.fill", "cat.fill", "bird.fill", "ladybug.fill", "camera.macro",
            "mountain.2.fill",
        ]),
        SymbolGroup(title: "Other", symbols: [
            "star.fill", "flag.fill", "bell.fill", "clock.fill", "hourglass", "timer", "target", "sparkles",
            "bolt.fill", "pause.circle.fill", "checkmark.seal.fill", "questionmark", "ellipsis", "circle.fill",
        ]),
    ]

    /// Groups narrowed to the symbols matching every word typed, reading a
    /// name's dots as spaces so "figure.run" matches "run". A group whose own
    /// title matches stays whole.
    static func filtered(by query: String) -> [SymbolGroup] {
        let terms = query.lowercased().split(whereSeparator: \.isWhitespace).map(String.init)
        guard !terms.isEmpty else { return groups }
        return groups.compactMap { group in
            if terms.allSatisfy(group.title.lowercased().contains) { return group }
            let symbols = group.symbols.filter { symbol in
                let words = symbol.replacingOccurrences(of: ".", with: " ")
                return terms.allSatisfy(words.contains)
            }
            return symbols.isEmpty ? nil : SymbolGroup(title: group.title, symbols: symbols)
        }
    }
}
