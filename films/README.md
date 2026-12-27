# Films

Four path-traced films for the website, written in Python for Blender's Cycles renderer. Nothing here is part of the site's
build: the finished files are in `public/films/`, two cuts each (`wide` 1920 × 816, `tall` 1080 × 1350 for phones) with a
WebP of the last frame. `src/data/films.ts` holds their captions and labels, `src/components/FilmBand.tsx` plays them.

| Film | Shows | Paper |
|---|---|---|
| `pmcw` | the 76 GHz PMCW radar die, from macro flight to die photograph | RFIC 2026, 10.1109/RFIC70222.2026.11602168 |
| `module` | the 49–63 GHz radar module and one wavelength beside it | JSSC 2025, 10.1109/JSSC.2025.3556649 |
| `sixteen` | sixteen 320 GHz radiators falling into step | JSSC 2015, 10.1109/JSSC.2015.2471847 |
| `coil` | energy swinging in the class-D VCO's tank | TCAS-II 2024, 10.1109/TCSII.2024.3407842 |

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
