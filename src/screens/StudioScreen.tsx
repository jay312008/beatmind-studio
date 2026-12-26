import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BeatProject, SongSection, TrackId } from '../types/studio';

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

const TRACKS: {
  id: TrackId;
  label: string;
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: 'drums', label: 'Drums', color: '#FF4D6D', icon: 'disc' },
  { id: 'bass', label: 'Bass', color: '#9D4EDD', icon: 'pulse' },
  { id: 'chords', label: 'Keys', color: '#00C2FF', icon: 'musical-notes' },
  { id: 'melody', label: 'Lead', color: '#10B981', icon: 'sparkles' },
];

const SECTIONS: SongSection[] = ['intro', 'verse', 'hook', 'bridge', 'outro'];
const PATTERNS = ['A', 'B', 'C'];
const PAD_ROWS = ['KICK', 'RIM', 'HAT', 'LOG'];
const STEPS_16 = Array.from({ length: 16 }, (_, i) => i);

// Full 2-Octave Playable Piano (C4 to B5 = 24 semitones)
const TWO_OCTAVE_KEYS = [
  { label: 'C4', midi: 60, sharp: false },
  { label: 'C#', midi: 61, sharp: true },
  { label: 'D4', midi: 62, sharp: false },
  { label: 'D#', midi: 63, sharp: true },
  { label: 'E4', midi: 64, sharp: false },
  { label: 'F4', midi: 65, sharp: false },
  { label: 'F#', midi: 66, sharp: true },
  { label: 'G4', midi: 67, sharp: false },
  { label: 'G#', midi: 68, sharp: true },
  { label: 'A4', midi: 69, sharp: false },
  { label: 'A#', midi: 70, sharp: true },
  { label: 'B4', midi: 71, sharp: false },
  { label: 'C5', midi: 72, sharp: false },
  { label: 'C#', midi: 73, sharp: true },
  { label: 'D5', midi: 74, sharp: false },
  { label: 'D#', midi: 75, sharp: true },
  { label: 'E5', midi: 76, sharp: false },
  { label: 'F5', midi: 77, sharp: false },
  { label: 'F#', midi: 78, sharp: true },
  { label: 'G5', midi: 79, sharp: false },
  { label: 'G#', midi: 80, sharp: true },
  { label: 'A5', midi: 81, sharp: false },
  { label: 'A#', midi: 82, sharp: true },
  { label: 'B5', midi: 83, sharp: false },
];

// 16 Drum Pads (4x4) including African Percussion
const DRUM_PADS_16: {
  id: string;
  label: string;
  sound: 'kick' | 'rim' | 'hat' | 'shaker' | 'log';
  color: string;
}[] = [
  { id: 'p1', label: 'KICK', sound: 'kick', color: '#FF4D6D' },
  { id: 'p2', label: 'RIMSHOT', sound: 'rim', color: '#F59E0B' },
  { id: 'p3', label: 'HI-HAT', sound: 'hat', color: '#00C2FF' },
  { id: 'p4', label: 'SHAKER', sound: 'shaker', color: '#10B981' },
  { id: 'p5', label: 'LOG DRUM', sound: 'log', color: '#9D4EDD' },
  { id: 'p6', label: 'DJEMBE', sound: 'kick', color: '#F97316' },
  { id: 'p7', label: 'TALKING', sound: 'log', color: '#D2F865' },
  { id: 'p8', label: 'CONGA', sound: 'rim', color: '#3B82F6' },
  { id: 'p9', label: 'CLAP', sound: 'rim', color: '#EC4899' },
  { id: 'p10', label: 'OPEN HAT', sound: 'hat', color: '#06B6D4' },
  { id: 'p11', label: '808 SUB', sound: 'log', color: '#8B5CF6' },
  { id: 'p12', label: 'WOODBLK', sound: 'rim', color: '#EAB308' },
  { id: 'p13', label: 'TOM HI', sound: 'kick', color: '#EF4444' },
  { id: 'p14', label: 'TOM LO', sound: 'log', color: '#6366F1' },
  { id: 'p15', label: 'BALAFON', sound: 'rim', color: '#22C55E' },
  { id: 'p16', label: 'CRASH', sound: 'shaker', color: '#F43F5E' },
];

