# House Call Curling

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/andriseptiansss/curling-20261231/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/andriseptiansss/curling-20261231/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

Top-down curling against the CPU skip. Four ends, four stones each, hammer throws last. I kept it to one sheet and plain canvas, no build step and nothing loaded off the network.

How a throw works: aim with the mouse, hold SPACE (or the mouse button) to charge the weight, let go and the stone slides. A and D set the turn on the handle, so it curls up, down, or runs straight. While your stone is still moving, hold S or the mouse to sweep. Sweeping carries it further and straightens the curl out, and you can see the brush trail behind it. Draw weight is around the green band on the meter. If you're counting, she'll try to take your stone out, so guards are worth putting up.

Scoring is the usual: closest stone to the button counts, and you get one for every stone of yours that's closer than her best. The loser of an end gets the hammer for the next one. Stones that don't cross the hog line come off, and anything through the back line is gone.

To play it, serve the `game/` folder with any static server and open it in Chrome:

```
python3 -m http.server --directory game 8080
```

Then open http://localhost:8080. M mutes the sound, R restarts the match.
