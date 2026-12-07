#!/usr/bin/env python3
"""Independent, standard-library QA for the Shanti listening studies.

Usage:
    python3 qa_audio.py [output_directory] [--report qa-report.json]

Only PCM16 WAV files are analysed. Float intermediates are recorded as skipped.
Spectral probes are evidence of pitch energy, not a proof of perceptual quality
or an exact test of an OP-1 implementation. No audio files are modified.
"""
from __future__ import annotations

import argparse
from array import array
import json
import math
from pathlib import Path
import statistics
import sys
import wave


def db(value: float) -> float:
    return 20.0 * math.log10(max(value, 1e-12))


def rms(values) -> float:
    return math.sqrt(sum(x * x for x in values) / max(1, len(values)))


def goertzel_amplitude(samples: list[float], rate: int, hz: float) -> float:
    """Hann-windowed sinusoidal amplitude at an exact (fractional-bin) pitch."""
    count = len(samples)
    if count < 4 or hz >= rate * 0.5:
        return 0.0
    coefficient = 2.0 * math.cos(2.0 * math.pi * hz / rate)
    previous = previous2 = total_window = 0.0
    for index, value in enumerate(samples):
        window = 0.5 - 0.5 * math.cos(2.0 * math.pi * index / (count - 1))
        current = window * value + coefficient * previous - previous2
        previous2, previous = previous, current
        total_window += window
    power = max(0.0, previous * previous + previous2 * previous2 - coefficient * previous * previous2)
    return 2.0 * math.sqrt(power) / max(total_window, 1e-12)


def spectral_probe(mono: list[float], rate: int, center: float, root: float, harmonics: tuple[int, ...]) -> dict:
    seconds = 0.85
    first = max(0, int((center - seconds / 2.0) * rate))
    last = min(len(mono), first + int(seconds * rate))
    chunk = mono[first:last]
    partials = []
    for harmonic in harmonics:
        target = root * harmonic
        # A tiny ensemble detune can move a peak by several tenths of a Hz.
        amplitudes = [goertzel_amplitude(chunk, rate, target * ratio) for ratio in (0.9985, 1.0, 1.0015)]
        neighboring = [goertzel_amplitude(chunk, rate, target * ratio) for ratio in (0.96, 1.04)]
        signal = max(amplitudes)
        floor = math.sqrt(sum(x * x for x in neighboring) / len(neighboring))
        partials.append({
            "harmonic": harmonic,
            "frequency_hz": round(target, 4),
            "level_dbfs": round(db(signal), 2),
            "over_neighboring_band_db": round(db(signal / max(floor, 1e-12)), 2),
        })
    energy = math.sqrt(sum(10 ** (p["level_dbfs"] / 10.0) for p in partials))
    return {
        "center_seconds": center,
        "window_seconds": round(len(chunk) / rate, 4),
        "root_hz": root,
        "harmonic_energy_dbfs": round(db(energy), 2),
        "partials": partials,
        "pitch_energy_detected": any(p["level_dbfs"] > -65.0 and p["over_neighboring_band_db"] > 6.0 for p in partials),
    }