export const StudioScreen: React.FC<Props> = ({
  project,
  isPlaying,
  activeStep,
  activeBar,
  onChangeProject,
  onOpenProducer,
  onTriggerDrum,
  onTriggerNote,
}) => {
  const [selectedTrack, setSelectedTrack] = useState<TrackId>('drums');
  const [deckMode, setDeckMode] = useState<'sequencer' | 'drums' | 'piano' | 'mixer'>('sequencer');
  const [pads, setPads] = useState<Record<string, boolean>>({
    '0-0': true,
    '0-4': true,
    '0-8': true,
    '0-12': true,
    '1-3': true,
    '1-6': true,
    '1-11': true,
    '1-14': true,
    '2-0': true,
    '2-2': true,
    '2-4': true,
    '2-6': true,
    '2-8': true,
    '2-10': true,
    '2-12': true,
    '2-14': true,
    '3-10': true,
    '3-13': true,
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
    const drumMap = ['kick', 'rim', 'hat', 'log'] as const;
    onTriggerDrum(drumMap[r]);
  };

  const playheadPct = ((activeBar * 16 + activeStep) / 64) * 100;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Section Arrangement Pills (Intro / Verse / Hook / Bridge / Outro) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sectionBar}
        >
          {SECTIONS.map((sec) => {
            const active = project.activeSection === sec;
            return (
              <TouchableOpacity
                key={sec}
                onPress={() => onChangeProject({ ...project, activeSection: sec })}
                style={[styles.secPill, active && styles.secPillActive]}
              >
                <Text style={[styles.secText, active && styles.secTextActive]}>
                  {sec.toUpperCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Multi-Track Colored Arrangement Timeline with Lock/Mute/Solo Icons */}
        <View style={styles.timelineBox}>
          <View style={styles.lanesWrap}>
            {TRACKS.map((t) => {
              const state = project.tracks[t.id];
              const active = state.enabled && !state.muted;
              return (
                <View key={t.id} style={styles.laneRow}>
                  <TouchableOpacity
                    onPress={() => setSelectedTrack(t.id)}
                    style={[
                      styles.laneHeader,
                      selectedTrack === t.id && { borderColor: t.color },
                    ]}
                  >
                    <Ionicons name={t.icon} size={13} color={t.color} />
                    <View style={styles.laneIcons}>
                      <TouchableOpacity
                        onPress={() => updateTrack(t.id, { locked: !state.locked })}
                      >
                        <Ionicons
                          name={state.locked ? 'lock-closed' : 'lock-open-outline'}
                          size={12}
                          color={state.locked ? '#D2F865' : '#475569'}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => updateTrack(t.id, { muted: !state.muted })}
                      >
                        <Ionicons
                          name={state.muted ? 'volume-mute' : 'volume-high-outline'}
                          size={12}
                          color={state.muted ? '#FF4D6D' : '#64748B'}
                        />
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => updateTrack(t.id, { enabled: !state.enabled })}
                    style={styles.clipsRow}
                  >
                    {[0, 1, 2, 3].map((bar) => (
                      <View
                        key={bar}
                        style={[
                          styles.clipBlock,
                          active ? { backgroundColor: `${t.color}DD` } : styles.clipEmpty,
                        ]}
                      >
                        <Text style={styles.clipTag}>{PATTERNS[state.variation % 3]}</Text>
                      </View>
                    ))}
                  </TouchableOpacity>
                </View>
              );
            })}
            {isPlaying && (
              <View
                pointerEvents="none"
                style={[styles.playhead, { left: `${22 + playheadPct * 0.78}%` }]}
              />
            )}
          </View>
        </View>

        {/* Icon-First Editor Deck Switcher */}
        <View style={styles.deckSwitch}>
          {[
            { id: 'sequencer' as const, icon: 'grid' as const, label: '16-Step' },
            { id: 'drums' as const, icon: 'apps' as const, label: '16 Pads' },
            { id: 'piano' as const, icon: 'musical-notes' as const, label: 'Piano' },
            { id: 'mixer' as const, icon: 'options' as const, label: 'Mixer' },
          ].map((m) => {
            const active = deckMode === m.id;
            return (
              <TouchableOpacity
                key={m.id}
                onPress={() => setDeckMode(m.id)}
                style={[styles.deckBtn, active && styles.deckBtnActive]}
              >
                <Ionicons
                  name={m.icon}
                  size={15}
                  color={active ? '#090A0F' : '#94A3B8'}
                />
                <Text style={[styles.deckBtnText, active && styles.deckBtnTextActive]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 1. Horizontally Scrollable 16-Step Sequencer */}
        {deckMode === 'sequencer' && (
          <View style={styles.editorCard}>
            <Text style={styles.scrollHint}>← Scroll horizontally for all 16 steps →</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ gap: 6 }}>
                {PAD_ROWS.map((rowLabel, r) => (
                  <View key={rowLabel} style={styles.padRow}>
                    <Text style={styles.padRowLabel}>{rowLabel}</Text>
                    {STEPS_16.map((c) => {
                      const on = !!pads[`${r}-${c}`];
                      const isNow = isPlaying && activeStep === c;
                      return (
                        <TouchableOpacity
                          key={c}
                          onPress={() => togglePad(r, c)}
                          style={[
                            styles.stepPad,
                            c % 4 === 0 && styles.stepPadBeat,
                            on && styles.stepPadOn,
                            isNow && styles.stepPadNow,
                          ]}
                        />
                      );
                    })}
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* 2. 16 Playable Drum & African Percussion Pads (4x4) */}
        {deckMode === 'drums' && (
          <View style={styles.drumGrid}>
            {DRUM_PADS_16.map((d) => (
              <TouchableOpacity
                key={d.id}
                onPress={() => onTriggerDrum(d.sound)}
                style={[
                  styles.drumPad,
                  { borderColor: d.color, backgroundColor: `${d.color}20` },
                ]}
              >
                <Text style={[styles.drumPadText, { color: d.color }]}>{d.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* 3. Horizontally Scrollable 2-Octave Piano (24 Keys: White + Black Sharps) */}
        {deckMode === 'piano' && (
          <View style={styles.editorCard}>
            <Text style={styles.scrollHint}>← Scroll horizontally across 2 full octaves (C4–B5) →</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.pianoWrap}>
                {TWO_OCTAVE_KEYS.map((k) => (
                  <TouchableOpacity
                    key={k.midi}
                    onPress={() => onTriggerNote(k.midi)}
                    style={[styles.pianoKey, k.sharp && styles.pianoKeySharp]}
                  >
                    <Text style={[styles.pianoKeyText, k.sharp && styles.pianoKeyTextSharp]}>
                      {k.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* 4. Pro Mixer (FX / Master / EQ + Track Volumes) */}
        {deckMode === 'mixer' && (
          <View style={styles.editorCard}>
            {[
              { label: 'FX / Reverb', key: 'fx' as const, val: project.mix.fx },
              { label: 'Master Level', key: 'master' as const, val: project.mix.master },
              { label: 'Master EQ', key: 'eq' as const, val: project.mix.eq },
            ].map((item) => (
              <View key={item.key} style={styles.mixRow}>
                <View style={styles.mixTop}>
                  <Text style={styles.mixLabel}>{item.label}</Text>
                  <Text style={styles.mixVal}>{item.val}%</Text>
                </View>
                <View style={styles.mixBarRow}>
                  <TouchableOpacity
                    onPress={() =>
                      onChangeProject({
                        ...project,
                        mix: { ...project.mix, [item.key]: Math.max(0, item.val - 10) },
                      })
                    }
                    style={styles.mixStepBtn}
                  >
                    <Ionicons name="remove" size={14} color="#fff" />
                  </TouchableOpacity>
                  <View style={styles.mixTrack}>
                    <View style={[styles.mixFill, { width: `${item.val}%` }]} />
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      onChangeProject({
                        ...project,
                        mix: { ...project.mix, [item.key]: Math.min(100, item.val + 10) },
                      })
                    }
                    style={styles.mixStepBtn}
                  >
                    <Ionicons name="add" size={14} color="#fff" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Floating AI+ Producer Chat Button */}
      <TouchableOpacity onPress={onOpenProducer} style={styles.aiFab}>
        <Ionicons name="sparkles" size={20} color="#090A0F" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090A0F' },
  content: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 110 },
  sectionBar: { gap: 6, paddingBottom: 10 },
  secPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#12141D',
    borderWidth: 1,
    borderColor: '#222638',
  },
  secPillActive: { backgroundColor: '#D2F865', borderColor: '#D2F865' },
  secText: { color: '#94A3B8', fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  secTextActive: { color: '#090A0F' },
  timelineBox: {
    backgroundColor: '#12141D',
    borderRadius: 16,
    padding: 8,
    borderWidth: 1,
    borderColor: '#222638',
    marginBottom: 12,
  },
  lanesWrap: { position: 'relative', gap: 6 },
  laneRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  laneHeader: {
    width: 68,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#0B0D14',
    borderWidth: 1,
    borderColor: '#1E2233',
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  laneIcons: { flexDirection: 'row', gap: 5 },
  clipsRow: { flex: 1, flexDirection: 'row', gap: 4 },
  clipBlock: {
    flex: 1,
    height: 36,
    borderRadius: 7,
    padding: 5,
    justifyContent: 'flex-start',
  },
  clipEmpty: { backgroundColor: '#181B28', borderWidth: 1, borderColor: '#23283A' },
  clipTag: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  playhead: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: '#FFFFFF',
  },
  deckSwitch: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  deckBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#12141D',
    borderWidth: 1,
    borderColor: '#222638',
  },
  deckBtnActive: { backgroundColor: '#D2F865', borderColor: '#D2F865' },
  deckBtnText: { color: '#94A3B8', fontSize: 11, fontWeight: '800' },
  deckBtnTextActive: { color: '#090A0F' },
  editorCard: {
    backgroundColor: '#12141D',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#222638',
  },
  scrollHint: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  padRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  padRowLabel: { width: 38, color: '#94A3B8', fontSize: 9, fontWeight: '800' },
  stepPad: {
    width: 30,
    height: 34,
    borderRadius: 7,
    backgroundColor: '#1A1E2B',
    borderWidth: 1,
    borderColor: '#262C40',
  },
  stepPadBeat: { backgroundColor: '#22273A' },
  stepPadOn: { backgroundColor: '#FF4D6D', borderColor: '#FF4D6D' },
  stepPadNow: { borderColor: '#D2F865', borderWidth: 2 },
  drumGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  drumPad: {
    width: '23%',
    height: 62,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drumPadText: { fontSize: 10, fontWeight: '900', textAlign: 'center' },
  pianoWrap: { flexDirection: 'row', gap: 3, height: 140, alignItems: 'flex-start' },
  pianoKey: {
    width: 40,
    height: 136,
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 10,
  },
  pianoKeySharp: {
    width: 30,
    height: 88,
    backgroundColor: '#1E2233',
    borderWidth: 1,
    borderColor: '#334155',
    marginHorizontal: -10,
    zIndex: 2,
  },
  pianoKeyText: { color: '#090A0F', fontSize: 10, fontWeight: '900' },
  pianoKeyTextSharp: { color: '#D2F865', fontSize: 9 },
  mixRow: { marginBottom: 14 },
  mixTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  mixLabel: { color: '#E2E8F0', fontSize: 12, fontWeight: '700' },
  mixVal: { color: '#D2F865', fontSize: 12, fontWeight: '800' },
  mixBarRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mixStepBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#1E2233',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mixTrack: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0B0D14',
    overflow: 'hidden',
  },
  mixFill: { height: '100%', backgroundColor: '#D2F865', borderRadius: 5 },
  aiFab: {
    position: 'absolute',
    right: 16,
    bottom: 92,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#D2F865',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },
});
