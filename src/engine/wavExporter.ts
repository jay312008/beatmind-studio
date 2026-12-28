import { Platform } from 'react-native';
import { BeatProject } from '../types/studio';

const NOTE_MAP: Record<string, number> = {
  C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11,
};
const SCALES = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
};

function midiToFreq(m: number) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

function toUtf8Bytes(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

function buildId3TextFrame(frameId: string, text: string): Uint8Array {
  const txtBytes = toUtf8Bytes(text);
  const payload = new Uint8Array(1 + txtBytes.length);
  payload[0] = 3; // UTF-8 encoding
  payload.set(txtBytes, 1);

  const frame = new Uint8Array(10 + payload.length);
  for (let i = 0; i < 4; i++) frame[i] = frameId.charCodeAt(i);
  const view = new DataView(frame.buffer);
  view.setUint32(4, payload.length, false);
  frame.set(payload, 10);
  return frame;
}

function buildId3ApicFrame(mimeType: string, imgBytes: Uint8Array): Uint8Array {
  const mimeBytes = toUtf8Bytes(mimeType);
  // [encoding(1)=0] + mime + [0] + [picType(1)=3 front cover] + [desc 0] + imgBytes
  const payloadLen = 1 + mimeBytes.length + 1 + 1 + 1 + imgBytes.length;
  const payload = new Uint8Array(payloadLen);
  let p = 0;
  payload[p++] = 0;
  payload.set(mimeBytes, p);
  p += mimeBytes.length;
  payload[p++] = 0;
  payload[p++] = 3; // Cover (front)
  payload[p++] = 0; // empty description
  payload.set(imgBytes, p);

  const frame = new Uint8Array(10 + payload.length);
  'APIC'.split('').forEach((c, i) => (frame[i] = c.charCodeAt(0)));
  const view = new DataView(frame.buffer);
  view.setUint32(4, payload.length, false);
  frame.set(payload, 10);
  return frame;
}

function buildId3v23Tag(title: string, artist: string, cover?: { mime: string; bytes: Uint8Array } | null): Uint8Array {
  const frames: Uint8Array[] = [
    buildId3TextFrame('TIT2', title),
    buildId3TextFrame('TPE1', artist || 'Kickwise'),
  ];
  if (cover && cover.bytes.length > 0) {
    frames.push(buildId3ApicFrame(cover.mime, cover.bytes));
  }
  const bodySize = frames.reduce((s, f) => s + f.length, 0);
  const tag = new Uint8Array(10 + bodySize);
  tag[0] = 0x49; // 'I'
  tag[1] = 0x44; // 'D'
  tag[2] = 0x33; // '3'
  tag[3] = 3;    // ID3v2.3
  tag[4] = 0;
  tag[5] = 0;
  // Syncsafe 28-bit size
  tag[6] = (bodySize >> 21) & 0x7f;
  tag[7] = (bodySize >> 14) & 0x7f;
  tag[8] = (bodySize >> 7) & 0x7f;
  tag[9] = bodySize & 0x7f;

  let offset = 10;
  for (const f of frames) {
    tag.set(f, offset);
    offset += f.length;
  }
  return tag;
}

async function fetchCoverBytes(uri?: string | null): Promise<{ mime: string; bytes: Uint8Array } | null> {
  if (!uri) return null;
  try {
    const res = await fetch(uri);
    const blob = await res.blob();
    const ab = await blob.arrayBuffer();
    return {
      mime: blob.type || 'image/jpeg',
      bytes: new Uint8Array(ab),
    };
  } catch {
    return null;
  }
}

function encodeWavWithMetadata(
  buffer: AudioBuffer,
  title: string,
  artist: string,
  cover?: { mime: string; bytes: Uint8Array } | null
): Blob {
  const numCh = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const samples = buffer.length;
  const dataSize = samples * numCh * 2;

  const id3Tag = buildId3v23Tag(title, artist, cover);
  const id3Pad = id3Tag.length % 2;
  const id3ChunkSize = 8 + id3Tag.length + id3Pad;

  const totalFileSize = 44 + dataSize + id3ChunkSize;
  const ab = new ArrayBuffer(totalFileSize);
  const view = new DataView(ab);
  const u8 = new Uint8Array(ab);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, totalFileSize - 8, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numCh * 2, true);
  view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples; i++) {
    for (let ch = 0; ch < numCh; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  // Append RIFF 'id3 ' chunk with Title, Artist & Cover Image (APIC)
  writeStr(offset, 'id3 ');
  view.setUint32(offset + 4, id3Tag.length, true);
  u8.set(id3Tag, offset + 8);

  return new Blob([ab], { type: 'audio/wav' });
}

/**
 * Renders the beat offline and downloads a .wav file with embedded Song Title & Cover Image metadata.
 */
export async function downloadBeatAsWav(
  project: BeatProject,
  title?: string,
  coverImageUri?: string | null
): Promise<boolean> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return false;
  }
  const OAC = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  if (!OAC) return false;

  const songTitle = (title || project.title || 'Kickwise Track').trim();
  const sampleRate = 22050;
  const bpm = project.bpm || 100;
  const stepDur = (60 / bpm) / 4;
  const totalBars = 16;
  const totalSteps = totalBars * 16;
  const durationSec = totalSteps * stepDur + 0.5;

  const ctx = new OAC(1, Math.ceil(sampleRate * durationSec), sampleRate);
  const rootOffset = NOTE_MAP[project.key] || 0;
  const scale = SCALES[project.scale || 'minor'];
  const cp = project.customPlan;
  const prog = cp?.chordProgression?.length ? cp.chordProgression : [0, 5, 3, 4];

  for (let s = 0; s < totalSteps; s++) {
    const t = s * stepDur;
    const stepInBar = s % 16;
    const barIdx = Math.floor(s / 16) % 4;
    const deg = Math.abs(Math.round(prog[barIdx] || 0)) % 7;

    if (project.tracks.chords.enabled && !project.tracks.chords.muted) {
      const hit = cp?.chordRhythm ? !!cp.chordRhythm[stepInBar] : stepInBar === 0 || stepInBar === 6;
      if (hit) {
        const base = 60 + (cp?.chordOctave || 0) + rootOffset;
        [0, 2, 4].forEach((off) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = midiToFreq(base + scale[(deg + off) % 7]);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.12, t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, t + stepDur * 5);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + stepDur * 5 + 0.05);
        });
      }
    }

    if (project.tracks.drums.enabled && !project.tracks.drums.muted) {
      const kickHit = cp?.kick ? !!cp.kick[stepInBar] : stepInBar % 4 === 0;
      if (kickHit) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(145, t);
        osc.frequency.exponentialRampToValueAtTime(40, t + 0.08);
        g.gain.setValueAtTime(0.65, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.27);
      }
    }

    if (project.tracks.bass.enabled && !project.tracks.bass.muted) {
      const bassHit = cp?.bassSteps ? !!cp.bassSteps[stepInBar] : stepInBar === 0 || stepInBar === 10;
      if (bassHit) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = midiToFreq(36 + rootOffset + scale[deg % 7]);
        g.gain.setValueAtTime(0.45, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + stepDur * 3);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + stepDur * 3 + 0.05);
      }
    }
  }

  const [rendered, cover] = await Promise.all([
    ctx.startRendering() as Promise<AudioBuffer>,
    fetchCoverBytes(coverImageUri || project.coverImageUri),
  ]);

  const blob = encodeWavWithMetadata(rendered, songTitle, project.artist || 'You', cover);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${songTitle.replace(/[^a-z0-9-_ ]/gi, '_')}.wav`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}
