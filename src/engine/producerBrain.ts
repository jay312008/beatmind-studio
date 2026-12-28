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

export const GENRE_BRAINS: Record<
  Genre,
  { bpm: number; key: MusicalKey; scale: MusicalScale; label: string; color: string }
> = {
  afrobeats: { bpm: 102, key: 'C', scale: 'minor', label: 'Afrobeats', color: '#D2F865' },
  amapiano: { bpm: 113, key: 'F', scale: 'minor', label: 'Amapiano', color: '#9D4EDD' },
  makossa: { bpm: 122, key: 'G', scale: 'major', label: 'Makossa', color: '#F59E0B' },
  bikutsi: { bpm: 132, key: 'A', scale: 'minor', label: 'Bikutsi', color: '#FF4D6D' },
  rnb: { bpm: 88, key: 'D', scale: 'minor', label: 'R&B', color: '#00C2FF' },
  trap: { bpm: 138, key: 'G', scale: 'minor', label: 'Trap', color: '#EF4444' },
  drill: { bpm: 142, key: 'C', scale: 'minor', label: 'Drill', color: '#6366F1' },
  boombap: { bpm: 92, key: 'E', scale: 'minor', label: 'Boom Bap', color: '#F97316' },
  gospel: { bpm: 78, key: 'F', scale: 'major', label: 'Gospel', color: '#FACC15' },
  lofi: { bpm: 80, key: 'A', scale: 'minor', label: 'Lo-Fi', color: '#14B8A6' },
  dancehall: { bpm: 100, key: 'B', scale: 'minor', label: 'Dancehall', color: '#10B981' },
  house: { bpm: 124, key: 'C', scale: 'minor', label: 'House', color: '#3B82F6' },
};

const STAGE_ORDER: StepStage[] = ['chords', 'drums', 'bass', 'melody', 'arranged'];

