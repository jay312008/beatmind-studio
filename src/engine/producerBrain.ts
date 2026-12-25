import {
  BeatProject,
  Genre,
  MusicalKey,
  MusicalScale,
  ProducerMode,
  StepStage,
  TrackId,
} from '../types/studio';

export interface ProducerResult {
  updatedProject: BeatProject;
  reply: string;
  actionBadges: string[];
  approvalStage?: StepStage;
  autoPlay?: boolean;
}

const GENRE_DEFAULTS: Record<Genre, { bpm: number; key: MusicalKey; scale: MusicalScale; label: string }> = {
  afrobeats: { bpm: 104, key: 'C', scale: 'minor', label: 'Afrobeats' },
  amapiano: { bpm: 113, key: 'F', scale: 'minor', label: 'Amapiano' },
  rnb: { bpm: 88, key: 'D', scale: 'minor', label: 'R&B' },
  trap: { bpm: 136, key: 'G', scale: 'minor', label: 'Trap / Hip-Hop' },
  pop: { bpm: 118, key: 'A', scale: 'major', label: 'Pop' },
};

const STAGE_ORDER: StepStage[] = ['chords', 'drums', 'bass', 'melody', 'arranged'];

function cloneProject(p: BeatProject): BeatProject {
  return {
    ...p,
    vocal: { ...p.vocal },
    tracks: {
      chords: { ...p.tracks.chords },
      drums: { ...p.tracks.drums },
      bass: { ...p.tracks.bass },
      melody: { ...p.tracks.melody },
    },
  };
}

export function advanceStepByStep(
  project: BeatProject,
  currentStage: StepStage | null,
  action: 'approve' | 'variation'
): ProducerResult {
  const next = cloneProject(project);
  const badges: string[] = [];

  if (action === 'variation' && currentStage && currentStage !== 'vocal' && currentStage !== 'arranged') {
    const tId = currentStage as TrackId;
    next.tracks[tId].variation = (next.tracks[tId].variation + 1) % 3;
    next.tracks[tId].enabled = true;
    badges.push(`${next.tracks[tId].label} • Pattern #${next.tracks[tId].variation + 1}`);
    return {
      updatedProject: next,
      reply: `Switched ${next.tracks[tId].label.toLowerCase()} to a fresh groove (#${next.tracks[tId].variation + 1}). Hit Play to hear it against your voice—like this one, or try another?`,
      actionBadges: badges,
      approvalStage: currentStage,
      autoPlay: true,
    };
  }

  const nextIdx = currentStage ? STAGE_ORDER.indexOf(currentStage) + 1 : 0;
  const targetStage = STAGE_ORDER[Math.min(nextIdx, STAGE_ORDER.length - 1)];

  if (targetStage === 'chords') {
    next.tracks.chords.enabled = true;
    badges.push(`${GENRE_DEFAULTS[next.genre].label}`, `${next.bpm} BPM`, `${next.key} ${next.scale}`, 'Piano / Chords ON');
    return {
      updatedProject: next,
      reply: `Step 1: I laid down warm ${GENRE_DEFAULTS[next.genre].label} piano chords in ${next.key} ${next.scale} at ${next.bpm} BPM. Listen with your vocal—if it feels right, tap Approve & Next to build the drums.`,
      actionBadges: badges,
      approvalStage: 'chords',
      autoPlay: true,
    };
  }

  if (targetStage === 'drums') {
    next.tracks.chords.enabled = true;
    next.tracks.drums.enabled = true;
    badges.push('Drums & Bounce ON');
    return {
      updatedProject: next,
      reply: `Step 2: Added the ${GENRE_DEFAULTS[next.genre].label} drum bounce (kick, rimshot, hats & shaker) locked to ${next.bpm} BPM. How's the pocket?`,
      actionBadges: badges,
      approvalStage: 'drums',
      autoPlay: true,
    };
  }

  if (targetStage === 'bass') {
    next.tracks.chords.enabled = true;
    next.tracks.drums.enabled = true;
    next.tracks.bass.enabled = true;
    badges.push('Bass / Log Drum ON');
    return {
      updatedProject: next,
      reply: `Step 3: Brought in the bass & log drum following your ${next.key} ${next.scale} chords. Ready for the top melody pluck, or want to switch the bass groove?`,
      actionBadges: badges,
      approvalStage: 'bass',
      autoPlay: true,
    };
  }

  if (targetStage === 'melody') {
    next.tracks.chords.enabled = true;
    next.tracks.drums.enabled = true;
    next.tracks.bass.enabled = true;
    next.tracks.melody.enabled = true;
    badges.push('Pluck / Melody ON');
    return {
      updatedProject: next,
      reply: `Step 4: Added a light top pluck melody that leaves room for your voice in the center. Approve to lock in the full beat!`,
      actionBadges: badges,
      approvalStage: 'melody',
      autoPlay: true,
    };
  }

  return {
    updatedProject: next,
    reply: `Full beat locked in! Your voice stays untouched on top with cleanup active. Tell me anytime if you want to tweak the tempo, switch instruments, or open Studio View for manual levels.`,
    actionBadges: ['Full Arrangement Ready'],
    approvalStage: 'arranged',
    autoPlay: true,
  };
}

