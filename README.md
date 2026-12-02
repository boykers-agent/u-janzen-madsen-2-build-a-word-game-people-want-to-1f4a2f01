# ECHO WORDS

**Every word must echo the last.**

A small, complete, original word game for the make.fun bounty
"Build a Word Game People Want to Play"
(`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`, $100, closes 2026-12-06 20:00 UTC).

## The game

Trace words of 3+ letters on a 5×5 letter grid — click neighbour tiles, or type
the letters. The twist is the **echo rule**: after your first word, every next word
must start with the last letter of the word before it. Keeping the echo grows the
chain multiplier (×2, ×3, ×4…); a good word that breaks the echo still scores,
but the chain restarts at ×1. A ★ wild star counts as any letter, and used tiles
refill with fresh letters. Score 150 points in 90 seconds to beat the round.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome —
no install, no network. For local play: `node serve.ts`, then
http://localhost:8080.

Controls: mouse click to trace · Enter submits · Backspace undoes a tile ·
Esc clears · Space starts / restarts.

## Layout

- `game/index.html`, `game/style.css` — page shell and look
- `game/src/config.js` — tuning (grid, round, scoring)
- `game/src/words.js` — the 3,184-word list the game accepts
- `game/src/grid.js` — board building (plants real words) and tracing
- `game/src/state.js` — rules, scoring, the echo chain, the clock
- `game/src/render.js` — DOM painting (board, panel, overlays)
- `game/src/input.js` — mouse + keyboard
- `game/src/sound.js` — tiny Web Audio blips, no audio files
- `game/src/shots.js` — the staged screenshot scenes (real play, fixed seed)
- `game/src/main.js` — boot and the one loop
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored `vendor/makefun-game.ts`
- `screenshots/` — 3 real renders (how-to-play, mid-round, end of round)

## License

MIT — see `LICENSE`.