function cloneProject(p: BeatProject): BeatProject {
  return {
    ...p,
    vocal: { ...p.vocal },
    mix: { ...p.mix },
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
    if (next.tracks[tId].locked) {
      return {
        updatedProject: next,
        reply: `${next.tracks[tId].label} is locked—unlock it in Studio if you want me to change it.`,
        actionBadges: ['Track Locked'],
        approvalStage: currentStage,
      };
    }
    next.tracks[tId].variation = (next.tracks[tId].variation + 1) % 3;
    next.tracks[tId].enabled = true;
    badges.push(`${next.tracks[tId].label} • Var #${next.tracks[tId].variation + 1}`);
    return {
      updatedProject: next,
      reply: `Switched ${next.tracks[tId].label.toLowerCase()} to Variation #${next.tracks[tId].variation + 1}. Listen against your vocal!`,
      actionBadges: badges,
      approvalStage: currentStage,
      autoPlay: true,
    };
  }

  const nextIdx = currentStage ? STAGE_ORDER.indexOf(currentStage) + 1 : 0;
  const targetStage = STAGE_ORDER[Math.min(nextIdx, STAGE_ORDER.length - 1)];
  const gInfo = GENRE_BRAINS[next.genre] || GENRE_BRAINS.afrobeats;

  if (targetStage === 'chords') {
    if (!next.tracks.chords.locked) next.tracks.chords.enabled = true;
    badges.push(gInfo.label, `${next.bpm} BPM`, `${next.key} ${next.scale}`, 'Keys ON');
    return {
      updatedProject: next,
      reply: `Step 1: Built ${gInfo.label} chords in ${next.key} ${next.scale} at ${next.bpm} BPM. Tap Approve & Next when ready for drums.`,
      actionBadges: badges,
      approvalStage: 'chords',
      autoPlay: true,
    };
  }

  if (targetStage === 'drums') {
    if (!next.tracks.drums.locked) next.tracks.drums.enabled = true;
    badges.push('Drums & Perc ON');
    return {
      updatedProject: next,
      reply: `Step 2: Added ${gInfo.label} drums & percussion locked to ${next.bpm} BPM.`,
      actionBadges: badges,
      approvalStage: 'drums',
      autoPlay: true,
    };
  }

  if (targetStage === 'bass') {
    if (!next.tracks.bass.locked) next.tracks.bass.enabled = true;
    badges.push('Bass / Log Drum ON');
    return {
      updatedProject: next,
      reply: `Step 3: Layered ${gInfo.label} bass & log drum following your ${next.key} ${next.scale} harmony.`,
      actionBadges: badges,
      approvalStage: 'bass',
      autoPlay: true,
    };
  }

  if (targetStage === 'melody') {
    if (!next.tracks.melody.locked) next.tracks.melody.enabled = true;
    badges.push('Lead / Pluck ON');
    return {
      updatedProject: next,
      reply: `Step 4: Added counter-melody pluck leaving center space for your voice.`,
      actionBadges: badges,
      approvalStage: 'melody',
      autoPlay: true,
    };
  }

  return {
    updatedProject: next,
    reply: `Full arrangement locked! You can tweak any note in Editors, record in Vocals, or save this song to your Library.`,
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

  let detectedGenre: Genre | null = null;
  if (lower.includes('afro')) detectedGenre = 'afrobeats';
  else if (lower.includes('amapiano') || lower.includes('log drum')) detectedGenre = 'amapiano';
  else if (lower.includes('makossa')) detectedGenre = 'makossa';
  else if (lower.includes('bikutsi')) detectedGenre = 'bikutsi';
  else if (lower.includes('rnb') || lower.includes('r&b')) detectedGenre = 'rnb';
  else if (lower.includes('drill')) detectedGenre = 'drill';
  else if (lower.includes('boom bap') || lower.includes('boombap')) detectedGenre = 'boombap';
  else if (lower.includes('trap') || lower.includes('hip hop')) detectedGenre = 'trap';
  else if (lower.includes('gospel')) detectedGenre = 'gospel';
  else if (lower.includes('lofi') || lower.includes('lo-fi')) detectedGenre = 'lofi';
  else if (lower.includes('dancehall')) detectedGenre = 'dancehall';
  else if (lower.includes('house')) detectedGenre = 'house';

  if (detectedGenre) {
    next.genre = detectedGenre;
    next.bpm = GENRE_BRAINS[detectedGenre].bpm;
    badges.push(GENRE_BRAINS[detectedGenre].label, `${next.bpm} BPM`);
  }

  const bpmMatch = lower.match(/\b(\d{2,3})\s*bpm\b/);
  if (bpmMatch) {
    next.bpm = Math.max(65, Math.min(165, parseInt(bpmMatch[1], 10)));
    badges.push(`${next.bpm} BPM`);
  } else if (lower.includes('slower') || lower.includes('slow')) {
    next.bpm = Math.max(68, next.bpm - 8);
    badges.push(`${next.bpm} BPM`);
  } else if (lower.includes('faster') || lower.includes('harder') || lower.includes('energy')) {
    next.bpm = Math.min(160, next.bpm + 6);
    badges.push(`${next.bpm} BPM`);
  }

  if (lower.includes('sad') || lower.includes('dark') || lower.includes('love')) {
    next.scale = 'minor';
    badges.push('Minor Mood');
  } else if (lower.includes('happy') || lower.includes('bright') || lower.includes('gospel')) {
    next.scale = 'major';
    badges.push('Major Mood');
  }

  if ((lower.includes('piano') || lower.includes('chord') || lower.includes('guitar')) && !next.tracks.chords.locked) {
    next.tracks.chords.enabled = true;
    next.tracks.chords.variation = (next.tracks.chords.variation + 1) % 3;
    badges.push(`Keys Var #${next.tracks.chords.variation + 1}`);
  }
  if ((lower.includes('drum') || lower.includes('harder') || lower.includes('bounce')) && !next.tracks.drums.locked) {
    next.tracks.drums.enabled = true;
    next.tracks.drums.variation = (next.tracks.drums.variation + 1) % 3;
    badges.push(`Drums Var #${next.tracks.drums.variation + 1}`);
  }
  if ((lower.includes('bass') || lower.includes('808') || lower.includes('log')) && !next.tracks.bass.locked) {
    next.tracks.bass.enabled = true;
    next.tracks.bass.variation = (next.tracks.bass.variation + 1) % 3;
    badges.push(`Bass Var #${next.tracks.bass.variation + 1}`);
  }

  const wantsBuild =
    lower.includes('make') ||
    lower.includes('create') ||
    lower.includes('build') ||
    lower.includes('beat') ||
    detectedGenre !== null;

  if (wantsBuild && mode === 'quick') {
    (['chords', 'drums', 'bass', 'melody'] as TrackId[]).forEach((id) => {
      if (!next.tracks[id].locked) next.tracks[id].enabled = true;
    });
    badges.push('Full Beat Ready');
    const gInfo = GENRE_BRAINS[next.genre];
    return {
      updatedProject: next,
      reply: `Built a full ${gInfo.label} song plan (${next.bpm} BPM • ${next.key} ${next.scale}). Locked tracks were untouched.`,
      actionBadges: badges,
      approvalStage: 'arranged',
      autoPlay: true,
    };
  }

  if (wantsBuild && mode === 'step-by-step' && !currentStage) {
    return advanceStepByStep(next, null, 'approve');
  }

  return {
    updatedProject: next,
    reply:
      badges.length > 0
        ? `Updated your session (${badges.join(' • ')}). Listen back and tell me what to refine next!`
        : `Tell me what to change (e.g. "Make the drums harder", "Switch to Makossa 122 BPM", or "Slow it to 90 and make it darker").`,
    actionBadges: badges,
    approvalStage: currentStage ?? undefined,
    autoPlay: badges.length > 0,
  };
}

export interface AIModelOption {
  id: string;
  label: string;
  tag: string;
}

export const AI_MODELS: AIModelOption[] = [
  { id: 'nvidia/nemotron-3.5-lightning-30b-a3b', label: 'Nemotron 3.5 Lightning', tag: 'Fastest • 800ms' },
  { id: 'z-ai/glm-5.3-flash', label: 'GLM 5.3 Flash', tag: 'Z-AI • Creative' },
  { id: 'qwen/qwen4-35b-a3b', label: 'Qwen 4 35B', tag: 'Alibaba • Deep' },
  { id: 'thinkingmachines/inkling-2-mini', label: 'Inkling 2 Mini', tag: 'Fast • Compact' },
  { id: 'offline', label: 'Kickwise Offline Brain', tag: '0ms • No Internet' },
];

const BACKEND_PROXY_URL = 'https://kickwise-ai-proxy-16505566015.europe-west1.run.app/api/produce';

export async function callLiveProducerLLM(
  userText: string,
  project: BeatProject,
  mode: ProducerMode,
  currentStage: StepStage | null,
  _apiKey: string,
  selectedModel: string = AI_MODELS[0].id,
  history: { role: 'user' | 'assistant'; content: string }[] = [],
  stashedTracks: TrackId[] = []
): Promise<ProducerResult & { stashedTrack?: TrackId; combinedAll?: boolean; snapshotLabel?: string }> {
  if (selectedModel === 'offline') {
    return processProducerMessage(userText, project, mode, currentStage);
  }

  try {
    const entropySeed = Math.floor(Math.random() * 9000) + 1000;
    const prevBank = project.customPlan?.instrumentBank;
    const prevInfo = prevBank
      ? `Previous beat used: ${project.genre} at ${project.bpm} BPM in ${project.key} ${project.scale}, instruments=${JSON.stringify(prevBank)}. You MUST pick a DIFFERENT key, chordProgression, drum groove, and instrumentBank unless the artist asks to keep the same sound.`
      : 'No beat created yet. Compose something fresh and authentic to the requested style.';
    const systemPrompt = `You are Kickwise, a world-class music producer and composer controlling a live multi-track synthesizer engine.
Current mode: "${mode}". Saved step-by-step layers: [${stashedTracks.join(', ') || 'none'}]. Creativity seed: #${entropySeed}.
${prevInfo}

Respond ONLY in valid JSON with this exact schema:
{
  "reply": "Your natural, helpful producer response",
  "action": "chat|set_layer|combine_all|quick_beat",
  "targetTrack": "chords|drums|bass|melody|null",
  "genre": "afrobeats|amapiano|makossa|bikutsi|rnb|trap|drill|boombap|gospel|lofi|dancehall|house",
  "bpm": <integer 68..155 matching the requested vibe>,
  "key": "C|C#|D|D#|E|F|F#|G|G#|A|A#|B",
  "scale": "minor|major",
  "enableTracks": ["chords", "drums", "bass", "melody"],
  "snapshotLabel": "Unique descriptive title of this beat",
  "badges": ["Genre", "Key", "BPM", "Lead Instrument"],
  "customPlan": {
    "instrumentBank": {
      "keys": "rhodes|grand_piano|synth_pad|acoustic_guitar|organ|dark_bell",
      "bass": "log_drum|sub_808|funk_bass|reese_bass",
      "drums": "afro_kit|trap_kit|boombap_kit|amapiano_kit",
      "lead": "marimba|synth_lead|flute|brass_stab"
    },
    "chordProgression": <4 scale degree ints 0..6, e.g. [0,3,4,5] or [5,3,0,4] or [1,4,0,5]>,
    "chordRhythm": <16 ints 0 or 1 controlling when chords strike>,
    "chordOctave": <-1, 0, or 1>,
    "kick": <16 ints 0 or 1>,
    "rim": <16 ints 0 or 1>,
    "hat": <16 ints 0 or 1>,
    "shaker": <16 ints 0 or 1>,
    "log": <16 ints 0 or 1>,
    "bassSteps": <16 ints 0 or 1>,
    "melodySteps": <16 ints: -1 for rest, or 0..7 for scale degree>,
    "melodyOctave": <-1, 0, or 1>
  }
}

CRITICAL RULES BY MODE:
${
  mode === 'step-by-step'
    ? `YOU ARE IN STEP-BY-STEP PRODUCER MODE:
1. Act like a real human studio producer collaborating with a singer. DO NOT generate audio on every reply!
2. When the artist first asks for a song/beat (e.g. "make me a sad song") or shares a vocal idea: set "action": "chat" (NO audio yet). Give them a short, clear step-by-step plan (e.g. Step 1: Chords/Piano, Step 2: Drums, Step 3: Bass/808, Step 4: Melody, Step 5: Full Song) and offer 2-3 concrete options for Step 1 so they can choose.
3. When the artist picks an option or asks to hear a specific layer (e.g. "option 1", "let me hear the piano", "use that"): set "action": "set_layer", set "targetTrack" to that single layer, and include "customPlan" so they hear ONLY that layer and can approve it or ask for another variation. In your reply, ask if they like it and preview options for the next step.
4. When the artist asks a normal question or chats casually: set "action": "chat" (NO audio) and answer helpfully.
5. ONLY when all layers are approved OR the artist explicitly says "round up", "combine", "finish", "put it together", or "give me the full song": set "action": "combine_all" with all tracks enabled and a complete "customPlan" to deliver the full multi-minute song (1-3+ minutes).`
    : `YOU ARE IN QUICK BEAT MODE:
1. For greetings ("hi", "hello", "hey") or pure questions: set "action": "chat" (NO audio).
2. Whenever the artist asks for a song or beat: IMMEDIATELY set "action": "quick_beat" with all tracks enabled and a brand-new "customPlan" so the full multi-minute song plays right away.`
}

INSTRUMENT BANK RULES (ALWAYS match the genre & never repeat the same sound):
- Trap / Drill / Hip-Hop: 130-145 BPM, trap_kit + sub_808 + dark_bell + synth_lead.
- Boom Bap: 86-96 BPM, boombap_kit + reese_bass + grand_piano + flute.
- R&B / Sad / Soul: 72-92 BPM, boombap_kit + reese_bass + synth_pad or grand_piano + flute.
- Afrobeats: 98-112 BPM, afro_kit + log_drum + rhodes + marimba.
- Amapiano: 110-116 BPM, amapiano_kit + log_drum + rhodes + flute.
- Makossa / Bikutsi: 118-136 BPM, afro_kit + funk_bass + acoustic_guitar + brass_stab.
- Gospel: 70-85 BPM, boombap_kit + funk_bass + organ + brass_stab.
Never modify locked tracks.`;

    const recentHistory = history.slice(-8);

    const res = await fetch(BACKEND_PROXY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: selectedModel,
        messages: [
          { role: 'system', content: systemPrompt },
          ...recentHistory,
          {
            role: 'user',
            content: `[Mode=${mode}] ${userText}`,
          },
        ],
      }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const errDetail = data?.error?.message || data?.error || data?.detail || `HTTP ${res.status}`;
      return {
        updatedProject: project,
        reply: `AI Error (${res.status}): ${typeof errDetail === 'string' ? errDetail : JSON.stringify(errDetail)}`,
        actionBadges: ['Error'],
        approvalStage: currentStage ?? undefined,
        autoPlay: false,
      };
    }

    const msgObj = data?.choices?.[0]?.message;
    const raw = (msgObj?.content || '').trim();
    if (!raw) {
      return {
        updatedProject: project,
        reply: `AI Error: Model returned empty content (finish_reason: ${data?.choices?.[0]?.finish_reason || 'unknown'}).`,
        actionBadges: ['Empty Response'],
        approvalStage: currentStage ?? undefined,
        autoPlay: false,
      };
    }

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return {
        updatedProject: project,
        reply: raw,
        actionBadges: ['Live AI'],
        approvalStage: currentStage ?? undefined,
        autoPlay: false,
      };
    }

    const parsed = JSON.parse(jsonMatch[0]);
    const next = cloneProject(project);
    const lowerUser = userText.toLowerCase().trim();
    const wantsFinish = /\b(round up|combine|put .* together|full song|finish|give me the song|join all|merge)\b/i.test(lowerUser);

    let action: string = parsed.action || 'chat';
    if (wantsFinish) {
      action = 'combine_all';
    } else if (mode === 'quick' && userText.startsWith('[Quick Create]')) {
      action = 'quick_beat';
    }

    const shouldUpdate = action !== 'chat';
    let stashedTrack: TrackId | undefined;
    let combinedAll = false;

    if (shouldUpdate) {
      if (parsed.genre && parsed.genre in GENRE_BRAINS) next.genre = parsed.genre;
      if (typeof parsed.bpm === 'number') next.bpm = Math.max(65, Math.min(165, Math.round(parsed.bpm)));
      if (parsed.key) next.key = parsed.key;
      if (parsed.scale === 'minor' || parsed.scale === 'major') next.scale = parsed.scale;
      if (parsed.customPlan && typeof parsed.customPlan === 'object') {
        next.customPlan = {
          ...(next.customPlan || {}),
          ...parsed.customPlan,
        };
      }

      // Compute full-song multi-minute arrangement (e.g. 2.5 to 4+ minutes)
      const minMatch = userText.toLowerCase().match(/(\d+(?:\.\d+)?)\s*(?:min|minute)/);
      const requestedMins =
        typeof parsed.durationMinutes === 'number'
          ? parsed.durationMinutes
          : minMatch
            ? parseFloat(minMatch[1])
            : userText.toLowerCase().includes('longer') || userText.toLowerCase().includes('full song')
              ? 3.0
              : 2.5;
      const targetMins = Math.max(1.0, Math.min(5.0, requestedMins));
      const secPerBar = (60 / next.bpm) * 4;
      const totalBars = Math.max(32, Math.round((targetMins * 60) / secPerBar / 4) * 4);
      const introBars = 4;
      const outroBars = 8;
      const bridgeBars = 8;
      const mainBars = Math.max(16, totalBars - introBars - outroBars - bridgeBars);
      const part = Math.max(4, Math.floor(mainBars / 4 / 4) * 4);

      if (action === 'set_layer' && parsed.targetTrack && parsed.targetTrack in next.tracks) {
        const tId = parsed.targetTrack as TrackId;
        stashedTrack = tId;
        (['chords', 'drums', 'bass', 'melody'] as TrackId[]).forEach((id) => {
          if (!next.tracks[id].locked) {
            next.tracks[id].enabled = id === tId || stashedTracks.includes(id);
            next.tracks[id].muted = false;
            if (id === tId) {
              next.tracks[id].variation = (next.tracks[id].variation + 1) % 3;
            }
          }
        });
        next.arrangement = [{ name: 'Layer Preview', bars: 16, tracks: [tId, ...stashedTracks] }];
        next.durationSeconds = Math.round(16 * secPerBar);
      } else {
        if (action === 'combine_all') combinedAll = true;
        const list: TrackId[] =
          action === 'combine_all'
            ? (stashedTracks.length > 0 ? stashedTracks : ['chords', 'drums', 'bass', 'melody'])
            : Array.isArray(parsed.enableTracks)
              ? parsed.enableTracks
              : ['chords', 'drums', 'bass', 'melody'];
        (['chords', 'drums', 'bass', 'melody'] as TrackId[]).forEach((id) => {
          if (!next.tracks[id].locked) {
            next.tracks[id].enabled = list.includes(id) || id === 'chords' || id === 'drums' || id === 'bass';
            next.tracks[id].muted = false;
            next.tracks[id].variation = (next.tracks[id].variation + 1) % 3;
          }
        });
        next.arrangement = [
          { name: 'Intro', bars: introBars, tracks: ['chords'] },
          { name: 'Verse 1', bars: part, tracks: ['chords', 'drums', 'bass'] },
          { name: 'Hook 1', bars: part, tracks: ['chords', 'drums', 'bass', 'melody'] },
          { name: 'Verse 2', bars: part, tracks: ['chords', 'drums', 'bass'] },
          { name: 'Bridge', bars: bridgeBars, tracks: ['chords', 'melody'] },
          { name: 'Final Hook', bars: part, tracks: ['chords', 'drums', 'bass', 'melody'] },
          { name: 'Outro', bars: outroBars, tracks: ['chords', 'bass'] },
        ];
        const actualBars = next.arrangement.reduce((s, a) => s + a.bars, 0);
        next.durationSeconds = Math.round(actualBars * secPerBar);
      }
    }

    const durLabel = next.durationSeconds
      ? `${Math.floor(next.durationSeconds / 60)}:${String(next.durationSeconds % 60).padStart(2, '0')}`
      : '';

    return {
      updatedProject: next,
      reply: parsed.reply || raw,
      actionBadges:
        Array.isArray(parsed.badges) && shouldUpdate
          ? ['Live AI', ...(durLabel ? [durLabel] : []), ...parsed.badges]
          : ['Live AI'],
      approvalStage: shouldUpdate ? (currentStage ?? 'arranged') : (currentStage ?? undefined),
      autoPlay: shouldUpdate,
      stashedTrack,
      combinedAll,
      snapshotLabel: shouldUpdate
        ? `${parsed.snapshotLabel || GENRE_BRAINS[next.genre].label}${durLabel ? ` (${durLabel})` : ''}`
        : undefined,
    };
  } catch (err: any) {
    return {
      updatedProject: project,
      reply: `Network / AI Error: ${err?.message || String(err)}`,
      actionBadges: ['Error'],
      approvalStage: currentStage ?? undefined,
      autoPlay: false,
    };
  }
}