export function processProducerMessage(
  userText: string,
  project: BeatProject,
  mode: ProducerMode,
  currentStage: StepStage | null
): ProducerResult {
  const lower = userText.toLowerCase();
  const next = cloneProject(project);
  const badges: string[] = [];

  // 1. Detect genre
  let detectedGenre: Genre | null = null;
  if (lower.includes('afro')) detectedGenre = 'afrobeats';
  else if (lower.includes('amapiano') || lower.includes('log drum')) detectedGenre = 'amapiano';
  else if (lower.includes('rnb') || lower.includes('r&b') || lower.includes('smooth') || lower.includes('slow jam')) detectedGenre = 'rnb';
  else if (lower.includes('trap') || lower.includes('hip hop') || lower.includes('hip-hop') || lower.includes('rap')) detectedGenre = 'trap';
  else if (lower.includes('pop') || lower.includes('acoustic')) detectedGenre = 'pop';

  if (detectedGenre) {
    next.genre = detectedGenre;
    next.bpm = GENRE_DEFAULTS[detectedGenre].bpm;
    badges.push(`Genre: ${GENRE_DEFAULTS[detectedGenre].label}`, `${next.bpm} BPM`);
  }

  // 2. Detect explicit BPM
  const bpmMatch = lower.match(/\b(\d{2,3})\s*bpm\b/);
  if (bpmMatch) {
    const val = Math.max(65, Math.min(165, parseInt(bpmMatch[1], 10)));
    next.bpm = val;
    badges.push(`${val} BPM`);
  } else if (lower.includes('slower') || lower.includes('slow down')) {
    next.bpm = Math.max(68, next.bpm - 8);
    badges.push(`Tempo: ${next.bpm} BPM`);
  } else if (lower.includes('faster') || lower.includes('speed up') || lower.includes('more energy')) {
    next.bpm = Math.min(160, next.bpm + 8);
    badges.push(`Tempo: ${next.bpm} BPM`);
  }

  // 3. Detect key / mood
  const keyMatch = userText.match(/\b([A-G]#?)\s*(minor|major|min|maj)\b/i);
  if (keyMatch) {
    next.key = keyMatch[1].toUpperCase() as MusicalKey;
    next.scale = keyMatch[2].toLowerCase().startsWith('maj') ? 'major' : 'minor';
    badges.push(`Key: ${next.key} ${next.scale}`);
  } else if (lower.includes('sad') || lower.includes('emotional') || lower.includes('dark')) {
    next.scale = 'minor';
    badges.push('Mood: Minor');
  } else if (lower.includes('happy') || lower.includes('bright') || lower.includes('uplifting')) {
    next.scale = 'major';
    badges.push('Mood: Major');
  }

  // 4. Individual instrument tweaks
  if (lower.includes('piano') || lower.includes('chord')) {
    next.tracks.chords.enabled = true;
    next.tracks.chords.variation = (next.tracks.chords.variation + 1) % 3;
    if (lower.includes('soft') || lower.includes('quiet')) next.tracks.chords.volume = 0.55;
    if (lower.includes('loud') || lower.includes('up')) next.tracks.chords.volume = 0.9;
    badges.push(`Piano updated (#${next.tracks.chords.variation + 1})`);
  }

  if (lower.includes('drum') || lower.includes('bounce') || lower.includes('kick')) {
    next.tracks.drums.enabled = true;
    next.tracks.drums.variation = (next.tracks.drums.variation + 1) % 3;
    if (lower.includes('mute') || lower.includes('drop') || lower.includes('remove')) {
      next.tracks.drums.muted = true;
      badges.push('Drums Muted');
    } else {
      next.tracks.drums.muted = false;
      badges.push(`Drums groove #${next.tracks.drums.variation + 1}`);
    }
  }

  if (lower.includes('bass') || lower.includes('808') || lower.includes('log')) {
    next.tracks.bass.enabled = true;
    next.tracks.bass.variation = (next.tracks.bass.variation + 1) % 3;
    badges.push(`Bass groove #${next.tracks.bass.variation + 1}`);
  }

  if (lower.includes('melody') || lower.includes('pluck') || lower.includes('guitar')) {
    next.tracks.melody.enabled = true;
    next.tracks.melody.variation = (next.tracks.melody.variation + 1) % 3;
    badges.push(`Melody #${next.tracks.melody.variation + 1}`);
  }

  // 5. Vocal polish commands
  if (lower.includes('autotune') || lower.includes('tune') || lower.includes('clean')) {
    next.vocal.noiseCleanup = true;
    next.vocal.autoTuneAmount = lower.includes('more') ? 55 : 30;
    badges.push('Vocal Cleanup ON', `Subtle Tune ${next.vocal.autoTuneAmount}%`);
  }

  // 6. Build full beat vs step-by-step start
  const wantsBuild =
    lower.includes('make') ||
    lower.includes('create') ||
    lower.includes('build') ||
    lower.includes('generate') ||
    lower.includes('beat') ||
    detectedGenre !== null;

  if (wantsBuild && mode === 'step-by-step' && !next.tracks.chords.enabled && !next.tracks.drums.enabled) {
    return advanceStepByStep(next, null, 'approve');
  }

  if (wantsBuild && mode === 'quick') {
    next.tracks.chords.enabled = true;
    next.tracks.drums.enabled = true;
    next.tracks.bass.enabled = true;
    next.tracks.melody.enabled = true;
    badges.push('Full Beat Ready');
    return {
      updatedProject: next,
      reply: `Built a full ${GENRE_DEFAULTS[next.genre].label} beat in ${next.key} ${next.scale} at ${next.bpm} BPM around your vocal. Hit Play to hear it—tell me any instrument you want to tune (piano, drums, bass, or tempo).`,
      actionBadges: badges,
      approvalStage: 'arranged',
      autoPlay: true,
    };
  }

  if (badges.length === 0) {
    // Fallback helpful producer response
    return {
      updatedProject: next,
      reply: `Got it! Tell me the vibe you want (like "Make an Afrobeats beat", "Switch to R&B slower", or "Change the piano chords") and I'll update the beat engine live.`,
      actionBadges: [],
      approvalStage: currentStage ?? undefined,
    };
  }

  return {
    updatedProject: next,
    reply: `Updated the session (${badges.join(' • ')}). Listen back and tell me what to adjust next!`,
    actionBadges: badges,
    approvalStage: currentStage ?? undefined,
    autoPlay: true,
  };
}
