import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const media = path.join(root, "public", "media");
const work = path.join(media, "_advert_work");
const outMp4 = path.join(media, "pinsc-advert.mp4");

fs.mkdirSync(work, { recursive: true });

const narration = [
  "PinSC. Live civic pins for Seychelles.",
  "When a leak appears, a blackout hits, traffic stalls, or a road breaks — neighbours feel it first.",
  "Open the hub. Choose Dilo, Kouran, Lari, or Trou.",
  "See open issues on a live map. Pin what needs fixing. Ask for guidance in English or Kreol.",
  "Community tips. Safety first. Not an official utility ticket — a shared live picture for the islands.",
  "PinSC. See it. Pin it. Help the next neighbour.",
].join(" ");

const wav = path.join(work, "narration.wav");

// Windows SAPI female voice → WAV
const ps = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.Rate = -1
$voices = $synth.GetInstalledVoices() | ForEach-Object { $_.VoiceInfo }
$female = $voices | Where-Object { $_.Gender -eq 'Female' -and $_.Culture.Name -like 'en*' } | Select-Object -First 1
if (-not $female) { $female = $voices | Where-Object { $_.Gender -eq 'Female' } | Select-Object -First 1 }
if ($female) { $synth.SelectVoice($female.Name) }
$synth.SetOutputToWaveFile('${wav.replace(/'/g, "''")}')
$synth.Speak([string]@'
${narration.replace(/'/g, "''")}
'@)
$synth.Dispose()
`;

const speak = spawnSync("powershell.exe", ["-NoProfile", "-Command", ps], {
  encoding: "utf8",
});
if (speak.status !== 0) {
  console.error(speak.stderr || speak.stdout);
  process.exit(1);
}

function ff(...args) {
  const r = spawnSync("ffmpeg", ["-y", ...args], { encoding: "utf8" });
  if (r.status !== 0) {
    console.error(r.stderr);
    throw new Error(`ffmpeg failed: ${args.join(" ")}`);
  }
}

const clips = [
  { file: "scene-seychelles.jpg", dur: 3.2 },
  { file: "pinsc-hub.png", dur: 3.6 },
  { file: "scene-tropic.jpg", dur: 2.8 },
  { file: "pinsc-dilo.png", dur: 3.8 },
  { file: "scene-coast.jpg", dur: 2.8 },
  { file: "pinsc-kouran.png", dur: 3.8 },
  { file: "scene-seychelles.jpg", dur: 3.0 },
];

const made = [];
clips.forEach((c, i) => {
  const src = path.join(media, c.file);
  if (!fs.existsSync(src)) throw new Error(`missing ${c.file}`);
  const dest = path.join(work, `clip${i}.mp4`);
  // Ken Burns-ish slow zoom + letterbox to 1920x1080
  ff(
    "-loop",
    "1",
    "-i",
    src,
    "-vf",
    `scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,zoompan=z='min(zoom+0.0008,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${Math.round(c.dur * 30)}:s=1920x1080:fps=30,format=yuv420p`,
    "-t",
    String(c.dur),
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    dest,
  );
  made.push(dest);
});

const listFile = path.join(work, "concat.txt");
fs.writeFileSync(
  listFile,
  made.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n"),
);

const silent = path.join(work, "silent.mp4");
ff(
  "-f",
  "concat",
  "-safe",
  "0",
  "-i",
  listFile,
  "-c:v",
  "libx264",
  "-pix_fmt",
  "yuv420p",
  "-r",
  "30",
  silent,
);

// Soft bed: gentle low tone under narration (sine pad)
const bed = path.join(work, "bed.wav");
ff(
  "-f",
  "lavfi",
  "-i",
  "sine=frequency=196:sample_rate=44100:duration=30",
  "-f",
  "lavfi",
  "-i",
  "sine=frequency=293.66:sample_rate=44100:duration=30",
  "-filter_complex",
  "[0][1]amix=inputs=2:duration=longest,volume=0.045,afade=t=in:st=0:d=1.2,afade=t=out:st=26:d=3",
  bed,
);

ff(
  "-i",
  silent,
  "-i",
  wav,
  "-i",
  bed,
  "-filter_complex",
  "[1:a]volume=1.15,afade=t=in:st=0:d=0.4[voice];[2:a]volume=1[bed];[voice][bed]amix=inputs=2:duration=first:dropout_transition=2[a]",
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
  outMp4,
);

console.log("Wrote", outMp4);
console.log("bytes", fs.statSync(outMp4).size);
