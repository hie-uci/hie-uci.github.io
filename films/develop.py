"""From the frames that `final` draws to the films and pictures of the page: tone curve, sizes, compression.

    python develop.py flight wide                          flight-wide-l.mp4, flight-wide.mp4 and the last picture in both sizes
    python develop.py flight tall                          flight-tall.mp4 and its last picture; phones need one size only
    python develop.py flight wide --part 2 4 --crf 24 22   only these seconds, to judge the compression (large film, small film)
    python develop.py radar thz oscillator layout crystal  the short films on the research cards; the first three are cut out of the long ones

Everything goes to films/out/web. `-l` is for sharp screens: as large as it was drawn, HEVC with 10 bits, because dark ramps show steps
with 8. The other film is H.264, for all that cannot play the first. `--master` also writes films/out/master: almost without loss, to
compress the film again where the frames are not. The frames hold scene light; the curve is the one Blender shows (AgX, medium high
contrast), taken from Blender's own colour configuration.

The films say that their brightness follows the sRGB curve, as the pictures do. With the usual BT.709 mark Chrome and Safari show them 6 to
10 of 255 steps brighter, and the light would jump when the last picture fades in over the film.
"""

import argparse
import importlib
import subprocess
from collections import deque
from collections.abc import Iterator
from concurrent.futures import Future, ProcessPoolExecutor
from itertools import chain, pairwise
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).parent / "out"
WEB, MASTER = HERE / "web", HERE / "master"
FPS, WORKERS = 60, 8
LARGE = {"wide": (3840, 1632)}
SMALL = {"wide": (1920, 816), "tall": (1080, 1350)}
# Looked at 1:1 on `coil` and `flight`: the large film loses nothing one could see until 26, a phone film its finest grid from 26 on
CRF = {"large": 24, "wide": 22, "tall": 24, "card": 23}
# The parts of the long films that suit a card: film, first and last second, every how many-th frame (2 = twice as fast)
CARDS = {"radar": ("module", 4.6, 12.0, 1), "thz": ("sixteen", 1.2, 11.0, 2), "oscillator": ("coil", 3.0, 10.0, 1), "layout": ("layout", 0.0, 99.0, 1), "crystal": ("crystal", 0.0, 99.0, 1)}
CARD_SIZE = (1440, 612)
LOOK, VIEW, DISPLAY, LIGHT = ("AgX - Medium High Contrast", "AgX", "sRGB", "Linear Rec.709")

_curve = None  # one colour processor in every worker


def start_worker(config: str) -> None:
    """Builds the way from scene light to the screen once in each worker."""
    global _curve
    import PyOpenColorIO as ocio

    show = ocio.DisplayViewTransform()
    show.setSrc(LIGHT)
    show.setDisplay(DISPLAY)
    show.setView(VIEW)
    way = ocio.LegacyViewingPipeline()
    way.setDisplayViewTransform(show)
    way.setLooksOverrideEnabled(True)
    way.setLooksOverride(LOOK)
    _curve = way.getProcessor(ocio.Config.CreateFromFile(config)).getDefaultCPUProcessor()


def develop(path: Path) -> np.ndarray:
    """One frame as the screen shows it, 16 bits a colour."""
    import OpenEXR

    if _curve is None:
        raise RuntimeError("start_worker has not run in this process")
    light = np.ascontiguousarray(OpenEXR.File(str(path)).channels()["RGB"].pixels, dtype=np.float32)
    _curve.applyRGB(light)
    return np.rint(np.clip(light, 0, 1) * 65535).astype(np.uint16)


def frames(name: str, cut: str, begin: float = 0, end: float = 1e9) -> list[Path]:
    """The frames of a cut in order, all or those between two seconds. A gap ends the work: a film with a hole in it must never reach the page."""
    seconds = importlib.import_module(name).SECONDS
    folder = HERE / name / f"frames-{cut}"
    wanted = [folder / f"{n:04d}.exr" for n in range(round(begin * FPS), round(min(end, seconds) * FPS))]
    missing = [p.stem for p in wanted if not p.exists()]
    if missing or not wanted:
        raise SystemExit(f"{folder}: {len(missing)} of {len(wanted)} frames are missing, the first is {missing[:1]}; draw them with `python {name}.py final --cut {cut}`")
    return wanted


def developed(paths: list[Path], pool: ProcessPoolExecutor) -> Iterator[np.ndarray]:
    """The frames in order, a few of them ahead of the encoder: a whole film would need 30 GB of memory."""
    waiting: deque[Future[np.ndarray]] = deque()
    for path in paths:
        waiting.append(pool.submit(develop, path))
        if len(waiting) > 2 * WORKERS:
            yield waiting.popleft().result()
    while waiting:
        yield waiting.popleft().result()


