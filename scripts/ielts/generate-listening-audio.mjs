#!/usr/bin/env node
// Rebuild the original listening drills with local macOS speech synthesis.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listeningLessons } from '../../src/ielts/speakingListening.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const output = join(root, 'public/audio/ielts');
const manifestPath = join(output, 'manifest.json');
const checkOnly = process.argv.includes('--check');
const rate = 155;
const voiceFor = lesson => lesson.number % 2 === 0 ? 'Samantha' : 'Daniel';
const digest = text => createHash('sha256').update(text, 'utf8').digest('hex');

function run(command, args) {
  return new Promise((resolveRun, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolveRun(stdout.trim()) : reject(new Error(`${command} exited ${code}: ${stderr.slice(-2000)}`)));
  });
}

async function durationOf(path) {
  return Number(await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', path]));
}

async function checkFiles() {
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  let totalBytes = 0;
  let totalSeconds = 0;
  let probeAvailable = true;
  try { await run('ffprobe', ['-version']); } catch (error) { if (error.code === 'ENOENT') probeAvailable = false; else throw error; }
  for (const lesson of listeningLessons) {
    const metadata = manifest.files?.find(item => item.lessonId === lesson.id);
    if (!metadata || metadata.transcriptSha256 !== digest(lesson.practice.transcript)) throw new Error(`${lesson.id}: audio provenance is missing or the transcript changed. Regenerate the recordings.`);
    const path = join(output, `${lesson.id}.mp3`);
    const file = await stat(path);
    if (file.size < 1024 || file.size !== metadata.bytes) throw new Error(`${lesson.id}: missing, empty or changed MP3.`);
    const seconds = probeAvailable ? await durationOf(path) : metadata.durationSeconds;
    if (!Number.isFinite(seconds) || seconds <= 0) throw new Error(`${lesson.id}: invalid audio duration.`);
    totalBytes += file.size;
    totalSeconds += seconds;
    console.log(`${lesson.id}: ${seconds.toFixed(1)} seconds, ${(file.size / 1024).toFixed(0)} KB, transcript matched`);
  }
  if (manifest.files.length !== 15) throw new Error('Expected exactly 15 manifest entries.');
  console.log(`Verified 15 MP3 files: ${(totalBytes / 1024 / 1024).toFixed(2)} MB, ${(totalSeconds / 60).toFixed(1)} minutes${probeAvailable ? ', ffprobe durations checked' : '; ffprobe unavailable, using recorded durations'}.`);
}

async function generate() {
  if (process.platform !== 'darwin') throw new Error('Regeneration requires macOS say plus ffmpeg/ffprobe. Use --check to verify existing recordings on other systems.');
  await run('ffmpeg', ['-version']);
  await run('ffprobe', ['-version']);
  await mkdir(output, { recursive: true });
  const temporary = await mkdtemp(join(tmpdir(), 'lugaish-ielts-audio-'));
  const files = [];
  try {
    for (const lesson of listeningLessons) {
      const transcript = lesson.practice.transcript;
      const textPath = join(temporary, `${lesson.id}.txt`);
      const speechPath = join(temporary, `${lesson.id}.aiff`);
      const mp3Path = join(temporary, `${lesson.id}.mp3`);
      const voice = voiceFor(lesson);
      // Feed the exact authored transcript through a UTF-8 file, never shell interpolation.
      await writeFile(textPath, transcript, 'utf8');
      await run('/usr/bin/say', ['-v', voice, '-r', String(rate), '-f', textPath, '-o', speechPath]);
      await run('ffmpeg', ['-nostdin', '-hide_banner', '-loglevel', 'error', '-y', '-i', speechPath, '-ac', '1', '-ar', '22050', '-codec:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', '-metadata', `title=Lugaish ${lesson.id}`, '-metadata', 'comment=Original synthetic IELTS practice; not an official IELTS recording.', mp3Path]);
      const durationSeconds = await durationOf(mp3Path);
      const file = await stat(mp3Path);
      if (file.size < 1024 || !Number.isFinite(durationSeconds) || durationSeconds <= 0) throw new Error(`${lesson.id}: synthesis produced invalid audio.`);
      await copyFile(mp3Path, join(output, `${lesson.id}.mp3`));
      files.push({ lessonId: lesson.id, file: `${lesson.id}.mp3`, transcriptSha256: digest(transcript), voice, wordsPerMinute: rate, durationSeconds, bytes: file.size });
      console.log(`Generated ${lesson.id}: ${voice}, ${durationSeconds.toFixed(1)} seconds.`);
    }
    await writeFile(manifestPath, `${JSON.stringify({ version: 1, provenance: 'Original Lugaish scripts, locally generated synthetic speech using macOS say. Not official IELTS recordings.', encoding: 'MP3 mono, 22050 Hz, 48 kbps', files }, null, 2)}\n`, 'utf8');
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
  await checkFiles();
}

if (listeningLessons.length !== 15 || new Set(listeningLessons.map(lesson => lesson.id)).size !== 15) throw new Error('Expected exactly 15 unique, complete Listening lessons before processing audio.');
if (process.argv.slice(2).some(arg => arg !== '--check')) throw new Error('Usage: node scripts/ielts/generate-listening-audio.mjs [--check]');
await (checkOnly ? checkFiles() : generate());
