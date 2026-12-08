# Quote Goat

A mobile-friendly quote game. Name where a quote is from and who said it, and your mountain goat hops one ledge higher for every 20 points, from the grass to space. You pass a bee, chicken, songbird, hawk, airplane and rocket on the way up.

Play it: https://bailiew.github.io/quote-goat/

## Files

- `quotes.js`: the quotes and accepted answers, one per line
- `game.js`: rules, points, timers, fun facts and the daily level
- `board.js`: the leaderboard, groups and your own scores
- `supabase/leaderboard.sql`: the leaderboard database. The blocked words are in its `goat_words` table, not in this repo
- `world.js`: the pixel-art mountain, goat and sky
- `index.html`: page and styles

There is no build step. To run it locally: `python3 -m http.server`, then open http://localhost:8000.
Add `?day=2026-12-25` to the address to preview another day's daily.
