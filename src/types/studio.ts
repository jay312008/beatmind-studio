export type Genre = 'afrobeats' | 'amapiano' | 'rnb' | 'trap' | 'pop';

export type MusicalKey = 'C' | 'C#' | 'D' | 'D#' | 'E' | 'F' | 'F#' | 'G' | 'G#' | 'A' | 'A#' | 'B';
export type MusicalScale = 'minor' | 'major';

export type ProducerMode = 'quick' | 'step-by-step';

export type StepStage = 'vocal' | 'chords' | 'drums' | 'bass' | 'melody' | 'arranged';

export type TrackId = 'chords' | 'drums' | 'bass' | 'melody';

export interface TrackState {
  id: TrackId;
  label: string;
  enabled: boolean;
  muted: boolean;
  solo: boolean;
  volume: number; // 0..1
  variation: number; // 0..2
}

export interface VocalState {
  uri: string | null;
  name: string | null;
  durationMs: number;
  volume: number; // 0..1
  muted: boolean;
  noiseCleanup: boolean;
  autoTuneAmount: number; // 0..100 (subtle pitch polish target)
}

export interface BeatProject {
  title: string;
  genre: Genre;
  bpm: number;
  key: MusicalKey;
  scale: MusicalScale;
  swing: number; // 0..0.3
  tracks: Record<TrackId, TrackState>;
  vocal: VocalState;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'producer';
  text: string;
  timestamp: number;
  actionBadges?: string[];
  approvalStage?: StepStage;
}

export const INITIAL_PROJECT: BeatProject = {
  title: 'Untitled Freestyle',
  genre: 'afrobeats',
  bpm: 104,
  key: 'C',
  scale: 'minor',
  swing: 0.08,
  tracks: {
    chords: {
      id: 'chords',
      label: 'Piano / Chords',
      enabled: false,
      muted: false,
      solo: false,
      volume: 0.78,
      variation: 0,
    },
    drums: {
      id: 'drums',
      label: 'Drums & Bounce',
      enabled: false,
      muted: false,
      solo: false,
      volume: 0.85,
      variation: 0,
    },
    bass: {
      id: 'bass',
      label: 'Bass / Log Drum',
      enabled: false,
      muted: false,
      solo: false,
      volume: 0.8,
      variation: 0,
    },
    melody: {
      id: 'melody',
      label: 'Pluck / Melody',
      enabled: false,
      muted: false,
      solo: false,
      volume: 0.62,
      variation: 0,
    },
  },
  vocal: {
    uri: null,
    name: null,
    durationMs: 0,
    volume: 1.0,
    muted: false,
    noiseCleanup: true,
    autoTuneAmount: 25,
  },
};
