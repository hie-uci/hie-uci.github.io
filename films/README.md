# Films

Path-traced films for the website, written in Python for Blender's Cycles renderer. Nothing here is part of the site's
build: the finished files are in `public/films/`, two cuts each (`wide` 1920 × 816, `tall` 1080 × 1350 for phones) with a
WebP of the last frame. `src/data/films.ts` holds their captions and labels, `src/components/FilmBand.tsx` plays them.

| Film | Shows | Paper |
|---|---|---|
| `pmcw` | the 76 GHz PMCW radar die, from macro flight to die photograph | RFIC 2026, 10.1109/RFIC70222.2026.11602168 |
| `module` | the 49–63 GHz radar module and one wavelength beside it | JSSC 2025, 10.1109/JSSC.2025.3556649 |
| `sixteen` | sixteen 320 GHz radiators falling into step | JSSC 2015, 10.1109/JSSC.2015.2471847 |
| `coil` | energy swinging in the class-D VCO's tank | TCAS-II 2024, 10.1109/TCSII.2024.3407842 |
| `flight` | low over three of our chips, then six at one scale (`flight.py`, uses the models of the chip pages) | the chips' own papers |
| `card-*` | five short films on Home's research cards (`cards.py`), all with 60 pictures a second because they play side by side: parts of the three films above, a two-stage amplifier that is placed and routed (`amplifier.py` is its drawing), a layer of PtSSe | see its docstring |

Each film's docstring says what is measured, what is computed and what is chosen by eye. Keep the caption in step with it.

## Rendering

    uv venv --python 3.13 venv && uv pip install --python venv/bin/python bpy==5.3.1 pillow
    cd films
    ../venv/bin/python pmcw.py sheet                 # contact sheet, about half a minute
    ../venv/bin/python pmcw.py still --t 3.2         # one frame
    ../venv/bin/python pmcw.py final --cut wide --crf 23

`final` renders every frame (10 to 25 minutes a cut on an M3 Max; it resumes after a stop), then writes the MP4, the last
frame and the label positions to `films/out/`, which git ignores. It needs ffmpeg and an Apple GPU; for another card change
`compute_device_type` in `kit.py`. Settings used: `pmcw` crf 23 and 28 (wide, tall), `module` 21 and 24, `sixteen` 21 and 27,
`coil` 22 and 26.

## Pictures of the chips' tours

`closeup.py` draws every stop of the tours on the chip pages (`src/data/chipTours.ts`): the whole chip, then each part with the
light on it, as `wide` (3840 × 2134 for 4K screens, 2400 and 1200 wide for the others) and `tall` (1080 × 1350) WebP files in `public/chips3d/stills/`. The page
flies between them with a live three.js view of the same model. Shapes, cameras and lamps come from the site's own code, so the
picture lies exactly over the live view. From the root of the repository:

    npx tsx films/closeup_export.ts [chip ...]             # what to draw; no chip means all
    venv/bin/python films/closeup.py stills [chip ...]     # about 3 min a chip on an M3 Max; --samples 96 is enough for `wide`
    venv/bin/python films/closeup.py stills <chip> --only 3 5

| After a change to | Run |
|---|---|
| the boxes, order or number of a tour's parts | export, `stills` of that chip |
| a model in `public/chips3d/` | export, `stills` and `shade` of that chip |
| cameras (`src/lib/chipViews.ts`), lamps (`studioLight.ts`) or the light on a part (`focusLight.ts`, same numbers in `closeup.py`) | export, `stills` of all chips |
| words or numbers of a tour | nothing |

`shade` writes contact shadows for the live view, `look` the tone curve (Blender's AgX, medium high contrast) as a table.
`chipViews.test.ts` fails when a stop has no picture.
