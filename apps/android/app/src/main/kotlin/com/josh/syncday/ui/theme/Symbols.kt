package com.josh.syncday.ui.theme

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Article
import androidx.compose.material.icons.automirrored.rounded.DirectionsBike
import androidx.compose.material.icons.automirrored.rounded.DirectionsRun
import androidx.compose.material.icons.automirrored.rounded.DirectionsWalk
import androidx.compose.material.icons.automirrored.rounded.FormatListBulleted
import androidx.compose.material.icons.automirrored.rounded.LibraryBooks
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.automirrored.rounded.TrendingUp
import androidx.compose.material.icons.rounded.*
import androidx.compose.ui.graphics.vector.ImageVector

/**
 * Activity and habit icons are stored as SF Symbols names, the way the iPhone
 * app saves them; these are their Android counterparts. New icons picked here
 * are saved under the same names, so the iPhone shows them too.
 */
/** Built one at a time, on demand: making all of them at once would hold up the first frame. */
private fun buildIcon(name: String): ImageVector? = when (name) {
    "laptopcomputer" -> Icons.Rounded.Laptop
    "desktopcomputer" -> Icons.Rounded.DesktopWindows
    "briefcase.fill" -> Icons.Rounded.Work
    "building.2.fill" -> Icons.Rounded.Apartment
    "person.fill" -> Icons.Rounded.Person
    "person.2.fill" -> Icons.Rounded.People
    "person.3.fill" -> Icons.Rounded.Groups
    "video.fill" -> Icons.Rounded.Videocam
    "phone.fill" -> Icons.Rounded.Phone
    "envelope.fill" -> Icons.Rounded.Email
    "tray.full.fill" -> Icons.Rounded.Inbox
    "calendar" -> Icons.Rounded.CalendarMonth
    "checklist" -> Icons.Rounded.Checklist
    "list.bullet" -> Icons.AutoMirrored.Rounded.FormatListBulleted
    "chart.bar.fill" -> Icons.Rounded.BarChart
    "chart.line.uptrend.xyaxis" -> Icons.AutoMirrored.Rounded.TrendingUp
    "doc.text.fill" -> Icons.Rounded.Description
    "folder.fill" -> Icons.Rounded.Folder
    "paperclip" -> Icons.Rounded.AttachFile
    "printer.fill" -> Icons.Rounded.Print
    "keyboard" -> Icons.Rounded.Keyboard
    "terminal.fill" -> Icons.Rounded.Terminal
    "hammer.fill" -> Icons.Rounded.Handyman
    "wrench.and.screwdriver.fill" -> Icons.Rounded.Build
    "ruler.fill" -> Icons.Rounded.Straighten
    "pencil.and.outline" -> Icons.Rounded.Edit
    "signature" -> Icons.Rounded.Draw
    "book.fill" -> Icons.AutoMirrored.Rounded.MenuBook
    "books.vertical.fill" -> Icons.AutoMirrored.Rounded.LibraryBooks
    "graduationcap.fill" -> Icons.Rounded.School
    "brain.head.profile" -> Icons.Rounded.Psychology
    "lightbulb.fill" -> Icons.Rounded.Lightbulb
    "magnifyingglass" -> Icons.Rounded.Search
    "globe" -> Icons.Rounded.Public
    "character.book.closed.fill" -> Icons.Rounded.Translate
    "text.book.closed.fill" -> Icons.Rounded.Book
    "newspaper.fill" -> Icons.Rounded.Newspaper
    "bookmark.fill" -> Icons.Rounded.Bookmark
    "highlighter" -> Icons.Rounded.BorderColor
    "function" -> Icons.Rounded.Functions
    "sum" -> Icons.Rounded.Calculate
    "testtube.2" -> Icons.Rounded.Science
    "atom" -> Icons.Rounded.Biotech
    "figure.run" -> Icons.AutoMirrored.Rounded.DirectionsRun
    "figure.walk" -> Icons.AutoMirrored.Rounded.DirectionsWalk
    "figure.strengthtraining.traditional" -> Icons.Rounded.FitnessCenter
    "figure.yoga" -> Icons.Rounded.SelfImprovement
    "figure.pool.swim" -> Icons.Rounded.Pool
    "figure.outdoor.cycle" -> Icons.AutoMirrored.Rounded.DirectionsBike
    "figure.hiking" -> Icons.Rounded.Hiking
    "figure.mind.and.body" -> Icons.Rounded.Spa
    "figure.dance" -> Icons.Rounded.Nightlife
    "figure.climbing" -> Icons.Rounded.Terrain
    "figure.rolling" -> Icons.Rounded.Accessible
    "figure.flexibility" -> Icons.Rounded.SportsGymnastics
    "figure.2" -> Icons.Rounded.PeopleAlt
    "figure.and.child.holdinghands" -> Icons.Rounded.FamilyRestroom
    "figure.2.and.child.holdinghands" -> Icons.Rounded.FamilyRestroom
    "sportscourt.fill" -> Icons.Rounded.SportsBasketball
    "dumbbell.fill" -> Icons.Rounded.FitnessCenter
    "heart.fill" -> Icons.Rounded.Favorite
    "bolt.heart.fill" -> Icons.Rounded.MonitorHeart
    "lungs.fill" -> Icons.Rounded.Air
    "stethoscope" -> Icons.Rounded.MedicalServices
    "pills.fill" -> Icons.Rounded.Medication
    "cross.case.fill" -> Icons.Rounded.LocalHospital
    "bandage.fill" -> Icons.Rounded.Healing
    "drop.fill" -> Icons.Rounded.WaterDrop
    "bed.double.fill" -> Icons.Rounded.Bed
    "moon.fill" -> Icons.Rounded.Bedtime
    "zzz" -> Icons.Rounded.Snooze
    "powersleep" -> Icons.Rounded.NightsStay
    "fork.knife" -> Icons.Rounded.Restaurant
    "takeoutbag.and.cup.and.straw.fill" -> Icons.Rounded.DinnerDining
    "cup.and.saucer.fill" -> Icons.Rounded.FreeBreakfast
    "mug.fill" -> Icons.Rounded.LocalCafe
    "carrot.fill" -> Icons.Rounded.Grass
    "birthday.cake.fill" -> Icons.Rounded.Cake
    "wineglass.fill" -> Icons.Rounded.WineBar
    "waterbottle.fill" -> Icons.Rounded.LocalDrink
    "cart.fill" -> Icons.Rounded.ShoppingCart
    "basket.fill" -> Icons.Rounded.ShoppingBasket
    "refrigerator.fill" -> Icons.Rounded.Kitchen
    "oven.fill" -> Icons.Rounded.Microwave
    "frying.pan.fill" -> Icons.Rounded.SoupKitchen
    "popcorn.fill" -> Icons.Rounded.LocalMovies
    "fish.fill" -> Icons.Rounded.SetMeal
    "house.fill" -> Icons.Rounded.Home
    "sofa.fill" -> Icons.Rounded.Weekend
    "bathtub.fill" -> Icons.Rounded.Bathtub
    "shower.fill" -> Icons.Rounded.Shower
    "washer.fill" -> Icons.Rounded.LocalLaundryService
    "dryer.fill" -> Icons.Rounded.DryCleaning
    "dishwasher.fill" -> Icons.Rounded.Wash
    "lamp.desk.fill" -> Icons.Rounded.Light
    "sink.fill" -> Icons.Rounded.Plumbing
    "trash.fill" -> Icons.Rounded.Delete
    "key.fill" -> Icons.Rounded.Key
    "lightswitch.on" -> Icons.Rounded.ToggleOn
    "humidifier.fill" -> Icons.Rounded.Thermostat
    "chair.fill" -> Icons.Rounded.Chair
    "window.awning" -> Icons.Rounded.Storefront
    "car.fill" -> Icons.Rounded.DirectionsCar
    "bus.fill" -> Icons.Rounded.DirectionsBus
    "tram.fill" -> Icons.Rounded.Tram
    "airplane" -> Icons.Rounded.Flight
    "bicycle" -> Icons.Rounded.PedalBike
    "scooter" -> Icons.Rounded.ElectricScooter
    "ferry.fill" -> Icons.Rounded.DirectionsBoat
    "fuelpump.fill" -> Icons.Rounded.LocalGasStation
    "map.fill" -> Icons.Rounded.Map
    "location.fill" -> Icons.Rounded.Place
    "signpost.right.fill" -> Icons.Rounded.Signpost
    "suitcase.fill" -> Icons.Rounded.Luggage
    "beach.umbrella.fill" -> Icons.Rounded.BeachAccess
    "tent.fill" -> Icons.Rounded.Festival
    "binoculars.fill" -> Icons.Rounded.TravelExplore
    "bubble.left.and.bubble.right.fill" -> Icons.Rounded.Forum
    "person.crop.circle.fill" -> Icons.Rounded.AccountCircle
    "hand.wave.fill" -> Icons.Rounded.WavingHand
    "heart.text.square.fill" -> Icons.Rounded.VolunteerActivism
    "gift.fill" -> Icons.Rounded.CardGiftcard
    "party.popper.fill" -> Icons.Rounded.Celebration
    "hands.clap.fill" -> Icons.Rounded.EmojiPeople
    "theatermasks.fill" -> Icons.Rounded.TheaterComedy
    "gamecontroller.fill" -> Icons.Rounded.SportsEsports
    "music.note" -> Icons.Rounded.MusicNote
    "headphones" -> Icons.Rounded.Headphones
    "guitars.fill" -> Icons.Rounded.QueueMusic
    "pianokeys" -> Icons.Rounded.Piano
    "mic.fill" -> Icons.Rounded.Mic
    "camera.fill" -> Icons.Rounded.PhotoCamera
    "photo.fill" -> Icons.Rounded.Image
    "film.fill" -> Icons.Rounded.Movie
    "tv.fill" -> Icons.Rounded.Tv
    "paintbrush.fill" -> Icons.Rounded.Brush
    "paintpalette.fill" -> Icons.Rounded.Palette
    "scissors" -> Icons.Rounded.ContentCut
    "puzzlepiece.fill" -> Icons.Rounded.Extension
    "dice.fill" -> Icons.Rounded.Casino
    "trophy.fill" -> Icons.Rounded.EmojiEvents
    "creditcard.fill" -> Icons.Rounded.CreditCard
    "banknote.fill" -> Icons.Rounded.Payments
    "wallet.pass.fill" -> Icons.Rounded.Wallet
    "chart.pie.fill" -> Icons.Rounded.PieChart
    "building.columns.fill" -> Icons.Rounded.AccountBalance
    "doc.plaintext.fill" -> Icons.AutoMirrored.Rounded.Article
    "archivebox.fill" -> Icons.Rounded.Archive
    "shippingbox.fill" -> Icons.Rounded.Inventory
    "tag.fill" -> Icons.Rounded.LocalOffer
    "percent" -> Icons.Rounded.Percent
    "leaf.fill" -> Icons.Rounded.Eco
    "tree.fill" -> Icons.Rounded.Park
    "sun.max.fill" -> Icons.Rounded.WbSunny
    "cloud.fill" -> Icons.Rounded.Cloud
    "cloud.rain.fill" -> Icons.Rounded.Umbrella
    "snowflake" -> Icons.Rounded.AcUnit
    "wind" -> Icons.Rounded.Air
    "flame.fill" -> Icons.Rounded.LocalFireDepartment
    "pawprint.fill" -> Icons.Rounded.Pets
    "dog.fill" -> Icons.Rounded.Pets
    "cat.fill" -> Icons.Rounded.Pets
    "bird.fill" -> Icons.Rounded.FlutterDash
    "ladybug.fill" -> Icons.Rounded.BugReport
    "camera.macro" -> Icons.Rounded.LocalFlorist
    "mountain.2.fill" -> Icons.Rounded.Landscape
    "star.fill" -> Icons.Rounded.Star
    "flag.fill" -> Icons.Rounded.Flag
    "bell.fill" -> Icons.Rounded.Notifications
    "clock.fill" -> Icons.Rounded.Schedule
    "hourglass" -> Icons.Rounded.HourglassBottom
    "timer" -> Icons.Rounded.Timer
    "target" -> Icons.Rounded.Adjust
    "sparkles" -> Icons.Rounded.AutoAwesome
    "bolt.fill" -> Icons.Rounded.Bolt
    "pause.circle.fill" -> Icons.Rounded.PauseCircle
    "checkmark.seal.fill" -> Icons.Rounded.Verified
    "questionmark" -> Icons.Rounded.QuestionMark
    "ellipsis" -> Icons.Rounded.MoreHoriz
    "circle.fill" -> Icons.Rounded.Circle
    else -> null
}

