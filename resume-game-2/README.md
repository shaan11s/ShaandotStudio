# Resume Game 2.0

An ASCII remake of [Resume Game 1.0](https://github.com/shaan11s/Resume-Game-1.0),
in first person. Walk around a small town drawn entirely in text characters,
where every building is a part of Shaan's resume, and talk to the people
standing outside to hear what they know.

- **Play:** open `index.html` in a browser. There's nothing to install or build.
- **Controls:** W/S or ↑/↓ to walk, A/D or ←/→ to turn, Q/E to step sideways.
  Walk up to someone and press Space to talk (or just bump into them), Space
  for the next line, O to open a link, Esc to close, M to hide the map. On
  phones you get an on-screen pad.
- **Update the resume:** edit `content.js`. Each person has a few lines, and
  long lines are split into pages automatically.
- **Change the town:** `game.js` has the buildings list near the top (position,
  size, sign, color, height) and the drawing code.

How it works: the town is a grid map, and the 3D view is drawn with a
raycaster (the technique behind the first 3D shooters), one text character per
screen cell. Walls use denser characters (█ ▓ ▒ ░) and darker colors the
farther away they are; people and trees are drawn as sprites. Plain
JavaScript and a `<canvas>`, with no libraries.
