# Brief for drawing one scene

You are drawing one scene of *Deep time*, an endless-zoom website about the history of the dinosaurs in which every
stroke is drawn live by code (WebGL wax crayon and blue ballpoint). The engine, a shared kit and several scenes exist
and work. Other people are drawing other scenes at the same moment, so stay inside your own files.

Project: this repository (plain ES modules, no build step).
Proofs need Node 20 or newer and Google Chrome.

## Read first, completely, in this order

1. `docs/SCENES.md`: the contract (space, layers, depth, pens, kit, puppets, proofing, budget, house rules).
2. `docs/STORY.md`: the whole story, what runs through it, and your scene's brief.
3. `src/scenes/s01-hatch.js`: a finished scene, the standard to match.
4. `src/kit/hatchling.js` and `src/kit/beast.js`: how an animated animal is built. `src/kit/bugs.js`: the dragonfly.
5. `src/kit/paint.js`, `src/kit/plants.js`, `src/kit/palette.js`.
6. Look at `out/s1-b.png` (landscape) and `out/s1p.png` (phone), and at two finished scenes by others,
   `out/rv-giants.png` and `out/rv-still.png`, with the Read tool: this is the medium and the level to reach.
   `src/scenes/s02-giants.js` and `src/scenes/s04-still-here.js` are worth skimming for how they did it.

Skim `src/engine/ink.js`, `src/engine/rig.js` and `src/engine/stage.js` when you need exact option names.

## Your files

- Replace the stub `src/scenes/<id>.js` (it is already registered in `src/scenes/index.js`). Keep its `id`, `ma` and
  `ratio`.
- New files of your own under `src/kit/`, each named with your scene's id first (`<id>-something.js`).
- You may import anything that already exists in `src/kit/` and `src/engine/`, but do not edit it. Do not edit other
  scenes, the docs, the tools or `index.js`. Kit files made by other scenes may appear while you work: do not depend
  on them unless your brief says so. If you need a change in something you may not edit, work around it in your own
  files and say so in your report.

## How to work

In rounds, and open every picture you render with the Read tool.

1. Block in the whole picture in big crayon areas: sky, land or water, the main masses. Proof. Fix the composition
   and the color before anything else: it has to be balanced and beautiful as a thumbnail.
2. Add the round thing (the window), its veil and rim. Proof at `pos=0` and, without `solo`, at 0.3 and 0.6.
3. Build the animals as puppets, at their final size. Proof each large (a 1920 x 1080 shot, then look at the part
   you need) before placing it.
4. Stage the action as a loop. Proof at six or more times spread across the loop and look at the poses: are the
   feet on the ground, do the silhouettes read, is the moment of action clear?
5. Phone (`--size 500x900 --dpr 2`) and landscape (`--size 1440x810`), both. Then zoomed: `pos` 0.3, 0.6, 0.9.
6. Go back over it for beauty: calm the busy parts, deepen the darks, check the light is consistent, add the small
   things worth finding. Then check the budget numbers the shot tool prints.

Do at least ten proof rounds. Be hard on the picture.

## What good looks like here

- Beautiful first: a balanced composition, a limited palette with one light source, a clear subject, a calm place
  for the eye. Then alive. Then full of small things.
- Clearly drawn by hand in crayon and ballpoint. Never digital, never like SVG, never babyish.
- Animals are recognizable by silhouette and by how they move, with right anatomy in the large.
- Opaque coat first (`coat`), then color following the form (`tint`, `stripes`), then a pen line about 2.2 to 2.6
  wide, then hatching in shadow. Pen lines on scenery are broken (`contour`) and few.
- In a landscape window only 608 units of height are visible: keep the story between y -250 and 250 of `center`,
  and use `center` to frame.
- Things that are near are drawn finely where the viewer zooms into them, around the window above all.
- Action scenes are busy in the animals and calm in the picture. Read "What runs through all of it" in the story.

## Things people get wrong

- The veil layer must be made after `S.portal()`, or the window covers it.
- `rho: 1` for the window's veil and rim. A layer with `rho > 1` near the middle will fly into the viewer's face.
- Layers behind others need paint well past their visible edge, because nearer layers move away from them.
- `env.pointer` is always a point in scene units; `env.pointing` says whether the viewer moved it lately. `env.poke`
  is `{ x, y, age }` after a tap (age in seconds) or `null`.
- Crayon fills are grainy and let the background through. A thing drawn over a busy background needs a `coat`.
- On dark paper the blue ballpoint barely shows: use the `white` ink and pale crayons there.
- You have 14 layers. To put scenery and an animal on one puppet layer, bind the scenery to a bone with no parent
  (`rig.bone('still', { parent: null })`, then `ink.bind(rig.rigid('still'), () => { ... })`): unbound strokes on a
  puppet layer follow the animal's root.
- Strokes un-draw (and draw on) in the order they were made. To stage it differently set `ink.order = n` before a
  group of strokes (higher is drawn later and taken back sooner) and `ink.order = null` after.
- A live layer's function gets the same `env` as `S.tick` (`f`, `a`, `m`, `pointer`, `pointing`, `poke`).
- To proof a tap: `--shot "pos=0,time=3,px=700,py=400,poke=1"` (px, py are pixels in the shot's window; add
  `pokeAge=0.4` to see the reaction 0.4 seconds in).
- `only=<id>` loads only your scene, so someone else's half-written file cannot break your proofs. Always use it.
- Seeds: never `Math.random` or the clock. In live layers pass `seed` on each stroke.
- No comments in code. American spelling. No words or letters in the drawing.

## Report back (short)

The files you wrote; final stroke and vertex counts; the layers with their `rho`; what moves and the length of the
loop; the window's `at` and size; what you think is still weak; anything you wanted from the engine or shared kit.
Do not paste code.
