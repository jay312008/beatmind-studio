export type Genre =
  | 'afrobeats'
  | 'amapiano'
  | 'makossa'
  | 'bikutsi'
  | 'rnb'
  | 'trap'
  | 'drill'
  | 'boombap'
  | 'gospel'
  | 'lofi'
  | 'dancehall'
  | 'house';

export type MusicalKey = 'C' | 'C#' | 'D' | 'D#' | 'E' | 'F' | 'F#' | 'G' | 'G#' | 'A' | 'A#' | 'B';
export type MusicalScale = 'minor' | 'major';
export type SongSection = 'intro' | 'verse' | 'hook' | 'bridge' | 'outro';
export type ProducerMode = 'quick' | 'step-by-step';
export type StepStage = 'vocal' | 'chords' | 'drums' | 'bass' | 'melody' | 'arranged';
export type TrackId = 'chords' | 'drums' | 'bass' | 'melody';

export interface TrackState {
  id: TrackId;
  label: string;
  enabled: boolean;
  muted: boolean;
  solo: boolean;
  locked: boolean;
  volume: number; // 0..1
  variation: number; // 0..2
}

export interface VocalState {
  uri: string | null;
  name: string | null;
  durationMs: number;
  volume: number;
  muted: boolean;
  noiseCleanup: boolean;
  autoTuneAmount: number;
  lyrics: string;
}

export interface MixFxState {
  fx: number; // 0..100
  master: number; // 0..100
  eq: number; // 0..100
}

export interface BeatProject {
  id: string;
  title: string;
  artist: string;
  albumId: string | null;
  coverColor: string;
  genre: Genre;
  bpm: number;
  key: MusicalKey;
  scale: MusicalScale;
  swing: number;
  activeSection: SongSection;
  tracks: Record<TrackId, TrackState>;
  vocal: VocalState;
  mix: MixFxState;
  createdAt: number;
}

export interface SavedSong {
  id: string;
  title: string;
  artist: string;
  albumId: string | null;
  genre: Genre;
  bpm: number;
  key: MusicalKey;
  scale: MusicalScale;
  coverColor: string;
  coverAccent: string;
  durationSec: number;
  vocalUri: string | null;
  lyrics: string;
  favorite: boolean;
  createdAt: number;
}

export interface Album {
  id: string;
  title: string;
  coverColor: string;
  coverAccent: string;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'producer';
  text: string;
  timestamp: number;
  actionBadges?: string[];
  approvalStage?: StepStage;
  beatSnapshot?: BeatProject;
  snapshotLabel?: string;
}

export const INITIAL_PROJECT: BeatProject = {
  id: 'proj-initial',
  title: 'Untitled Session',
  artist: 'You',
  albumId: null,
  coverColor: '#D2F865',
  genre: 'afrobeats',
  bpm: 100,
  key: 'C',
  scale: 'minor',
  swing: 0.05,
  activeSection: 'intro',
  tracks: {
    chords: {
      id: 'chords',
      label: 'Piano / Keys',
      enabled: false,
      muted: false,
      solo: false,
      locked: false,
      volume: 0.8,
      variation: 0,
    },
    drums: {
      id: 'drums',
      label: 'Drums & Perc',
      enabled: false,
      muted: false,
      solo: false,
      locked: false,
      volume: 0.85,
      variation: 0,
    },
    bass: {
      id: 'bass',
      label: 'Log / 808 Bass',
      enabled: false,
      muted: false,
      solo: false,
      locked: false,
      volume: 0.82,
      variation: 0,
    },
    melody: {
      id: 'melody',
      label: 'Synth / Pluck',
      enabled: false,
      muted: false,
      solo: false,
      locked: false,
      volume: 0.65,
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
    autoTuneAmount: 0,
    lyrics: '',
  },
  mix: {
    fx: 30,
    master: 85,
    eq: 50,
  },
  createdAt: Date.now(),
};