private val built = HashMap<String, ImageVector>()

/** Every stored icon name this app can draw. */
val symbolNames: Set<String> = setOf("laptopcomputer", "desktopcomputer", "briefcase.fill", "building.2.fill", "person.fill", "person.2.fill", "person.3.fill", "video.fill", "phone.fill", "envelope.fill", "tray.full.fill", "calendar", "checklist", "list.bullet", "chart.bar.fill", "chart.line.uptrend.xyaxis", "doc.text.fill", "folder.fill", "paperclip", "printer.fill", "keyboard", "terminal.fill", "hammer.fill", "wrench.and.screwdriver.fill", "ruler.fill", "pencil.and.outline", "signature", "book.fill", "books.vertical.fill", "graduationcap.fill", "brain.head.profile", "lightbulb.fill", "magnifyingglass", "globe", "character.book.closed.fill", "text.book.closed.fill", "newspaper.fill", "bookmark.fill", "highlighter", "function", "sum", "testtube.2", "atom", "figure.run", "figure.walk", "figure.strengthtraining.traditional", "figure.yoga", "figure.pool.swim", "figure.outdoor.cycle", "figure.hiking", "figure.mind.and.body", "figure.dance", "figure.climbing", "figure.rolling", "figure.flexibility", "figure.2", "figure.and.child.holdinghands", "figure.2.and.child.holdinghands", "sportscourt.fill", "dumbbell.fill", "heart.fill", "bolt.heart.fill", "lungs.fill", "stethoscope", "pills.fill", "cross.case.fill", "bandage.fill", "drop.fill", "bed.double.fill", "moon.fill", "zzz", "powersleep", "fork.knife", "takeoutbag.and.cup.and.straw.fill", "cup.and.saucer.fill", "mug.fill", "carrot.fill", "birthday.cake.fill", "wineglass.fill", "waterbottle.fill", "cart.fill", "basket.fill", "refrigerator.fill", "oven.fill", "frying.pan.fill", "popcorn.fill", "fish.fill", "house.fill", "sofa.fill", "bathtub.fill", "shower.fill", "washer.fill", "dryer.fill", "dishwasher.fill", "lamp.desk.fill", "sink.fill", "trash.fill", "key.fill", "lightswitch.on", "humidifier.fill", "chair.fill", "window.awning", "car.fill", "bus.fill", "tram.fill", "airplane", "bicycle", "scooter", "ferry.fill", "fuelpump.fill", "map.fill", "location.fill", "signpost.right.fill", "suitcase.fill", "beach.umbrella.fill", "tent.fill", "binoculars.fill", "bubble.left.and.bubble.right.fill", "person.crop.circle.fill", "hand.wave.fill", "heart.text.square.fill", "gift.fill", "party.popper.fill", "hands.clap.fill", "theatermasks.fill", "gamecontroller.fill", "music.note", "headphones", "guitars.fill", "pianokeys", "mic.fill", "camera.fill", "photo.fill", "film.fill", "tv.fill", "paintbrush.fill", "paintpalette.fill", "scissors", "puzzlepiece.fill", "dice.fill", "trophy.fill", "creditcard.fill", "banknote.fill", "wallet.pass.fill", "chart.pie.fill", "building.columns.fill", "doc.plaintext.fill", "archivebox.fill", "shippingbox.fill", "tag.fill", "percent", "leaf.fill", "tree.fill", "sun.max.fill", "cloud.fill", "cloud.rain.fill", "snowflake", "wind", "flame.fill", "pawprint.fill", "dog.fill", "cat.fill", "bird.fill", "ladybug.fill", "camera.macro", "mountain.2.fill", "star.fill", "flag.fill", "bell.fill", "clock.fill", "hourglass", "timer", "target", "sparkles", "bolt.fill", "pause.circle.fill", "checkmark.seal.fill", "questionmark", "ellipsis", "circle.fill")

