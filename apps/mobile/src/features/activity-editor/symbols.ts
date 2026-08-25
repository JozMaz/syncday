import type { SFSymbol } from 'sf-symbols-typescript';

/**
 * Typing the catalogue as `SFSymbol` is what catches a mistyped name at build
 * time. `Icon` itself takes a plain string, because a symbol read back from the
 * database is arbitrary user data.
 */
export interface SymbolGroup {
  title: string;
  symbols: readonly SFSymbol[];
}

export const SYMBOL_GROUPS: readonly SymbolGroup[] = [
  {
    title: 'Work',
    symbols: [
      'laptopcomputer', 'desktopcomputer', 'briefcase.fill',
      'building.2.fill', 'person.2.fill', 'person.3.fill',
      'video.fill', 'phone.fill', 'envelope.fill',
      'tray.full.fill', 'calendar', 'checklist',
      'list.bullet', 'chart.bar.fill', 'chart.line.uptrend.xyaxis',
      'doc.text.fill', 'folder.fill', 'paperclip',
      'printer.fill', 'keyboard', 'terminal.fill',
      'hammer.fill', 'wrench.and.screwdriver.fill', 'ruler.fill',
      'pencil.and.outline', 'signature',
    ],
  },
  {
    title: 'Study',
    symbols: [
      'book.fill', 'books.vertical.fill', 'graduationcap.fill',
      'brain.head.profile', 'lightbulb.fill', 'magnifyingglass',
      'globe', 'character.book.closed.fill', 'text.book.closed.fill',
      'newspaper.fill', 'bookmark.fill', 'highlighter',
      'function', 'sum', 'testtube.2',
      'atom',
    ],
  },
  {
    title: 'Health',
    symbols: [
      'figure.run', 'figure.walk', 'figure.strengthtraining.traditional',
      'figure.yoga', 'figure.pool.swim', 'figure.outdoor.cycle',
      'figure.hiking', 'figure.mind.and.body', 'figure.dance',
      'figure.climbing', 'figure.rolling', 'sportscourt.fill',
      'dumbbell.fill', 'heart.fill', 'bolt.heart.fill',
      'lungs.fill', 'stethoscope', 'pills.fill',
      'cross.case.fill', 'bandage.fill', 'drop.fill',
      'bed.double.fill', 'moon.fill', 'zzz',
      'powersleep',
    ],
  },
  {
    title: 'Food',
    symbols: [
      'fork.knife', 'takeoutbag.and.cup.and.straw.fill', 'cup.and.saucer.fill',
      'mug.fill', 'carrot.fill', 'birthday.cake.fill',
      'wineglass.fill', 'waterbottle.fill', 'cart.fill',
      'basket.fill', 'refrigerator.fill', 'oven.fill',
      'frying.pan.fill', 'popcorn.fill', 'fish.fill',
    ],
  },
  {
    title: 'Home',
    symbols: [
      'house.fill', 'sofa.fill', 'bathtub.fill',
      'shower.fill', 'washer.fill', 'dryer.fill',
      'dishwasher.fill', 'lamp.desk.fill', 'sink.fill',
      'trash.fill', 'key.fill', 'lightswitch.on',
      'humidifier.fill', 'chair.fill', 'window.awning',
    ],
  },
  {
    title: 'Travel',
    symbols: [
      'car.fill', 'bus.fill', 'tram.fill',
      'airplane', 'bicycle', 'scooter',
      'ferry.fill', 'fuelpump.fill', 'map.fill',
      'location.fill', 'signpost.right.fill', 'suitcase.fill',
      'beach.umbrella.fill', 'tent.fill', 'binoculars.fill',
    ],
  },
  {
    title: 'Social',
    symbols: [
      'bubble.left.and.bubble.right.fill', 'person.crop.circle.fill', 'hand.wave.fill',
      'heart.text.square.fill', 'gift.fill', 'party.popper.fill',
      'figure.2', 'figure.and.child.holdinghands', 'hands.clap.fill',
      'theatermasks.fill',
    ],
  },
  {
    title: 'Leisure',
    symbols: [
      'gamecontroller.fill', 'music.note', 'headphones',
      'guitars.fill', 'pianokeys', 'mic.fill',
      'camera.fill', 'photo.fill', 'film.fill',
      'tv.fill', 'paintbrush.fill', 'paintpalette.fill',
      'scissors', 'puzzlepiece.fill', 'dice.fill',
      'trophy.fill',
    ],
  },
  {
    title: 'Money',
    symbols: [
      'creditcard.fill', 'banknote.fill', 'wallet.pass.fill',
      'chart.pie.fill', 'building.columns.fill', 'doc.plaintext.fill',
      'archivebox.fill', 'shippingbox.fill', 'tag.fill',
      'percent',
    ],
  },
  {
    title: 'Nature',
    symbols: [
      'leaf.fill', 'tree.fill', 'sun.max.fill',
      'cloud.fill', 'cloud.rain.fill', 'snowflake',
      'wind', 'flame.fill', 'pawprint.fill',
      'dog.fill', 'cat.fill', 'bird.fill',
      'ladybug.fill', 'camera.macro', 'mountain.2.fill',
    ],
  },
  {
    title: 'Other',
    symbols: [
      'star.fill', 'flag.fill', 'bell.fill',
      'clock.fill', 'hourglass', 'timer',
      'target', 'sparkles', 'bolt.fill',
      'pause.circle.fill', 'checkmark.seal.fill', 'questionmark',
      'ellipsis', 'circle.fill',
    ],
  },
];

export const ALL_SYMBOLS: readonly SFSymbol[] = SYMBOL_GROUPS.flatMap((group) => group.symbols);

export const DEFAULT_SYMBOL: SFSymbol = 'star.fill';
