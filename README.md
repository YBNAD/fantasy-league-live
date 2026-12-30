# Family Fantasy League

An app for a family fantasy football league, with live scoring. It is a plain web page, with no build step.

- `data.js`, `pool.js`, `stats.js`: league history, teams, every player and their stats
- `app.js`: teams, free agents, standings and moves
- `db.js`, `setup.sql`: saving and sign-in
- `score.js`: turns game stats into points under the league's rules
- `install.js`, `app.webmanifest`, `sw.js`, `icon-*.png`: installing it on a phone like an app
- `live.js`: checks for new plays every 30 seconds while games are on

Add `?week=16` to the address to replay a finished week's scores.

Live stats come from ESPN's public scoreboard feed, which is unofficial and could change. This is a personal, non-commercial project and isn't affiliated with ESPN or the NFL.
