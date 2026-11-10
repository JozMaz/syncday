/// What asking iOS for a permission came to. A no in iOS's own prompt is the
/// person's answer and is left alone; only a no from before, which iOS won't
/// ask about again, is `blocked`, worth a pointer to Settings when they next
/// reach for what needs it.
enum PermissionAnswer {
    case granted, declined, blocked
}
