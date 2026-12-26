// Self-contained Web Audio API multi-track beat synthesizer & sequencer.
// Runs inside a hidden WebView so Expo works on Android, iOS, and Expo Go with zero native C++ audio build issues.
export const BEAT_ENGINE_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="background:#000;margin:0;">
<script>
(function() {
  const NOTE_MAP = { 'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11 };
  const SCALES = {
    minor: [0, 2, 3, 5, 7, 8, 10],
    major: [0, 2, 4, 5, 7, 9, 11]
  };

  // 4-bar chord progressions as scale degrees (0-indexed)
  const PROGRESSIONS = {
    afrobeats: [[0, 5, 3, 4], [0, 3, 5, 4], [5, 3, 0, 4]],
    amapiano:  [[0, 5, 3, 4], [1, 4, 0, 5], [0, 2, 5, 4]],
    rnb:       [[1, 4, 0, 5], [0, 5, 1, 4], [3, 2, 1, 0]],
    trap:      [[0, 5, 0, 4], [0, 3, 0, 5], [0, 0, 5, 4]],
    pop:       [[0, 4, 5, 3], [5, 3, 0, 4], [0, 3, 5, 4]]
  };

  // 16-step drum patterns per genre (kick, rim/snare, hat, shaker, log)
  const DRUMS = {
    afrobeats: [
      { k:[1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0], r:[0,0,0,1, 0,0,1,0, 0,0,0,1, 0,0,1,0], h:[1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0], s:[1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1], l:[0,0,0,0, 0,0,0,0, 0,0,1,0, 0,1,0,0] },
      { k:[1,0,0,1, 0,0,1,0, 1,0,0,0, 0,0,1,0], r:[0,0,0,1, 0,0,1,0, 0,0,0,1, 0,1,0,0], h:[0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,1], s:[1,0,1,1, 1,0,1,1, 1,0,1,1, 1,0,1,1], l:[0,0,0,0, 0,0,1,0, 0,0,0,1, 0,0,1,0] },
      { k:[1,0,0,0, 0,0,1,0, 1,0,0,0, 1,0,0,0], r:[0,0,1,0, 0,0,0,1, 0,0,1,0, 0,0,1,0], h:[1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,0], s:[1,1,0,1, 1,1,0,1, 1,1,0,1, 1,1,0,1], l:[1,0,0,0, 0,0,0,0, 0,0,1,0, 0,0,0,1] }
    ],
    amapiano: [
      { k:[1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0], r:[0,0,0,0, 0,0,1,0, 0,0,0,0, 0,0,1,0], h:[0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0], s:[1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1], l:[0,0,0,1, 0,0,1,0, 0,1,0,0, 1,0,1,0] },
      { k:[1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0], r:[0,0,0,1, 0,0,0,0, 0,0,0,1, 0,0,1,0], h:[0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0], s:[1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1], l:[1,0,0,1, 0,0,0,1, 0,0,1,0, 0,1,0,1] },
      { k:[1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0], r:[0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0], h:[1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0], s:[1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1], l:[0,0,1,0, 0,1,0,0, 1,0,0,1, 0,0,1,0] }
    ],
    rnb: [
      { k:[1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0], r:[0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0], h:[1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1], s:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0], l:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0] },
      { k:[1,0,0,0, 0,0,1,0, 0,1,0,0, 0,0,0,0], r:[0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0], h:[1,0,1,1, 1,0,1,0, 1,0,1,1, 1,0,1,0], s:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0], l:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0] },
      { k:[1,0,0,0, 0,0,0,0, 1,0,1,0, 0,0,0,0], r:[0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0], h:[1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0], s:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0], l:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0] }
    ],
    trap: [
      { k:[1,0,0,0, 0,0,0,0, 0,0,1,0, 0,0,0,0], r:[0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0], h:[1,1,1,1, 1,1,1,0, 1,1,1,1, 1,1,1,1], s:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0], l:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0] },
      { k:[1,0,0,1, 0,0,0,0, 0,0,1,0, 0,1,0,0], r:[0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0], h:[1,1,1,1, 1,0,1,1, 1,1,1,1, 1,1,0,1], s:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0], l:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0] },
      { k:[1,0,0,0, 0,0,1,0, 0,0,0,0, 0,0,1,0], r:[0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0], h:[1,0,1,1, 1,0,1,1, 1,0,1,1, 1,1,1,1], s:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0], l:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0] }
    ],
    pop: [
      { k:[1,0,0,0, 0,0,0,0, 1,0,1,0, 0,0,0,0], r:[0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0], h:[1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0], s:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0], l:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0] },
      { k:[1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0], r:[0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0], h:[1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0], s:[0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0], l:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0] },
      { k:[1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,0], r:[0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0], h:[1,1,1,0, 1,1,1,0, 1,1,1,0, 1,1,1,0], s:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0], l:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0] }
    ]
  };

  let ctx = null;
  let noiseBuf = null;
  let isPlaying = false;
  let stepIndex = 0;
  let timer = null;
  let project = null;

  function ensureAudio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      const len = ctx.sampleRate * 0.5;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function isTrackAudible(id) {
    if (!project || !project.tracks || !project.tracks[id]) return false;
    const t = project.tracks[id];
    if (!t.enabled || t.muted) return false;
    const anySolo = Object.values(project.tracks).some(tr => tr.solo);
    if (anySolo && !t.solo) return false;
    return true;
  }

  function playKick(time, vol) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);
    gain.gain.setValueAtTime(0.95 * vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(time); osc.stop(time + 0.3);
  }

  function playRim(time, vol) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, time);
    osc.frequency.exponentialRampToValueAtTime(320, time + 0.035);
    gain.gain.setValueAtTime(0.55 * vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(time); osc.stop(time + 0.07);

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 1800;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32 * vol, time);
    ng.gain.exponentialRampToValueAtTime(0.001, time + 0.07);
    src.connect(f); f.connect(ng); ng.connect(ctx.destination);
    src.start(time); src.stop(time + 0.08);
  }

  function playHat(time, vol) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 7500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22 * vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start(time); src.stop(time + 0.05);
  }

  function playShaker(time, vol, accent) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 2.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime((accent ? 0.16 : 0.08) * vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start(time); src.stop(time + 0.06);
  }

  function playLogDrum(time, midiNote, vol) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const base = midiToFreq(midiNote);
    osc.frequency.setValueAtTime(base * 2.1, time);
    osc.frequency.exponentialRampToValueAtTime(base, time + 0.045);
    g.gain.setValueAtTime(0.75 * vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(time); osc.stop(time + 0.3);
  }

  function playChord(time, midiNotes, dur, vol) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1750, time);
    filter.frequency.exponentialRampToValueAtTime(650, time + dur);
    filter.connect(ctx.destination);

    midiNotes.forEach(n => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = midiToFreq(n);
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(0.14 * vol, time + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(g); g.connect(filter);
      osc.start(time); osc.stop(time + dur + 0.05);
    });
  }

  function playBass(time, midiNote, dur, vol) {
    const osc = ctx.createOscillator();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = midiToFreq(midiNote);
    f.type = 'lowpass'; f.frequency.value = 340;
    g.gain.setValueAtTime(0.55 * vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(f); f.connect(g); g.connect(ctx.destination);
    osc.start(time); osc.stop(time + dur + 0.05);
  }

  function playPluck(time, midiNote, vol) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = midiToFreq(midiNote);
    g.gain.setValueAtTime(0.22 * vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(time); osc.stop(time + 0.25);
  }

  function getArrangementInfo(absBar) {
    if (!project || !Array.isArray(project.arrangement) || project.arrangement.length === 0) {
      return { totalBars: 4, sectionName: 'LOOP', allowedTracks: null };
    }
    let totalBars = 0;
    for (let i = 0; i < project.arrangement.length; i++) {
      totalBars += project.arrangement[i].bars || 4;
    }
    const barMod = absBar % Math.max(1, totalBars);
    let cursor = 0;
    for (let i = 0; i < project.arrangement.length; i++) {
      const sec = project.arrangement[i];
      const len = sec.bars || 4;
      if (barMod < cursor + len) {
        return { totalBars, sectionName: sec.name || 'SECTION', allowedTracks: sec.tracks || null };
      }
      cursor += len;
    }
    return { totalBars, sectionName: 'OUTRO', allowedTracks: null };
  }

  function tick() {
    if (!isPlaying || !project) return;
    ensureAudio();
    const now = ctx.currentTime + 0.02;
    const stepInBar = stepIndex % 16;
    const absBar = Math.floor(stepIndex / 16);
    const barIndex = absBar % 4;
    const arrInfo = getArrangementInfo(absBar);
    const totalSteps = arrInfo.totalBars * 16;

    const genre = project.genre || 'afrobeats';
    const rootOffset = NOTE_MAP[project.key] || 0;
    const scale = SCALES[project.scale || 'minor'];
    const cp = project.customPlan || null;
    const progList = PROGRESSIONS[genre] || PROGRESSIONS.afrobeats;
    const prog = (cp && Array.isArray(cp.chordProgression) && cp.chordProgression.length >= 4)
      ? cp.chordProgression
      : progList[(project.tracks.chords.variation || 0) % progList.length];
    const deg = Math.abs(Math.round(prog[barIndex] || 0)) % 7;

    const stepDur = (60 / (project.bpm || 104)) / 4;
    const allow = (id) => !arrInfo.allowedTracks || arrInfo.allowedTracks.includes(id);

    // 1. Chords / Piano
    if (isTrackAudible('chords') && allow('chords')) {
      const vol = project.tracks.chords.volume;
      const shouldHit = (cp && Array.isArray(cp.chordRhythm) && cp.chordRhythm.length === 16)
        ? !!cp.chordRhythm[stepInBar]
        : (stepInBar === 0 || (genre === 'afrobeats' && stepInBar === 6) || (genre === 'amapiano' && stepInBar === 10));
      if (shouldHit) {
        const oct = (cp && typeof cp.chordOctave === 'number') ? cp.chordOctave : 0;
        const baseMidi = 60 + oct + rootOffset;
        const root = baseMidi + scale[deg % 7];
        const third = baseMidi + scale[(deg + 2) % 7] + ((deg + 2) >= 7 ? 12 : 0);
        const fifth = baseMidi + scale[(deg + 4) % 7] + ((deg + 4) >= 7 ? 12 : 0);
        const seventh = baseMidi + scale[(deg + 6) % 7] + ((deg + 6) >= 7 ? 12 : 0);
        playChord(now, [root, third, fifth, seventh], stepDur * 5.5, vol);
      }
    }

    // 2. Drums
    if (isTrackAudible('drums') && allow('drums')) {
      const vol = project.tracks.drums.volume;
      const dList = DRUMS[genre] || DRUMS.afrobeats;
      const d = dList[(project.tracks.drums.variation || 0) % dList.length];
      const kickArr = (cp && Array.isArray(cp.kick) && cp.kick.length === 16) ? cp.kick : d.k;
      const rimArr = (cp && Array.isArray(cp.rim) && cp.rim.length === 16) ? cp.rim : d.r;
      const hatArr = (cp && Array.isArray(cp.hat) && cp.hat.length === 16) ? cp.hat : d.h;
      const shakerArr = (cp && Array.isArray(cp.shaker) && cp.shaker.length === 16) ? cp.shaker : d.s;
      if (kickArr[stepInBar]) playKick(now, vol);
      if (rimArr[stepInBar]) playRim(now, vol);
      if (hatArr[stepInBar]) playHat(now, vol);
      if (shakerArr[stepInBar]) playShaker(now, vol, stepInBar % 4 === 0);
    }

    // 3. Bass / Log Drum
    if (isTrackAudible('bass') && allow('bass')) {
      const vol = project.tracks.bass.volume;
      const bassRoot = 36 + rootOffset + scale[deg % 7];
      const dList = DRUMS[genre] || DRUMS.afrobeats;
      const d = dList[(project.tracks.bass.variation || 0) % dList.length];
      const logArr = (cp && Array.isArray(cp.log) && cp.log.length === 16) ? cp.log : d.l;
      const bassArr = (cp && Array.isArray(cp.bassSteps) && cp.bassSteps.length === 16) ? cp.bassSteps : null;
      if (logArr[stepInBar]) {
        playLogDrum(now, bassRoot + 12, vol);
      } else if (bassArr ? bassArr[stepInBar] : (stepInBar === 0 || stepInBar === 6 || stepInBar === 10)) {
        playBass(now, bassRoot, stepDur * 3.2, vol);
      }
    }

    // 4. Melody / Pluck
    if (isTrackAudible('melody') && allow('melody')) {
      const vol = project.tracks.melody.volume;
      const melOct = (cp && typeof cp.melodyOctave === 'number') ? cp.melodyOctave : 0;
      if (cp && Array.isArray(cp.melodySteps) && cp.melodySteps.length === 16) {
        const mDeg = cp.melodySteps[stepInBar];
        if (typeof mDeg === 'number' && mDeg >= 0) {
          const midi = 72 + melOct + rootOffset + scale[Math.round(mDeg) % 7];
          playPluck(now, midi, vol);
        }
      } else {
        const melodySteps = [0, 3, 6, 10, 14];
        const idx = melodySteps.indexOf(stepInBar);
        if (idx !== -1) {
          const noteDeg = (deg + idx * 2 + (project.tracks.melody.variation || 0)) % 7;
          const midi = 72 + melOct + rootOffset + scale[noteDeg];
          playPluck(now, midi, vol);
        }
      }
    }

    const elapsedSec = Math.floor(stepIndex * stepDur);
    const totalSec = Math.floor(totalSteps * stepDur);

    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'STEP',
        step: stepInBar,
        bar: barIndex,
        absBar,
        totalBars: arrInfo.totalBars,
        sectionName: arrInfo.sectionName,
        elapsedSec,
        totalSec
      }));
    }

    stepIndex = (stepIndex + 1) % totalSteps;
    const ms = Math.max(60, Math.round(stepDur * 1000));
    timer = setTimeout(tick, ms);
  }

  function handleMsg(raw) {
    try {
      const msg = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (msg.type === 'UPDATE_PROJECT') {
        project = msg.project;
      } else if (msg.type === 'PLAY') {
        if (msg.project) project = msg.project;
        ensureAudio();
        if (!isPlaying) {
          isPlaying = true;
          stepIndex = 0;
          tick();
        }
      } else if (msg.type === 'STOP') {
        isPlaying = false;
        if (timer) clearTimeout(timer);
        timer = null;
      } else if (msg.type === 'SEEK') {
        if (typeof msg.bar === 'number') {
          stepIndex = Math.max(0, Math.floor(msg.bar) * 16);
        }
      } else if (msg.type === 'TRIGGER_DRUM') {
        ensureAudio();
        const now = ctx.currentTime + 0.01;
        if (msg.drum === 'kick') playKick(now, 0.95);
        else if (msg.drum === 'rim') playRim(now, 0.9);
        else if (msg.drum === 'hat') playHat(now, 0.85);
        else if (msg.drum === 'shaker') playShaker(now, 0.9, true);
        else if (msg.drum === 'log') playLogDrum(now, 48, 0.95);
      } else if (msg.type === 'TRIGGER_NOTE') {
        ensureAudio();
        const now = ctx.currentTime + 0.01;
        playChord(now, [msg.midi], 0.45, 0.9);
      }
    } catch (e) {}
  }

  window.addEventListener('message', (e) => handleMsg(e.data));
  document.addEventListener('message', (e) => handleMsg(e.data));
})();
</script>
</body>
</html>`;
