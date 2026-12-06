# The Lantern Keeper

A point-and-click tale of one evening, one lamp, and one little boat.

Mara, apprentice keeper of a clockwork lighthouse, must light the great lamp before the
storm takes the little fishing boat outside the window. One room, one evening: click the
things that glow, talk to the cat, and work the four-step chain — drawer, music box,
lamp, door.

- Painted scene, drawn entirely with canvas gradients and shapes (no image files)
- Six hotspots, a two-object satchel, dialogue, and a four-step puzzle chain
- Synthesized WebAudio chimes only (no audio files)
- Title / play / paused / over screens; fastest finish saved in the browser

Play it: serve `game/` with any static server and open `index.html`, or run
`node serve.ts` and open http://localhost:8080.

Screenshots are staged with `?shot=start|play|lit|end&seed=1` — each one plays the real
rules forward with real clicks at real hotspot coordinates.

Built for the make.fun competition `best-point-and-click-game-20261206-2000`.
