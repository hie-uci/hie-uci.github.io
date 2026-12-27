"""Writes src/data/atmosphere.json: how strongly clear air absorbs radio waves from 1 GHz to 1 THz, at sea level
and at every kilometre up to 15 km.

Line-by-line model of Recommendation ITU-R P.676-13 (oxygen plus water vapour). Air as in the mean annual global
reference atmosphere of ITU-R P.835: 1013.25 hPa and 15 degrees C at sea level, 6.5 degrees less per kilometre up to
11 km, 7.5 g/m3 of water vapour falling by a factor e every 2 km. Run once, the result is committed:

    uv venv itu && uv pip install --python itu/bin/python itur && itu/bin/python scripts/atmosphere.py
"""
import json
from pathlib import Path

import numpy as np
from itur.models import itu676

itu676.change_version(13)
ALTITUDES = range(16)  # km


def air(h):
    """Pressure in hPa, water vapour in g/m3 and temperature in K at h km."""
    t = 288.15 - 6.5 * min(h, 11)
    p = 1013.25 * (288.15 / t) ** (-34.1632 / 6.5) * np.exp(-34.1632 * max(0, h - 11) / 216.65)
    return p, 7.5 * np.exp(-h / 2), t


def absorption(f, h=0):
    """Specific attenuation in dB/km at f GHz."""
    total = itu676.gamma0_exact(f, *air(h)) + itu676.gammaw_exact(f, *air(h))
    return float(np.ravel(total.value)[0])


# Even steps in log f, plus the crests, which even steps would clip.
fine = np.logspace(0, 3, 3001)
sea = np.array([absorption(f) for f in fine])
crest = [i for i in range(1, len(fine) - 1) if sea[i] > sea[i - 1] and sea[i] > sea[i + 1]]
keep = sorted(set(range(0, len(fine), 6)) | set(crest))

# Known values, to catch a wrong unit or version: the 60 GHz oxygen band and the 183 GHz water line.
assert 14 < absorption(60.0) < 15.5 and 27 < absorption(183.31) < 30, "absorption is off: check the model version and units"

data = {
    "ghz": [round(float(fine[i]), 3) for i in keep],
    # Hundredths of log10(dB/km), one row per kilometre of altitude.
    "logDbPerKm": [[round(100 * float(np.log10(sea[i] if h == 0 else absorption(fine[i], h)))) for i in keep] for h in ALTITUDES],
}
target = Path(__file__).resolve().parent.parent / "src/data/atmosphere.json"
target.write_text(json.dumps(data, separators=(",", ":")) + "\n")
print(len(keep), "frequencies,", target.stat().st_size // 1024, "KB; sea level peak", max(data["logDbPerKm"][0]), "| 15 km peak", max(data["logDbPerKm"][-1]), "low", min(data["logDbPerKm"][-1]))
