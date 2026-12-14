"""
Local-only PinSC advert. Never deploy the output.
Output: local/advert/pinsc-advert.mp4
"""

from __future__ import annotations

import asyncio
import shutil
import subprocess
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "public" / "media"
OUT_DIR = ROOT / "local" / "advert"
WORK = OUT_DIR / "_work"
OUT_MP4 = OUT_DIR / "pinsc-advert.mp4"

VOICE = "en-US-JennyNeural"
RATE = "-5%"
PITCH = "+0Hz"

# Fluent spoken brief: what it is + why it helps (natural paragraphs)
SCRIPT = (
    "PinSC is a live community map for Seychelles. "
    "It helps neighbours share what needs fixing — water leaks with Dilo, "
    "power cuts with Kouran, traffic with Lari, and road damage with Trou — "
    "all in one place. "
    "Instead of guessing whether someone else already reported the same issue, "
    "you open the map and see what is open right now. "
    "You can pin a problem in moments, check severity at a glance, "
    "and ask PinSC for clear next steps in English or Kreol. "
    "Street pins stay anonymous on the public map, while residence details "
    "for follow-up stay private. "
    "The big benefit is simple: faster awareness, less duplicate noise, "
    "and a shared live picture that helps the next neighbour — "
    "while emergencies still go to the police or P U C first. "
    "PinSC. See it. Pin it. Help your community."
)

CLIPS = [
    ("scene-seychelles.jpg", 4.0),
    ("pinsc-hub.png", 5.0),
    ("scene-tropic.jpg", 3.2),
    ("pinsc-dilo.png", 5.2),
    ("scene-coast.jpg", 3.2),
    ("pinsc-kouran.png", 5.2),
    ("scene-seychelles.jpg", 3.5),
]


def run(cmd: list[str]) -> None:
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stderr or r.stdout, file=sys.stderr)
        raise SystemExit(f"Command failed: {' '.join(cmd[:8])}...")


async def make_voice(mp3: Path) -> None:
    communicate = edge_tts.Communicate(SCRIPT, VOICE, rate=RATE, pitch=PITCH)
    await communicate.save(str(mp3))


def probe_duration(path: Path) -> float:
    pr = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        capture_output=True,
        text=True,
    )
    return float(pr.stdout.strip())


def make_visual(silent_mp4: Path, audio_secs: float) -> None:
    total_planned = sum(d for _, d in CLIPS)
    scale = max(0.9, audio_secs / total_planned)

    made: list[Path] = []
    for i, (name, dur) in enumerate(CLIPS):
        src = MEDIA / name
        if not src.exists():
            raise SystemExit(f"Missing image: {src}")
        dest = WORK / f"clip{i}.mp4"
        d = round(dur * scale, 2)
        frames = max(60, int(d * 30))
        vf = (
            "scale=1920:1080:force_original_aspect_ratio=increase,"
            "crop=1920:1080,"
            f"zoompan=z='min(1.0+0.00045*on,1.05)':x='iw/2-(iw/zoom/2)':"
            f"y='ih/2-(ih/zoom/2)':d={frames}:s=1920x1080:fps=30,"
            "eq=contrast=1.03:saturation=1.05:brightness=0.015,"
            "format=yuv420p"
        )
        run(
            [
                "ffmpeg",
                "-y",
                "-loop",
                "1",
                "-i",
                str(src),
                "-vf",
                vf,
                "-t",
                str(d),
                "-c:v",
                "libx264",
                "-preset",
                "medium",
                "-crf",
                "18",
                "-pix_fmt",
                "yuv420p",
                str(dest),
            ]
        )
        made.append(dest)

    fade = 0.6
    inputs: list[str] = []
    for p in made:
        inputs.extend(["-i", str(p)])

    durs = [probe_duration(p) for p in made]
    filters = [
        f"[0:v][1:v]xfade=transition=fade:duration={fade}:offset={durs[0] - fade:.3f}[v1]"
    ]
    last = "v1"
    offset = durs[0] - fade
    for i in range(2, len(made)):
        offset = offset + durs[i - 1] - fade
        out = f"v{i}"
        filters.append(
            f"[{last}][{i}:v]xfade=transition=fade:duration={fade}:offset={offset:.3f}[{out}]"
        )
        last = out

    run(
        [
            "ffmpeg",
            "-y",
            *inputs,
            "-filter_complex",
            ";".join(filters),
            "-map",
            f"[{last}]",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "18",
            "-pix_fmt",
            "yuv420p",
            str(silent_mp4),
        ]
    )


def mux(video: Path, voice_mp3: Path, out: Path) -> None:
    bed = WORK / "bed.wav"
    run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "lavfi",
            "-i",
            "sine=frequency=164.81:sample_rate=44100:duration=120",
            "-f",
            "lavfi",
            "-i",
            "sine=frequency=196:sample_rate=44100:duration=120",
            "-filter_complex",
            "[0][1]amix=inputs=2:duration=longest,lowpass=f=700,volume=0.02,"
            "afade=t=in:st=0:d=2,afade=t=out:st=100:d=5",
            str(bed),
        ]
    )

    run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(video),
            "-i",
            str(voice_mp3),
            "-i",
            str(bed),
            "-filter_complex",
            "[1:a]volume=1.25,highpass=f=70,lowpass=f=11000,afade=t=in:st=0:d=0.2[voice];"
            "[2:a]volume=1[bed];"
            "[voice][bed]amix=inputs=2:duration=first:dropout_transition=2[a]",
            "-map",
            "0:v",
            "-map",
            "[a]",
            "-c:v",
            "copy",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-shortest",
            "-movflags",
            "+faststart",
            str(out),
        ]
    )


async def main() -> None:
    if OUT_MP4.exists():
        OUT_MP4.unlink()
    if WORK.exists():
        shutil.rmtree(WORK)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    WORK.mkdir(parents=True, exist_ok=True)

    voice = WORK / "narration.mp3"
    print("Recording fluent woman voice...")
    await make_voice(voice)
    audio_secs = probe_duration(voice)
    print(f"Voice length: {audio_secs:.1f}s")

    silent = WORK / "silent.mp4"
    print("Building video...")
    make_visual(silent, audio_secs)

    print("Mixing final file...")
    mux(silent, voice, OUT_MP4)
    shutil.rmtree(WORK, ignore_errors=True)
    print(f"Ready on your PC:\n  {OUT_MP4}")
    print(f"Size: {OUT_MP4.stat().st_size / 1_000_000:.1f} MB")


if __name__ == "__main__":
    asyncio.run(main())
