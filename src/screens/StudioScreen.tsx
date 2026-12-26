import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BeatProject, Genre, TrackId } from '../types/studio';

interface Props {
  project: BeatProject;
  isPlaying: boolean;
  activeStep: number;
  activeBar: number;
  onChangeProject: (project: BeatProject) => void;
  onTogglePlay: () => void;
  onOpenProducer: () => void;
  onTriggerDrum: (drum: 'kick' | 'rim' | 'hat' | 'shaker' | 'log') => void;
  onTriggerNote: (midi: number) => void;
}

const TRACKS: { id: TrackId; label: string; short: string; color: string }[] = [
  { id: 'drums', label: 'BEAT', short: 'DRM', color: '#FF4D6D' },
  { id: 'bass', label: 'BASS', short: 'BAS', color: '#9D4EDD' },
  { id: 'chords', label: 'PIANO', short: 'CHD', color: '#00C2FF' },
  { id: 'melody', label: 'LEAD', short: 'MLD', color: '#3B82F6' },
];

const GENRES: { id: Genre; label: string; bpm: number }[] = [
  { id: 'afrobeats', label: 'AFROBEATS', bpm: 104 },
  { id: 'amapiano', label: 'AMAPIANO', bpm: 113 },
  { id: 'rnb', label: 'R&B', bpm: 88 },
  { id: 'trap', label: 'TRAP', bpm: 136 },
  { id: 'pop', label: 'POP', bpm: 118 },
];

const PATTERNS = ['A', 'B', 'C'];
const PAD_ROWS = ['KICK', 'RIM', 'HAT', 'LOG'];
const COLS = [0, 1, 2, 3, 4, 5, 6, 7];

