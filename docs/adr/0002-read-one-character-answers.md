# 2. Reading one-character answers

**Context.** The "Shortest comment read" setting defaulted to 2 characters, so a
comment of just `1` or `7` (an answer to a poll or a number game) was skipped as
"Too short". Settings are kept whole in the browser's localStorage, so every
browser that has opened Pulse already holds the old default of 2.

**Choice.** The default is now 1 character. The saved settings carry a version: when
older settings with 2 characters are loaded, they move to 1. Any other number (such
as 0 or 5) was chosen by the person and stays. Once saved at version 2, a later
choice of 2 stays too.

**Why.** Raising the setting still skips short comments for anyone who wants that,
but by default a viewer's one-character answer is heard, both on new browsers and on
those that used Pulse before. Adding the version keeps the migration from undoing a
deliberate choice on every visit.