def thumb(path: Path) -> np.ndarray:
    """One frame at a thirty-second of its size: enough to see how much moves."""
    picture = develop(path)[..., 1].astype(np.float32) / 257
    height, width = (n // 32 for n in picture.shape)
    return picture[: 32 * height, : 32 * width].reshape(height, 32, width, 32).mean((1, 3))


def key_seconds(paths: list[Path], pool: ProcessPoolExecutor) -> list[float]:
    """The seconds at which a picture is coded without the ones before it: the fastest moment every three to five seconds.

    A player can only jump to such a picture. But all of its fine grain changes at once, and where the camera is nearly at rest, as at the
    end of a film, one sees that as a pulse. So none are placed there.
    """
    pace = [float(np.abs(b - a).mean()) for a, b in pairwise(pool.map(thumb, paths, chunksize=4))]
    keys, at = [0.0], 3 * FPS
    while at < len(pace):
        best = max(range(at, min(at + 2 * FPS, len(pace))), key=pace.__getitem__)
        fast = pace[best] > float(np.median(pace))
        if fast:
            keys.append((best + 1) / FPS)
        at = (best if fast else at) + 3 * FPS
    return keys


def x265(crf: int) -> list[str]:
    return ["-c:v", "libx265", "-preset", "slower", "-crf", str(crf), "-tag:v", "hvc1", "-x265-params", "aq-mode=3:vbv-maxrate=40000:vbv-bufsize=40000:keyint=-1:scenecut=0:open-gop=0:log-level=error"]


def x264(crf: int) -> list[str]:
    return ["-c:v", "libx264", "-preset", "veryslow", "-crf", str(crf), "-level:v", "4.2", "-x264-params", "aq-mode=3:keyint=infinite:scenecut=0"]


def encode(pictures: Iterator[np.ndarray], outputs: list[tuple[Path, tuple[int, int], str, list[str]]], keys: list[float]) -> None:
    """Sends the pictures to ffmpeg once and writes all `outputs`: file, size, pixel format, codec."""
    from kit import _ffmpeg

    first = next(pictures)
    height, width, _ = first.shape
    tags = "setparams=range=tv:color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709"
    split = f"[0:v]split={len(outputs)}" + "".join(f"[a{i}]" for i in range(len(outputs)))
    lanes = [f"[a{i}]scale={w}:{h}:flags=lanczos+accurate_rnd+full_chroma_int:out_color_matrix=bt709:out_range=tv,format={kind},{tags}[b{i}]" for i, (_, (w, h), kind, _) in enumerate(outputs)]
    command = [_ffmpeg(), "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb48le", "-s", f"{width}x{height}", "-r", str(FPS), "-i", "-", "-filter_complex", ";".join([split, *lanes])]
    for i, (target, _, _, codec) in enumerate(outputs):
        command += ["-map", f"[b{i}]", *codec, "-forced-idr", "1", "-force_key_frames", ",".join(f"{k:.4f}" for k in keys), "-movflags", "+faststart", str(target)]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as run:
        assert run.stdin is not None
        for picture in chain([first], pictures):
            run.stdin.write(picture.tobytes())
        run.stdin.close()
    if run.returncode:
        raise SystemExit(f"ffmpeg ended with {run.returncode}: {' '.join(command)}")


def rest(picture: np.ndarray, target: Path, size: tuple[int, int], quality: int) -> None:
    """The picture that stands in before and after the film."""
    image = Image.fromarray((picture / 257 + 0.5).astype(np.uint8))
    (image if image.size == size else image.resize(size, Image.Resampling.LANCZOS)).save(target, quality=quality, method=6)


def film(name: str, cut: str, part: list[float] | None, crf: list[int] | None, master: bool, pool: ProcessPoolExecutor) -> None:
    paths = frames(name, cut, *(part or ()))
    target = WEB / f"{name}-{cut}{'-part' if part else ''}"
    large, small = crf or (CRF["large"], CRF[cut])
    films = [(Path(f"{target}.mp4"), SMALL[cut], "yuv420p", x264(small))]
    if cut in LARGE:
        films.append((Path(f"{target}-l.mp4"), LARGE[cut], "yuv420p10le", x265(large)))
    last = pool.submit(develop, paths[-1]).result()
    for path, size, _, _ in films:
        rest(last, path.with_suffix(".webp"), size, 84)
    if master:
        MASTER.mkdir(exist_ok=True)
        films.append((MASTER / f"{target.name}.mp4", LARGE.get(cut, SMALL[cut]), "yuv444p10le", ["-c:v", "libx265", "-preset", "fast", "-crf", "10", "-tag:v", "hvc1", "-x265-params", "log-level=error"]))
    keys = key_seconds(paths, pool)
    encode(developed(paths, pool), films, keys)
    tell(target, len(paths), keys)


def card(name: str, pool: ProcessPoolExecutor) -> None:
    source, begin, end, step = CARDS[name]
    paths = frames(source, "wide", begin, end)[::step]
    target = WEB / f"card-{name}"
    keys = key_seconds(paths, pool)
    encode(developed(paths, pool), [(Path(f"{target}.mp4"), CARD_SIZE, "yuv420p", x264(CRF["card"]))], keys)
    rest(pool.submit(develop, paths[-1]).result(), Path(f"{target}.webp"), CARD_SIZE, 84)
    tell(target, len(paths), keys)


def tell(target: Path, count: int, keys: list[float]) -> None:
    print(f"{target.name}: a player can jump to {', '.join(f'{k:.2f}' for k in keys)} s")
    for path in sorted(WEB.glob(f"{target.name}*")):
        size = path.stat().st_size
        print(f"{path.name}: {size / 1e6:.2f} MB" + (f", {8 * size * FPS / count / 1e6:.1f} Mbit/s" if path.suffix == ".mp4" else ""), flush=True)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("what", nargs="+", help="a film and its cut, or the names of cards")
    ap.add_argument("--part", type=float, nargs=2, metavar=("FROM", "TO"), help="only these seconds")
    ap.add_argument("--crf", type=int, nargs=2, metavar=("LARGE", "SMALL"))
    ap.add_argument("--master", action="store_true", help="a copy almost without loss as well")
    a = ap.parse_args()
    import bpy  # only for its colour configuration

    WEB.mkdir(parents=True, exist_ok=True)
    config = str(Path(bpy.utils.system_resource("DATAFILES", path="colormanagement")) / "config.ocio")
    with ProcessPoolExecutor(WORKERS, initializer=start_worker, initargs=(config,)) as pool:
        if a.what[-1] in SMALL:
            film(*a.what, a.part, a.crf, a.master, pool)
        else:
            for name in a.what:
                card(name, pool)


if __name__ == "__main__":
    main()