export const StudioScreen: React.FC<Props> = ({
  project,
  isPlaying,
  activeStep,
  activeBar,
  onChangeProject,
  onTogglePlay,
  onOpenProducer,
  onTriggerDrum,
  onTriggerNote,
}) => {
  const [selectedTrack, setSelectedTrack] = useState<TrackId>('drums');
  const [deckMode, setDeckMode] = useState<'sequencer' | 'drums' | 'piano'>('sequencer');
  const [pads, setPads] = useState<Record<string, boolean>>({
    '0-0': true,
    '0-2': true,
    '0-4': true,
    '0-6': true,
    '1-1': true,
    '1-3': true,
    '1-5': true,
    '2-0': true,
    '2-1': true,
    '2-2': true,
    '2-3': true,
    '2-4': true,
    '2-5': true,
    '2-6': true,
    '2-7': true,
    '3-5': true,
    '3-7': true,
  });

  const updateTrack = (id: TrackId, patch: Partial<BeatProject['tracks'][TrackId]>) => {
    onChangeProject({
      ...project,
      tracks: {
        ...project.tracks,
        [id]: { ...project.tracks[id], ...patch },
      },
    });
  };

  const togglePad = (r: number, c: number) => {
    const key = `${r}-${c}`;
    setPads((prev) => ({ ...prev, [key]: !prev[key] }));
    if (!project.tracks[selectedTrack].enabled) {
      updateTrack(selectedTrack, { enabled: true, muted: false });
    }
  };

  const bpmOptions = [project.bpm - 4, project.bpm - 2, project.bpm, project.bpm + 2, project.bpm + 4];
  const playheadPct = ((activeBar * 16 + activeStep) / 64) * 100;
  const activeCol = Math.floor(activeStep / 2) % 8;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Horizontal BPM Ruler (Beat Maker Pro inspired) */}
        <View style={styles.bpmRuler}>
          {bpmOptions.map((val) => {
            const isCenter = val === project.bpm;
            return (
              <TouchableOpacity
                key={val}
                onPress={() => onChangeProject({ ...project, bpm: Math.max(65, Math.min(165, val)) })}
                style={[styles.bpmTick, isCenter && styles.bpmTickActive]}
              >
                <Text style={[styles.bpmNum, isCenter && styles.bpmNumActive]}>{val}</Text>
                {isCenter && <Text style={styles.bpmTag}>BPM</Text>}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Genre Bar */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.genreBar}
        >
          {GENRES.map((g) => {
            const active = project.genre === g.id;
            return (
              <TouchableOpacity
                key={g.id}
                onPress={() => onChangeProject({ ...project, genre: g.id, bpm: g.bpm })}
                style={[styles.genreChip, active && styles.genreChipActive]}
              >
                <Text style={[styles.genreChipText, active && styles.genreChipTextActive]}>
                  {g.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Multi-Track Colored Arrangement Timeline (BandLab / Beat Maker Pro inspired) */}
        <View style={styles.timelineBox}>
          {/* Bar Numbers */}
          <View style={styles.barHeader}>
            {[1, 2, 3, 4].map((b) => (
              <Text
                key={b}
                style={[styles.barNum, isPlaying && activeBar === b - 1 && styles.barNumActive]}
              >
                {b}
              </Text>
            ))}
          </View>

          <View style={styles.lanesWrap}>
            {/* Vocal Track Row */}
            <View style={styles.laneRow}>
              {[0, 1, 2, 3].map((bar) => (
                <View
                  key={bar}
                  style={[
                    styles.clipBlock,
                    project.vocal.uri && !project.vocal.muted
                      ? { backgroundColor: '#F43F5E' }
                      : styles.clipEmpty,
                  ]}
                >
                  {bar === 0 && (
                    <Text style={styles.clipTag}>
                      {project.vocal.uri ? 'VOX' : 'NO VOX'}
                    </Text>
                  )}
                  <View style={styles.miniWave}>
                    {[4, 10, 14, 8, 12, 6, 11].map((h, i) => (
                      <View
                        key={i}
                        style={[
                          styles.waveStick,
                          { height: h, opacity: project.vocal.uri ? 0.85 : 0.2 },
                        ]}
                      />
                    ))}
                  </View>
                </View>
              ))}
            </View>

            {/* 4 Colored Instrument Lanes */}
            {TRACKS.map((t) => {
              const state = project.tracks[t.id];
              const active = state.enabled && !state.muted;
              return (
                <TouchableOpacity
                  key={t.id}
                  activeOpacity={0.85}
                  onPress={() => {
                    setSelectedTrack(t.id);
                    updateTrack(t.id, { enabled: !state.enabled });
                  }}
                  style={styles.laneRow}
                >
                  {[0, 1, 2, 3].map((bar) => (
                    <View
                      key={bar}
                      style={[
                        styles.clipBlock,
                        active ? { backgroundColor: t.color } : styles.clipEmpty,
                        selectedTrack === t.id && active && styles.clipSelected,
                      ]}
                    >
                      <Text style={[styles.clipTag, !active && { color: '#475569' }]}>
                        {PATTERNS[state.variation % 3]}
                      </Text>
                      <View style={styles.miniNotes}>
                        {[0, 1, 2, 3].map((n) => (
                          <View
                            key={n}
                            style={[
                              styles.noteDot,
                              { opacity: active ? 0.9 : 0.15 },
                            ]}
                          />
                        ))}
                      </View>
                    </View>
                  ))}
                </TouchableOpacity>
              );
            })}

            {/* Crisp White Vertical Playhead Line */}
            {isPlaying && (
              <View
                pointerEvents="none"
                style={[styles.playhead, { left: `${playheadPct}%` }]}
              />
            )}
          </View>
        </View>

        {/* Instrument Selector Strip (BEAT / BASS / PIANO / LEAD) */}
        <View style={styles.instTabs}>
          {TRACKS.map((t) => {
            const sel = selectedTrack === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                onPress={() => setSelectedTrack(t.id)}
                style={[styles.instTab, sel && { backgroundColor: t.color }]}
              >
                <Text style={[styles.instTabText, sel && styles.instTabTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Pattern Bank Row (A / B / C + Mute / Solo) */}
        <View style={styles.bankRow}>
          {PATTERNS.map((p, idx) => {
            const active = project.tracks[selectedTrack].variation === idx;
            return (
              <TouchableOpacity
                key={p}
                onPress={() => updateTrack(selectedTrack, { variation: idx, enabled: true })}
                style={[styles.bankBtn, active && styles.bankBtnActive]}
              >
                <Text style={[styles.bankText, active && styles.bankTextActive]}>{p}</Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            onPress={() =>
              updateTrack(selectedTrack, { muted: !project.tracks[selectedTrack].muted })
            }
            style={[
              styles.msBtn,
              project.tracks[selectedTrack].muted && { backgroundColor: '#F43F5E' },
            ]}
          >
            <Text style={styles.bankTextActive}>M</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() =>
              updateTrack(selectedTrack, { solo: !project.tracks[selectedTrack].solo })
            }
            style={[
              styles.msBtn,
              project.tracks[selectedTrack].solo && { backgroundColor: '#D2F865' },
            ]}
          >
            <Text
              style={[
                styles.bankTextActive,
                project.tracks[selectedTrack].solo && { color: '#090B11' },
              ]}
            >
              S
            </Text>
          </TouchableOpacity>
        </View>

        {/* Deck Mode Switcher: Step Sequencer / Live Drum Pads / Piano Keys */}
        <View style={styles.deckSwitch}>
          {(['sequencer', 'drums', 'piano'] as const).map((m) => (
            <TouchableOpacity
              key={m}
              onPress={() => setDeckMode(m)}
              style={[styles.deckBtn, deckMode === m && styles.deckBtnActive]}
            >
              <Text style={[styles.deckBtnText, deckMode === m && styles.deckBtnTextActive]}>
                {m === 'sequencer' ? 'STEP GRID' : m === 'drums' ? 'DRUM PADS' : 'PIANO KEYS'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {deckMode === 'sequencer' && (
          <View style={styles.padMatrix}>
            {PAD_ROWS.map((rowLabel, r) => (
              <View key={rowLabel} style={styles.padRow}>
                <Text style={styles.padRowLabel}>{rowLabel}</Text>
                <View style={styles.padCols}>
                  {COLS.map((c) => {
                    const on = !!pads[`${r}-${c}`];
                    const isNow = isPlaying && activeCol === c;
                    const activeColor =
                      TRACKS.find((t) => t.id === selectedTrack)?.color || '#FF4D6D';
                    return (
                      <TouchableOpacity
                        key={c}
                        onPress={() => {
                          togglePad(r, c);
                          const drumMap = ['kick', 'rim', 'hat', 'log'] as const;
                          onTriggerDrum(drumMap[r]);
                        }}
                        style={[
                          styles.padCell,
                          on && { backgroundColor: `${activeColor}CC`, borderColor: activeColor },
                          isNow && styles.padCellPlayhead,
                        ]}
                      />
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
        )}

        {deckMode === 'drums' && (
          <View style={styles.drumGrid}>
            {[
              { id: 'kick' as const, label: 'KICK', color: '#FF4D6D' },
              { id: 'rim' as const, label: 'RIMSHOT', color: '#F59E0B' },
              { id: 'hat' as const, label: 'HI-HAT', color: '#00C2FF' },
              { id: 'shaker' as const, label: 'SHAKER', color: '#10B981' },
              { id: 'log' as const, label: 'LOG DRUM', color: '#9D4EDD' },
            ].map((d) => (
              <TouchableOpacity
                key={d.id}
                onPress={() => onTriggerDrum(d.id)}
                style={[styles.drumPad, { borderColor: d.color, backgroundColor: `${d.color}22` }]}
              >
                <Text style={[styles.drumPadText, { color: d.color }]}>{d.label}</Text>
                <Text style={styles.drumPadSub}>TAP TO HIT</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {deckMode === 'piano' && (
          <View style={styles.pianoRow}>
            {[
              { label: 'C', midi: 60 },
              { label: 'D', midi: 62 },
              { label: 'E', midi: 64 },
              { label: 'F', midi: 65 },
              { label: 'G', midi: 67 },
              { label: 'A', midi: 69 },
              { label: 'B', midi: 71 },
              { label: 'C5', midi: 72 },
            ].map((k) => (
              <TouchableOpacity
                key={k.midi}
                onPress={() => onTriggerNote(k.midi)}
                style={styles.pianoKey}
              >
                <Text style={styles.pianoKeyText}>{k.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Floating AI+ Producer Button (Image 5 inspired) */}
      <TouchableOpacity onPress={onOpenProducer} style={styles.aiFab}>
        <Text style={styles.aiFabText}>AI+</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090A0F' },
  content: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 110 },
  bpmRuler: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    marginBottom: 6,
  },
  bpmTick: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 5,
    borderRadius: 8,
  },
  bpmTickActive: {
    borderWidth: 1.5,
    borderColor: '#F8FAFC',
    backgroundColor: '#161924',
  },
  bpmNum: { color: '#475569', fontSize: 13, fontWeight: '700' },
  bpmNumActive: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  bpmTag: { color: '#94A3B8', fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  genreBar: { gap: 6, paddingBottom: 10 },
  genreChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#141722',
    borderWidth: 1,
    borderColor: '#23283A',
  },
  genreChipActive: { backgroundColor: '#D2F865', borderColor: '#D2F865' },
  genreChipText: { color: '#94A3B8', fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  genreChipTextActive: { color: '#090A0F' },
  timelineBox: {
    backgroundColor: '#11131C',
    borderRadius: 16,
    padding: 8,
    borderWidth: 1,
    borderColor: '#1E2233',
    marginBottom: 12,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingBottom: 6,
  },
  barNum: { color: '#475569', fontSize: 10, fontWeight: '800' },
  barNumActive: { color: '#D2F865' },
  lanesWrap: { position: 'relative', gap: 5 },
  laneRow: { flexDirection: 'row', gap: 4 },
  clipBlock: {
    flex: 1,
    height: 36,
    borderRadius: 7,
    paddingHorizontal: 6,
    paddingVertical: 4,
    justifyContent: 'space-between',
  },
  clipEmpty: {
    backgroundColor: '#191C28',
    borderWidth: 1,
    borderColor: '#232738',
  },
  clipSelected: {
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  clipTag: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  miniWave: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 14 },
  waveStick: { width: 2, backgroundColor: '#fff', borderRadius: 1 },
  miniNotes: { flexDirection: 'row', gap: 3, alignItems: 'center' },
  noteDot: { width: 8, height: 3, borderRadius: 2, backgroundColor: '#FFFFFF' },
  playhead: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: '#FFFFFF',
  },
  instTabs: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  instTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#141722',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#23283A',
  },
  instTabText: { color: '#94A3B8', fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  instTabTextActive: { color: '#FFFFFF' },
  bankRow: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  bankBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#141722',
    alignItems: 'center',
  },
  bankBtnActive: { backgroundColor: '#FF4D6D' },
  bankText: { color: '#94A3B8', fontSize: 12, fontWeight: '800' },
  bankTextActive: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  msBtn: {
    width: 38,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#1E2233',
    alignItems: 'center',
  },
  padMatrix: {
    backgroundColor: '#11131C',
    borderRadius: 16,
    padding: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: '#1E2233',
  },
  padRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  padRowLabel: { width: 34, color: '#64748B', fontSize: 9, fontWeight: '800' },
  padCols: { flex: 1, flexDirection: 'row', gap: 5 },
  padCell: {
    flex: 1,
    height: 34,
    borderRadius: 7,
    backgroundColor: '#1A1E2B',
    borderWidth: 1,
    borderColor: '#262B3D',
  },
  padCellPlayhead: {
    borderColor: '#D2F865',
    borderWidth: 2,
  },
  aiFab: {
    position: 'absolute',
    right: 16,
    bottom: 92,
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#141722',
    borderWidth: 2,
    borderColor: '#FF4D6D',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },
  aiFabText: { color: '#FF4D6D', fontSize: 15, fontWeight: '900' },
  deckSwitch: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  deckBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#141722',
    borderWidth: 1,
    borderColor: '#23283A',
    alignItems: 'center',
  },
  deckBtnActive: {
    backgroundColor: '#D2F865',
    borderColor: '#D2F865',
  },
  deckBtnText: { color: '#94A3B8', fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  deckBtnTextActive: { color: '#090A0F' },
  drumGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  drumPad: {
    width: '48%',
    height: 74,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drumPadText: { fontSize: 14, fontWeight: '900', letterSpacing: 0.8 },
  drumPadSub: { color: '#94A3B8', fontSize: 9, fontWeight: '700', marginTop: 4 },
  pianoRow: {
    flexDirection: 'row',
    gap: 4,
    height: 120,
    backgroundColor: '#11131C',
    padding: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E2233',
  },
  pianoKey: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 10,
  },
  pianoKeyText: { color: '#090A0F', fontSize: 11, fontWeight: '900' },
});
