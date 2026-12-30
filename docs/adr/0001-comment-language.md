# 1. Telling a comment's language ourselves

**Context.** Each comment should be read by a voice for its language. Comments are a
few words long, and the first real LIVE was in Haitian Creole. The small detection
libraries we know of guess badly on a few words or leave Creole out, and the browser's
own detector is in Chrome only.

**Choice.** `src/features/reader/language.js` answers from the writing system, or from
lists of everyday words, and answers nothing when it isn't clear; the usual voice reads
then. No dependency.

**Why.** A wrong voice is worse than the usual one, and the lists are easy to extend.
A language with no list (in the Latin alphabet) is read by the usual voice.