def analyse(path: Path) -> dict:
    with wave.open(str(path), "rb") as source:
        channels = source.getnchannels()
        width = source.getsampwidth()
        rate = source.getframerate()
        frames = source.getnframes()
        if width != 2 or source.getcomptype() != "NONE":
            return {"file": path.name, "skipped": "not uncompressed PCM16"}
        raw = source.readframes(frames)
    data = array("h")
    data.frombytes(raw)
    if sys.byteorder != "little":
        data.byteswap()
    if not data:
        return {"file": path.name, "errors": ["empty audio"]}
    full_scale = 32768.0
    peak = max(abs(value) for value in data) / full_scale
    clipping = sum(value >= 32767 or value <= -32768 for value in data)
    duration = frames / rate
    channel_rms = []
    channel_dc = []
    for channel in range(channels):
        values = data[channel::channels]
        channel_rms.append(rms(values) / full_scale)
        channel_dc.append(statistics.fmean(values) / full_scale)
    mono = [sum(data[index:index + channels]) / (channels * full_scale) for index in range(0, len(data), channels)]
    edge_frames = min(frames, max(1, int(0.05 * rate)))
    start = mono[:edge_frames]
    end = mono[-edge_frames:]
    errors = []
    warnings = []
    if channels != 2:
        warnings.append(f"expected stereo, got {channels} channel(s)")
    if clipping:
        errors.append(f"{clipping} PCM samples at hard-clipping limits")
    if peak < 0.03:
        errors.append("audio unusually quiet: peak below -30 dBFS")
    if max(abs(value) for value in channel_dc) > 0.005:
        errors.append("absolute DC offset above 0.5% full scale")
    if duration < 10:
        warnings.append("shorter than 10 seconds")
    if max(abs(value) for value in start) > 0.005:
        warnings.append("first 50 ms not silent or a near-silent fade-in")
    if max(abs(value) for value in end) > 0.005:
        warnings.append("last 50 ms not silent or a near-silent fade-out")
    result = {
        "file": path.name,
        "duration_seconds": round(duration, 5),
        "sample_rate": rate,
        "channels": channels,
        "sample_width_bits": width * 8,
        "sample_values_finite": True,  # Integer PCM cannot represent NaN/Inf.
        "peak_dbfs": round(db(peak), 3),
        "hard_clipped_samples": clipping,
        "rms_dbfs_per_channel": [round(db(value), 3) for value in channel_rms],
        "dc_per_channel": [round(value, 8) for value in channel_dc],
        "start_50ms_rms_dbfs": round(db(rms(start)), 3),
        "end_50ms_rms_dbfs": round(db(rms(end)), 3),
        "first_frame": list(data[:channels]),
        "last_frame": list(data[-channels:]),
        "errors": errors,
        "warnings": warnings,
    }
    if duration >= 17.0:
        result["polyphony_spectral_probes"] = {
            "interpretation": "Pitch energy only: C3 unique partials 1,2,4,5 and G3 partials 1,3,5; broad formants and detuning can reduce measured levels.",
            "C3": [spectral_probe(mono, rate, center, 130.81278265, (1, 2, 4, 5)) for center in (7.5, 11.0, 15.5)],
            "G3": [spectral_probe(mono, rate, center, 195.99771799, (1, 3, 5)) for center in (7.5, 11.0, 15.5)],
        }
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, nargs="?", default=Path(__file__).parent / "output")
    parser.add_argument("--report", type=Path)
    options = parser.parse_args()
    files = sorted(options.directory.glob("*.wav"))
    if not files:
        parser.error(f"no WAV files in {options.directory}")
    results = []
    for path in files:
        try:
            result = analyse(path)
        except wave.Error as error:
            result = {"file": path.name, "skipped": f"unsupported WAV (probably float intermediate): {error}"}
        except (OSError, ValueError) as error:
            result = {"file": path.name, "errors": [str(error)]}
        results.append(result)
        status = "SKIP" if "skipped" in result else "FAIL" if result.get("errors") else "PASS"
        print(f"{status} {path.name}: " + (result.get("skipped") or f"{result.get('duration_seconds')} s, peak {result.get('peak_dbfs')} dBFS, RMS {result.get('rms_dbfs_per_channel')}"), flush=True)
    analysed = [r for r in results if "skipped" not in r]
    failed = [r for r in analysed if r.get("errors")]
    report = {
        "purpose": "Independent offline PCM16 integrity and polyphonic pitch-energy QA; not hardware performance or subjective listening certification.",
        "analysed": len(analysed),
        "failed": len(failed),
        "all_integrity_checks_passed": bool(analysed) and not failed,
        "results": results,
    }
    destination = options.report or options.directory.parent / "qa-report.json"
    destination.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    print(f"Report: {destination}", flush=True)
    return 1 if failed or not analysed else 0


if __name__ == "__main__":
    raise SystemExit(main())
