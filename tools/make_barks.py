"""Run this to cut single barks out of tools/sounds, tune them, and write js/barks.js."""
import base64
import json
import wave
from pathlib import Path

import numpy as np

TOOLS = Path(__file__).resolve().parent
SAMPLE_RATE = 22050

# speed below 1 makes a bark lower and slower, bass adds weight, cuts are seconds in the recording
VOICES = {
    "laku": {"sound": "hoarse_dog", "speed": 0.8, "bass": 0.3, "cuts": [(0.15, 0.36), (0.365, 0.61), (0.625, 0.97)]},
    "navi": {"sound": "small_dog", "speed": 0.75, "bass": 0,
             "cuts": [(0.045, 0.22), (0.79, 0.93), (1.145, 1.27), (1.825, 1.95), (2.105, 2.27)]},
    "logan": {"sound": "big_dog", "speed": 0.78, "bass": 0.8, "cuts": [(0.05, 0.30), (1.03, 1.30)]},
}

# "Awaa": seconds in the recording where each long sound starts
WORD_STARTS = (0.47, 0.72)
WORD_LENGTH = 0.37
# moment in seconds, reading speed, how open the mouth is, the two strongest frequencies of the vowel
WORD_SHAPE = [(0.0, 1.05, 1.0, 950, 1600), (0.05, 1.05, 1.0, 950, 1600), (0.09, 0.88, 0.0, 380, 720), (0.125, 0.92, 0.0, 380, 720),
              (0.18, 1.2, 1.0, 1100, 1800), (0.27, 1.12, 1.0, 1100, 1750), (0.37, 0.85, 0.7, 850, 1500)]


def read_sound(name):
    with wave.open(str(TOOLS / "sounds" / f"{name}.wav")) as recording:
        samples = np.frombuffer(recording.readframes(recording.getnframes()), np.int16) / 32768
        return samples, recording.getframerate()


def below(samples, rate, limit):
    """Keep only the frequencies under a limit, with a soft edge."""
    waves = np.fft.rfft(samples)
    frequencies = np.fft.rfftfreq(len(samples), 1 / rate)
    return np.fft.irfft(waves / (1 + (frequencies / limit) ** 8), len(samples))


def make_bark(samples, rate, cut, speed, bass):
    piece = samples[int(cut[0] * rate):int(cut[1] * rate)]
    step = speed * rate / SAMPLE_RATE
    piece = below(piece, rate, 0.45 * rate / max(step, 1))
    bark = np.interp(np.arange(0, len(piece) - 1, step), np.arange(len(piece)), piece)
    bark = bark + bass * below(bark, SAMPLE_RATE, 320)
    fade_in, fade_out = int(0.004 * SAMPLE_RATE), int(len(bark) * 0.3)
    bark[:fade_in] *= np.linspace(0, 1, fade_in)
    bark[-fade_out:] *= np.linspace(1, 0, fade_out) ** 2
    # gentle squeezing makes it as loud as a dog without clipping
    bark = np.tanh(bark / np.abs(bark).max() * 1.8)
    return (bark / np.abs(bark).max() * 30000).astype("<i2")


def make_word(samples, rate, start):
    """Bend one long dog sound into "awaa": the mouth closes for the w and opens wide for the aa."""
    moments, speeds, openings, first, second = np.array(WORD_SHAPE).T
    times = np.arange(int(WORD_LENGTH * SAMPLE_RATE)) / SAMPLE_RATE
    places = start * rate + np.cumsum(np.interp(times, moments, speeds)) * rate / SAMPLE_RATE
    voice = np.interp(places, np.arange(len(samples)), below(samples, rate, 9000))
    size, step = 512, 128
    window = np.hanning(size + 1)[:-1]
    padded, word = np.pad(voice, size), np.zeros(len(voice) + 2 * size)
    frequencies = np.fft.rfftfreq(size, 1 / SAMPLE_RATE)
    for begin in range(0, len(padded) - size, step):
        now = (begin - size / 2) / SAMPLE_RATE
        opening, *vowel = (np.interp(now, moments, values) for values in (openings, first, second))
        cutoff = 650 * (5200 / 650) ** opening
        shape = (0.3 + 0.7 * opening) / (1 + (frequencies / cutoff) ** 4)
        shape = shape * (0.45 + sum(1.3 * np.exp(-((frequencies - peak) / 260) ** 2) for peak in vowel))
        word[begin:begin + size] += np.fft.irfft(np.fft.rfft(padded[begin:begin + size] * window) * shape, size) * window
    word = word[size:-size]
    word *= np.interp(times, [0, 0.008, WORD_LENGTH - 0.09, WORD_LENGTH], [0, 1, 1, 0])
    word = np.tanh(word / np.abs(word).max() * 1.6)
    return (word / np.abs(word).max() * 30000).astype("<i2")


if __name__ == "__main__":
    barks = {}
    for name, voice in VOICES.items():
        samples, rate = read_sound(voice["sound"])
        barks[name] = [base64.b64encode(make_bark(samples, rate, cut, voice["speed"], voice["bass"]).tobytes()).decode()
                       for cut in voice["cuts"]]
    samples, rate = read_sound("talking_dog")
    barks["awaa"] = [base64.b64encode(make_word(samples, rate, start).tobytes()).decode() for start in WORD_STARTS]
    lines = [f"// Made by tools/make_barks.py: 16-bit recordings of real dogs.\nconst BARK_SAMPLE_RATE = {SAMPLE_RATE};",
             f"const BARKS = {json.dumps(barks, indent=1)};\n"]
    (TOOLS.parent / "js" / "barks.js").write_text("\n".join(lines))
    print("Barks written:", {name: len(recordings) for name, recordings in barks.items()})
