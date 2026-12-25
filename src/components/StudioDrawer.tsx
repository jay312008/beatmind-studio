import React from 'react';
import {
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BeatProject, Genre, MusicalKey, TrackId } from '../types/studio';

interface Props {
  visible: boolean;
  project: BeatProject;
  onClose: () => void;
  onChangeProject: (project: BeatProject) => void;
}

const GENRES: { id: Genre; label: string }[] = [
  { id: 'afrobeats', label: 'Afrobeats' },
  { id: 'amapiano', label: 'Amapiano' },
  { id: 'rnb', label: 'R&B' },
  { id: 'trap', label: 'Trap' },
  { id: 'pop', label: 'Pop' },
];

const KEYS: MusicalKey[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const TRACK_IDS: TrackId[] = ['chords', 'drums', 'bass', 'melody'];

export const StudioDrawer: React.FC<Props> = ({
  visible,
  project,
  onClose,
  onChangeProject,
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

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Manual Studio View</Text>
            <Text style={styles.subtitle}>Hidden beat engine & vocal chain controls</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          {/* Genre & Tempo */}
          <Text style={styles.sectionLabel}>GENRE & POCKET</Text>
          <View style={styles.chipRow}>
            {GENRES.map((g) => (
              <TouchableOpacity
                key={g.id}
                onPress={() => onChangeProject({ ...project, genre: g.id })}
                style={[styles.chip, project.genre === g.id && styles.chipActive]}
              >
                <Text style={[styles.chipText, project.genre === g.id && styles.chipTextActive]}>
                  {g.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.rowCard}>
            <Text style={styles.cardTitle}>Tempo (BPM)</Text>
            <View style={styles.stepper}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => onChangeProject({ ...project, bpm: Math.max(65, project.bpm - 2) })}
              >
                <Text style={styles.stepBtnText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.bpmVal}>{project.bpm}</Text>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => onChangeProject({ ...project, bpm: Math.min(165, project.bpm + 2) })}
              >
                <Text style={styles.stepBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Key & Scale */}
          <Text style={styles.sectionLabel}>MUSICAL KEY</Text>
          <View style={styles.chipRow}>
            {KEYS.map((k) => (
              <TouchableOpacity
                key={k}
                onPress={() => onChangeProject({ ...project, key: k })}
                style={[styles.keyChip, project.key === k && styles.chipActive]}
              >
                <Text style={[styles.chipText, project.key === k && styles.chipTextActive]}>
                  {k}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              onPress={() =>
                onChangeProject({
                  ...project,
                  scale: project.scale === 'minor' ? 'major' : 'minor',
                })
              }
              style={[styles.chip, styles.scaleChip]}
            >
              <Text style={styles.chipTextActive}>{project.scale.toUpperCase()}</Text>
            </TouchableOpacity>
          </View>

          {/* Vocal Chain */}
          <Text style={styles.sectionLabel}>YOUR VOCAL TRACK (UNTOUCHED IDENTITY)</Text>
          <View style={styles.trackCard}>
            <View style={styles.trackTop}>
              <View>
                <Text style={styles.cardTitle}>
                  {project.vocal.name || 'No vocal recorded yet'}
                </Text>
                <Text style={styles.trackMeta}>
                  Cleanup: {project.vocal.noiseCleanup ? 'ON' : 'OFF'} • Subtle Tune:{' '}
                  {project.vocal.autoTuneAmount}%
                </Text>
              </View>
              <TouchableOpacity
                onPress={() =>
                  onChangeProject({
                    ...project,
                    vocal: { ...project.vocal, muted: !project.vocal.muted },
                  })
                }
                style={[styles.msBtn, project.vocal.muted && styles.muteActive]}
              >
                <Text style={styles.msText}>M</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Background Noise Cleanup</Text>
              <Switch
                value={project.vocal.noiseCleanup}
                onValueChange={(v) =>
                  onChangeProject({
                    ...project,
                    vocal: { ...project.vocal, noiseCleanup: v },
                  })
                }
                trackColor={{ false: '#333', true: '#7C5CFF' }}
              />
            </View>
          </View>

          {/* Instrument Tracks */}
          <Text style={styles.sectionLabel}>BEAT ENGINE TRACKS</Text>
          {TRACK_IDS.map((id) => {
            const t = project.tracks[id];
            return (
              <View key={id} style={styles.trackCard}>
                <View style={styles.trackTop}>
                  <TouchableOpacity
                    onPress={() => updateTrack(id, { enabled: !t.enabled })}
                    style={styles.trackTitleWrap}
                  >
                    <Ionicons
                      name={t.enabled ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={t.enabled ? '#22C55E' : '#64748B'}
                    />
                    <View>
                      <Text style={styles.cardTitle}>{t.label}</Text>
                      <Text style={styles.trackMeta}>
                        {t.enabled ? `Pattern #${t.variation + 1}` : 'Off'} • Vol{' '}
                        {Math.round(t.volume * 100)}%
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.btnGroup}>
                    <TouchableOpacity
                      onPress={() => updateTrack(id, { variation: (t.variation + 1) % 3, enabled: true })}
                      style={styles.patBtn}
                    >
                      <Text style={styles.msText}>Alt</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => updateTrack(id, { muted: !t.muted })}
                      style={[styles.msBtn, t.muted && styles.muteActive]}
                    >
                      <Text style={styles.msText}>M</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => updateTrack(id, { solo: !t.solo })}
                      style={[styles.msBtn, t.solo && styles.soloActive]}
                    >
                      <Text style={styles.msText}>S</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0D14' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E2433',
  },
  title: { color: '#fff', fontSize: 18, fontWeight: '700' },
  subtitle: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1B2030',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: 16, paddingBottom: 40 },
  sectionLabel: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: 14,
    marginBottom: 8,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#161B29',
    borderWidth: 1,
    borderColor: '#252D42',
  },
  keyChip: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#161B29',
    borderWidth: 1,
    borderColor: '#252D42',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scaleChip: { backgroundColor: '#2D235A', borderColor: '#7C5CFF' },
  chipActive: { backgroundColor: '#7C5CFF', borderColor: '#7C5CFF' },
  chipText: { color: '#CBD5E1', fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#fff', fontSize: 13, fontWeight: '700' },
  rowCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#141926',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1F2638',
    marginBottom: 6,
  },
  cardTitle: { color: '#F8FAFC', fontSize: 15, fontWeight: '600' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#222A3F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  bpmVal: { color: '#fff', fontSize: 16, fontWeight: '700', minWidth: 36, textAlign: 'center' },
  trackCard: {
    backgroundColor: '#141926',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1F2638',
    marginBottom: 10,
  },
  trackTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  trackTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  trackMeta: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  btnGroup: { flexDirection: 'row', gap: 6 },
  msBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#222A3F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  patBtn: {
    paddingHorizontal: 9,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#222A3F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  muteActive: { backgroundColor: '#EF4444' },
  soloActive: { backgroundColor: '#F59E0B' },
  msText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#1F2638',
  },
  switchLabel: { color: '#CBD5E1', fontSize: 13 },
});
