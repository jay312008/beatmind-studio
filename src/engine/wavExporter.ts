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

function encodeWav(buffer: AudioBuffer): Blob {
  const numCh = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const samples = buffer.length;
  const dataSize = samples * numCh * 2;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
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
  return new Blob([ab], { type: 'audio/wav' });
}

/**
 * Renders the current beat offline via OfflineAudioContext and triggers a real .wav download on web.
 */
export async function downloadBeatAsWav(project: BeatProject, filename?: string): Promise<boolean> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return false;
  }
  const OAC = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  if (!OAC) return false;

  const sampleRate = 22050;
  const bpm = project.bpm || 100;
  const stepDur = (60 / bpm) / 4;
  const totalBars = 16; // 16-bar crisp WAV export (~35-45s)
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

  const rendered: AudioBuffer = await ctx.startRendering();
  const blob = encodeWav(rendered);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(filename || project.title || 'kickwise-beat').replace(/[^a-z0-9-_]/gi, '_')}.wav`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}
