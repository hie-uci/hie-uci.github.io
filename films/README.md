# Films

Path-traced films for the website, written in Python for Blender's Cycles renderer. Nothing here is part of the site's build: the
finished files are in `public/films/`. `src/data/films.ts` holds their captions and labels, `src/components/FilmBand.tsx` and
`src/components/home/CardFilm.tsx` play them.

| Film | Seconds | Shows | Paper |
|---|---|---|---|
| `flight` | 14.4 | low over two of our chips, up to six of them at one scale; uses the models of the chip pages | the chips' own papers |
| `pmcw` | 10 | the 76 GHz radar chip: the reference comes in, a coded signal goes out, its echo comes back | RFIC 2026, 10.1109/RFIC70222.2026.11602168 |
| `module` | 13 | the 49–63 GHz radar module: along the copper line to the antenna, where the wave leaves | JSSC 2025, 10.1109/JSSC.2025.3556649 |
| `sixteen` | 14.4 | sixteen 320 GHz radiators fall into step, and their beam looks into a plastic card (`sixteen_bench.py`) | JSSC 2015, 10.1109/JSSC.2015.2471847 |
| `coil` | 10 | energy swings between the coil and the capacitor of the class-D oscillator | TCAS-II 2024, 10.1109/TCSII.2024.3407842 |
| `crystal` | 8.6 | a research card: electrons cross a layer of PtSSe between the gates of a tunnel transistor | TNANO 2025, named in its docstring |
| `layout` | 8.4 | a research card: an amplifier places and routes itself, then a signal runs through it (`amplifier.py` is its drawing) | none, a made-up example |

Each film's docstring says what is measured, what is computed and what is chosen by eye. Keep the caption in step with it.
`BRIEFS.md` has the look they share and the story of each.

## Files

| File | Size | For |
|---|---|---|
| `<film>-wide-l.mp4` | 3840 × 1632, HEVC with 10 bits | sharp screens whose machine decodes it with ease (`src/lib/filmFile.ts`) |
| `<film>-wide.mp4` | 1920 × 816, H.264 | all others; also when the large file comes in too slowly |
| `<film>-tall.mp4` | 1080 × 1350, H.264 | phones, whose band shows hardly more points |
| the same names as `.webp` | as the films | the last picture: before the film runs, at its end, under reduced motion |
| `card-<name>.mp4`, `.webp` | 1440 × 612, H.264 | the five research cards on Home |

All have 60 pictures a second: with two slower films in sight Chrome draws the whole page at 30. `src/data/films.test.ts` checks the files.

## On the site now

Drawn anew in December 2026 and live: `flight` and `coil` in every size, the phone cuts of `pmcw`, `module` and `sixteen`, the cards
`oscillator` and `crystal`. Of `crystal` every second picture from 2.6 s on is computed from its two neighbours, because the drawing was stopped
before they were done; its card is compressed with crf 26, the others with 23.

Still the versions before: the wide cuts of `pmcw`, `module` and `sixteen` (24 pictures a second, 1920 points wide, no 4K file) and the cards
`radar`, `thz` and `layout` (1120 points wide). Their scripts are the ones in git before 2026-12-28 and `archive/films/cards.py`. Their words
stand in `src/data/films.ts` beside those of the new phone cuts (`onPhones`).

## Rendering

    uv venv --python 3.13 venv
    uv pip install --python venv/bin/python bpy==5.3.1 pillow numpy opencolorio openexr
    cd films
    ../venv/bin/python pmcw.py sheet                             # contact sheet, about half a minute
    ../venv/bin/python pmcw.py still --t 3.2                     # one picture
    ../venv/bin/python pmcw.py still --t 3.2 --width 3840 --crop .35 .1 .85 .7    # fine detail as in the film
    ../venv/bin/python pmcw.py preview                           # the whole film small and rough, to judge pace and camera
    ../venv/bin/python pmcw.py final --cut wide                  # every picture as scene light, films/out/pmcw/frames-wide/*.exr
    ../venv/bin/python pmcw.py final --cut tall --width 1080     # the same for phones
    ../venv/bin/python develop.py pmcw wide                      # tone curve and compression: films and last pictures into films/out/web
    ../venv/bin/python develop.py radar thz oscillator layout crystal              # the films on the cards

`final` takes 5 to 8 seconds a 4K picture on an RTX 5070 Ti, 1 to 2 hours a wide cut, and resumes after a stop. A wide and a phone cut drawn at
the same time share the card well: a third more pictures. `crystal` and `layout` are drawn with `--width 1920`. It needs an NVIDIA card or a Mac
with Apple silicon, and ffmpeg for the films. git ignores `films/out/`: keep the frames elsewhere, a change of tone or compression needs nothing
else (`develop.py --master` writes a copy almost without loss, forty times smaller than the frames). Copy the finished files to `public/films/`,
then run `npm test`.

`develop.py` puts key frames only where the picture moves fast and prints their seconds: a picture coded anew in a calm part of a film shows as a
small jump, because all of its grain changes at once.

After a change to a film's last picture, print the new places of its labels with `anchors` and look at the page from 360 to 1920 points wide:
names must not cover each other.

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
