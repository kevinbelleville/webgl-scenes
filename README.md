# WebGL scenes

Small interactive 3D scenes in plain WebGL 2. No 3D libraries or model files; every mesh and texture is generated in code.

**Live site: https://kevinbelleville.github.io/webgl-scenes/**

| Folder | What it is |
| --- | --- |
| `oak/` | Under the old oak: a PS2-style scene of a girl, her sleeping cat and a red backpack |
| `koi/` | Koi garden: 18 varieties of koi, a bridge, a waterfall and sakura trees |
| `ascii/` | Try the ASCII filter on your own images and videos |
| `lib/ascii-filter.js` | Standalone ASCII filter for any canvas, image or video (usage at the top of the file) |
| `lib/engine.js` | Shared WebGL engine for new scenes. The oak scene still carries its own copy in `oak/scene.js` |

## Run it locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. There is no build step.