/** A stored icon name drawn on Android; one this app does not know yet shows as a star. */
fun symbolIcon(name: String?): ImageVector =
    name?.let { key -> built[key] ?: buildIcon(key)?.also { built[key] = it } } ?: Icons.Rounded.Star

/** The picker's shelves, in the iPhone's order. */
val symbolShelves: List<Pair<String, List<String>>> = listOf(
    "work" to listOf("laptopcomputer", "desktopcomputer", "briefcase.fill", "building.2.fill", "person.2.fill", "person.3.fill", "video.fill", "phone.fill", "envelope.fill", "tray.full.fill", "calendar", "checklist", "list.bullet", "chart.bar.fill", "chart.line.uptrend.xyaxis", "doc.text.fill", "folder.fill", "paperclip", "printer.fill", "keyboard", "terminal.fill", "hammer.fill", "wrench.and.screwdriver.fill", "ruler.fill", "pencil.and.outline", "signature"),
    "study" to listOf("book.fill", "books.vertical.fill", "graduationcap.fill", "brain.head.profile", "lightbulb.fill", "magnifyingglass", "globe", "character.book.closed.fill", "text.book.closed.fill", "newspaper.fill", "bookmark.fill", "highlighter", "function", "sum", "testtube.2", "atom"),
    "health" to listOf("figure.run", "figure.walk", "figure.strengthtraining.traditional", "figure.yoga", "figure.pool.swim", "figure.outdoor.cycle", "figure.hiking", "figure.mind.and.body", "figure.dance", "figure.climbing", "figure.rolling", "sportscourt.fill", "dumbbell.fill", "heart.fill", "bolt.heart.fill", "lungs.fill", "stethoscope", "pills.fill", "cross.case.fill", "bandage.fill", "drop.fill", "bed.double.fill", "moon.fill", "zzz", "powersleep"),
    "food" to listOf("fork.knife", "takeoutbag.and.cup.and.straw.fill", "cup.and.saucer.fill", "mug.fill", "carrot.fill", "birthday.cake.fill", "wineglass.fill", "waterbottle.fill", "cart.fill", "basket.fill", "refrigerator.fill", "oven.fill", "frying.pan.fill", "popcorn.fill", "fish.fill"),
    "home" to listOf("house.fill", "sofa.fill", "bathtub.fill", "shower.fill", "washer.fill", "dryer.fill", "dishwasher.fill", "lamp.desk.fill", "sink.fill", "trash.fill", "key.fill", "lightswitch.on", "humidifier.fill", "chair.fill", "window.awning"),
    "travel" to listOf("car.fill", "bus.fill", "tram.fill", "airplane", "bicycle", "scooter", "ferry.fill", "fuelpump.fill", "map.fill", "location.fill", "signpost.right.fill", "suitcase.fill", "beach.umbrella.fill", "tent.fill", "binoculars.fill"),
    "social" to listOf("bubble.left.and.bubble.right.fill", "person.crop.circle.fill", "hand.wave.fill", "heart.text.square.fill", "gift.fill", "party.popper.fill", "figure.2", "figure.and.child.holdinghands", "hands.clap.fill", "theatermasks.fill"),
    "leisure" to listOf("gamecontroller.fill", "music.note", "headphones", "guitars.fill", "pianokeys", "mic.fill", "camera.fill", "photo.fill", "film.fill", "tv.fill", "paintbrush.fill", "paintpalette.fill", "scissors", "puzzlepiece.fill", "dice.fill", "trophy.fill"),
    "money" to listOf("creditcard.fill", "banknote.fill", "wallet.pass.fill", "chart.pie.fill", "building.columns.fill", "doc.plaintext.fill", "archivebox.fill", "shippingbox.fill", "tag.fill", "percent"),
    "nature" to listOf("leaf.fill", "tree.fill", "sun.max.fill", "cloud.fill", "cloud.rain.fill", "snowflake", "wind", "flame.fill", "pawprint.fill", "dog.fill", "cat.fill", "bird.fill", "ladybug.fill", "camera.macro", "mountain.2.fill"),
    "other" to listOf("star.fill", "flag.fill", "bell.fill", "clock.fill", "hourglass", "timer", "target", "sparkles", "bolt.fill", "pause.circle.fill", "checkmark.seal.fill", "questionmark", "ellipsis", "circle.fill"),
)
