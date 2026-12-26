import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BeatProject, Genre, MusicalKey, TrackId } from '../types/studio';

interface Props {
  project: BeatProject;
  isPlaying: boolean;
  activeStep: number;
  activeBar: number;
  onChangeProject: (project: BeatProject) => void;
  onTogglePlay: () => void;
  onOpenProducer: () => void;
}

const GENRES: { id: Genre; label: string; bpm: number }[] = [
  { id: 'afrobeats', label: 'Afrobeats', bpm: 104 },
  { id: 'amapiano', label: 'Amapiano', bpm: 113 },
  { id: 'rnb', label: 'R&B', bpm: 88 },
  { id: 'trap', label: 'Trap', bpm: 136 },
  { id: 'pop', label: 'Pop', bpm: 118 },
];

const KEYS: MusicalKey[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const TRACK_META: { id: TrackId; color: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'chords', color: '#06B6D4', icon: 'musical-notes' },
  { id: 'drums', color: '#F59E0B', icon: 'disc' },
  { id: 'bass', color: '#8B5CF6', icon: 'pulse' },
  { id: 'melody', color: '#10B981', icon: 'sparkles' },
];

const STEPS = Array.from({ length: 16 }, (_, i) => i);

export const StudioScreen: React.FC<Props> = ({
  project,
  isPlaying,
  activeStep,
  activeBar,
  onChangeProject,
  onTogglePlay,
  onOpenProducer,
}) => {
  const updateTrack = (id: TrackId, patch: Partial<BeatProject['tracks'][TrackId]>) => {
    onChangeProject({
      ...project,
      tracks: {
        ...project.tracks,
        [id]: { ...project.tracks[id], ...patch },
      },
    });
  };

  const enableAllTracks = () => {
    onChangeProject({
      ...project,
      tracks: {
        chords: { ...project.tracks.chords, enabled: true, muted: false },
        drums: { ...project.tracks.drums, enabled: true, muted: false },
        bass: { ...project.tracks.bass, enabled: true, muted: false },
        melody: { ...project.tracks.melody, enabled: true, muted: false },
      },
    });
    if (!isPlaying) onTogglePlay();
  };

  const activeCount = Object.values(project.tracks).filter((t) => t.enabled && !t.muted).length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Beat Analyzer Hero Card */}
      <View style={styles.analyzerCard}>
        <View style={styles.analyzerHeader}>
          <View>
            <Text style={styles.eyebrow}>BEAT STUDIO & ANALYZER</Text>
            <Text style={styles.sessionTitle}>{project.title}</Text>
          </View>
          <TouchableOpacity onPress={enableAllTracks} style={styles.instantBtn}>
            <Ionicons name="flash" size={14} color="#052E16" />
            <Text style={styles.instantBtnText}>Full Beat</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>TEMPO</Text>
            <View style={styles.bpmRow}>
              <TouchableOpacity
                onPress={() => onChangeProject({ ...project, bpm: Math.max(65, project.bpm - 2) })}
                style={styles.miniStep}
              >
                <Text style={styles.miniStepText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.metricValue}>{project.bpm}</Text>
              <TouchableOpacity
                onPress={() => onChangeProject({ ...project, bpm: Math.min(165, project.bpm + 2) })}
                style={styles.miniStep}
              >
                <Text style={styles.miniStepText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>KEY / SCALE</Text>
            <TouchableOpacity
              onPress={() =>
                onChangeProject({
                  ...project,
                  scale: project.scale === 'minor' ? 'major' : 'minor',
                })
              }
            >
              <Text style={styles.metricValue}>
                {project.key} {project.scale === 'minor' ? 'Min' : 'Maj'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>POSITION</Text>
            <Text style={styles.metricValue}>
              0{activeBar + 1}:{String(Math.floor(activeStep / 4) + 1).padStart(2, '0')}
            </Text>
          </View>
        </View>

        {/* Live 16-Step Playhead Grid */}
        <View style={styles.stepGrid}>
          {STEPS.map((s) => {
            const isBeat = s % 4 === 0;
            const isCurrent = isPlaying && activeStep === s;
            return (
              <View
                key={s}
                style={[
                  styles.stepCell,
                  isBeat && styles.stepCellBeat,
                  isCurrent && styles.stepCellActive,
                ]}
              />
            );
          })}
        </View>
      </View>

      {/* Genre & Key Strip */}
      <Text style={styles.sectionTitle}>GROOVE STYLE</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipStrip}>
        {GENRES.map((g) => {
          const active = project.genre === g.id;
          return (
            <TouchableOpacity
              key={g.id}
              onPress={() => onChangeProject({ ...project, genre: g.id, bpm: g.bpm })}
              style={[styles.genrePill, active && styles.genrePillActive]}
            >
              <Text style={[styles.genreText, active && styles.genreTextActive]}>{g.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={styles.sectionTitle}>ROOT KEY</Text>
      <View style={styles.keyRow}>
        {KEYS.map((k) => {
          const active = project.key === k;
          return (
            <TouchableOpacity
              key={k}
              onPress={() => onChangeProject({ ...project, key: k })}
              style={[styles.keyBtn, active && styles.keyBtnActive]}
            >
              <Text style={[styles.keyText, active && styles.keyTextActive]}>{k}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Multi-Track DAW Lanes */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>MULTI-TRACK TIMELINE ({activeCount}/4 ACTIVE)</Text>
        <TouchableOpacity onPress={onOpenProducer}>
          <Text style={styles.askAiLink}>Ask AI Producer →</Text>
        </TouchableOpacity>
      </View>

      {/* Vocal Lane */}
      <View style={[styles.trackLane, { borderLeftColor: '#F43F5E' }]}>
        <View style={styles.laneHeader}>
          <View style={styles.laneLeft}>
            <View style={[styles.trackIcon, { backgroundColor: '#F43F5E22' }]}>
              <Ionicons name="mic" size={16} color="#F43F5E" />
            </View>
            <View>
              <Text style={styles.trackName}>
                {project.vocal.name || 'Your Vocal Track (Empty)'}
              </Text>
              <Text style={styles.trackSub}>
                Identity Protected • Cleanup {project.vocal.noiseCleanup ? 'ON' : 'OFF'} • Tune{' '}
                {project.vocal.autoTuneAmount}%
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() =>
              onChangeProject({
                ...project,
                vocal: { ...project.vocal, muted: !project.vocal.muted },
              })
            }
            style={[styles.msBtn, project.vocal.muted && styles.muteOn]}
          >
            <Text style={styles.msText}>M</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Instrument Lanes */}
      {TRACK_META.map(({ id, color, icon }) => {
        const track = project.tracks[id];
        return (
          <View key={id} style={[styles.trackLane, { borderLeftColor: color }]}>
            <View style={styles.laneHeader}>
              <TouchableOpacity
                onPress={() => updateTrack(id, { enabled: !track.enabled })}
                style={styles.laneLeft}
              >
                <View style={[styles.trackIcon, { backgroundColor: `${color}22` }]}>
                  <Ionicons name={icon} size={16} color={color} />
                </View>
                <View>
                  <Text style={styles.trackName}>{track.label}</Text>
                  <Text style={styles.trackSub}>
                    {track.enabled ? `Pattern #${track.variation + 1}` : 'Tap to enable'} • Vol{' '}
                    {Math.round(track.volume * 100)}%
                  </Text>
                </View>
              </TouchableOpacity>

              <View style={styles.laneBtns}>
                <TouchableOpacity
                  onPress={() =>
                    updateTrack(id, { variation: (track.variation + 1) % 3, enabled: true })
                  }
                  style={styles.patternBtn}
                >
                  <Text style={styles.msText}>Pat {track.variation + 1}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => updateTrack(id, { muted: !track.muted })}
                  style={[styles.msBtn, track.muted && styles.muteOn]}
                >
                  <Text style={styles.msText}>M</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => updateTrack(id, { solo: !track.solo })}
                  style={[styles.msBtn, track.solo && styles.soloOn]}
                >
                  <Text style={styles.msText}>S</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Visual Block Timeline */}
            <View style={styles.waveBarRow}>
              {[0, 1, 2, 3].map((bar) => (
                <View
                  key={bar}
                  style={[
                    styles.barBlock,
                    track.enabled && !track.muted
                      ? { backgroundColor: `${color}33`, borderColor: color }
                      : styles.barBlockOff,
                    isPlaying && activeBar === bar && track.enabled && !track.muted
                      ? { backgroundColor: `${color}66` }
                      : null,
                  ]}
                />
              ))}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07090F' },
  content: { padding: 16, paddingBottom: 32 },
  analyzerCard: {
    backgroundColor: '#111521',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1F263B',
    marginBottom: 18,
  },
  analyzerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  eyebrow: { color: '#8B5CF6', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  sessionTitle: { color: '#F8FAFC', fontSize: 19, fontWeight: '800', marginTop: 2 },
  instantBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  instantBtnText: { color: '#052E16', fontSize: 12, fontWeight: '800' },
  metricsRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  metricBox: {
    flex: 1,
    backgroundColor: '#0A0D16',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1A2033',
  },
  metricLabel: { color: '#64748B', fontSize: 9, fontWeight: '700', letterSpacing: 0.8 },
  metricValue: { color: '#F8FAFC', fontSize: 15, fontWeight: '800', marginTop: 4 },
  bpmRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 },
  miniStep: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: '#1C2336',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniStepText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  stepGrid: { flexDirection: 'row', gap: 4 },
  stepCell: {
    flex: 1,
    height: 8,
    borderRadius: 3,
    backgroundColor: '#1B2234',
  },
  stepCellBeat: { backgroundColor: '#2B3552' },
  stepCellActive: { backgroundColor: '#10B981' },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 8,
  },
  sectionTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 8,
    marginBottom: 8,
  },
  askAiLink: { color: '#A78BFA', fontSize: 12, fontWeight: '700' },
  chipStrip: { gap: 8, paddingBottom: 6 },
  genrePill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#111521',
    borderWidth: 1,
    borderColor: '#1F263B',
  },
  genrePillActive: { backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' },
  genreText: { color: '#94A3B8', fontSize: 13, fontWeight: '700' },
  genreTextActive: { color: '#fff' },
  keyRow: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  keyBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#111521',
    borderWidth: 1,
    borderColor: '#1F263B',
    alignItems: 'center',
  },
  keyBtnActive: { backgroundColor: '#06B6D4', borderColor: '#06B6D4' },
  keyText: { color: '#94A3B8', fontSize: 13, fontWeight: '700' },
  keyTextActive: { color: '#042F2E', fontWeight: '800' },
  trackLane: {
    backgroundColor: '#111521',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1F263B',
    borderLeftWidth: 4,
    marginBottom: 10,
  },
  laneHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  laneLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  trackIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackName: { color: '#F8FAFC', fontSize: 14, fontWeight: '700' },
  trackSub: { color: '#94A3B8', fontSize: 11, marginTop: 2 },
  laneBtns: { flexDirection: 'row', gap: 6 },
  patternBtn: {
    paddingHorizontal: 8,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#1D2438',
    alignItems: 'center',
    justifyContent: 'center',
  },
  msBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#1D2438',
    alignItems: 'center',
    justifyContent: 'center',
  },
  muteOn: { backgroundColor: '#F43F5E' },
  soloOn: { backgroundColor: '#F59E0B' },
  msText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  waveBarRow: { flexDirection: 'row', gap: 6, marginTop: 10 },
  barBlock: {
    flex: 1,
    height: 16,
    borderRadius: 6,
    borderWidth: 1,
  },
  barBlockOff: {
    backgroundColor: '#0A0D16',
    borderColor: '#1A2033',
  },
});
