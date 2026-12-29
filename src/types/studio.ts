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

export interface InstrumentBank {
  keys: 'rhodes' | 'grand_piano' | 'synth_pad' | 'acoustic_guitar' | 'organ' | 'dark_bell';
  bass: 'log_drum' | 'sub_808' | 'funk_bass' | 'reese_bass';
  drums: 'afro_kit' | 'trap_kit' | 'boombap_kit' | 'amapiano_kit';
  lead: 'marimba' | 'synth_lead' | 'flute' | 'brass_stab';
}

export interface CustomSongPlan {
  chordProgression: number[]; // 4 scale degrees (0..6)
  chordRhythm: number[]; // 16 steps (0 or 1)
  chordOctave: number; // -12, 0, or 12
  kick: number[]; // 16 steps (0 or 1)
  rim: number[]; // 16 steps (0 or 1)
  hat: number[]; // 16 steps (0 or 1)
  shaker: number[]; // 16 steps (0 or 1)
  log: number[]; // 16 steps (0 or 1)
  bassSteps: number[]; // 16 steps (0 or 1)
  melodySteps: number[]; // 16 steps (-1 for rest, 0..7 for scale degree)
  melodyOctave: number; // -12, 0, or 12
  instrumentBank?: InstrumentBank;
}

export interface SongArrangementSection {
  name: string; // e.g. 'Intro', 'Verse 1', 'Hook 1', 'Verse 2', 'Bridge', 'Final Hook', 'Outro'
  bars: number;
  tracks: TrackId[];
}

export interface BeatProject {
  id: string;
  title: string;
  artist: string;
  albumId: string | null;
  coverColor: string;
  coverImageUri?: string | null;
  genre: Genre;
  bpm: number;
  key: MusicalKey;
  scale: MusicalScale;
  swing: number;
  activeSection: SongSection;
  tracks: Record<TrackId, TrackState>;
  vocal: VocalState;
  mix: MixFxState;
  customPlan?: CustomSongPlan;
  arrangement?: SongArrangementSection[];
  durationSeconds?: number;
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
  coverImageUri?: string | null;
  durationSec: number;
  vocalUri: string | null;
  lyrics: string;
  favorite: boolean;
  customPlan?: CustomSongPlan;
  arrangement?: SongArrangementSection[];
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
