import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BeatProject } from '../types/studio';

interface Props {
  project: BeatProject;
  isRecording: boolean;
  onToggleRecord: () => void;
  onUploadVocal: () => void;
  onChangeProject: (project: BeatProject) => void;
}

const TUNE_LEVELS = [
  { label: 'Off', value: 0 },
  { label: 'Subtle 25%', value: 25 },
  { label: 'Smooth 50%', value: 50 },
  { label: 'Studio 75%', value: 75 },
];

export const VocalBoothScreen: React.FC<Props> = ({
  project,
  isRecording,
  onToggleRecord,
  onUploadVocal,
  onChangeProject,
}) => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Main Record Booth Card */}
      <View style={styles.boothCard}>
        <Text style={styles.eyebrow}>VOCAL BOOTH • IDENTITY PROTECTED</Text>
        <Text style={styles.heading}>
          {isRecording ? 'Recording Your Voice...' : 'Sing Your Freestyle'}
        </Text>
        <Text style={styles.sub}>
          Your real voice stays untouched. Record here or import a vocal from BandLab, then let
          the AI Producer build the beat around you.
        </Text>

        <TouchableOpacity
          onPress={onToggleRecord}
          style={[styles.recordOrb, isRecording && styles.recordOrbActive]}
        >
          <Ionicons name={isRecording ? 'stop' : 'mic'} size={36} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.orbHint}>
          {isRecording ? 'Tap to finish recording' : 'Tap to start singing'}
        </Text>

        <TouchableOpacity onPress={onUploadVocal} style={styles.uploadCard}>
          <Ionicons name="cloud-upload-outline" size={20} color="#A78BFA" />
          <View style={{ flex: 1 }}>
            <Text style={styles.uploadTitle}>Import Vocal from BandLab / Files</Text>
            <Text style={styles.uploadSub}>Supports WAV, MP3, M4A audio files</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#64748B" />
        </TouchableOpacity>
      </View>

      {/* Active Vocal Status */}
      <Text style={styles.sectionTitle}>ACTIVE VOCAL TAKE</Text>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.vocalLeft}>
            <View style={styles.vocalBadge}>
              <Ionicons name="musical-note" size={18} color="#F43F5E" />
            </View>
            <View>
              <Text style={styles.cardTitle}>
                {project.vocal.name || 'No vocal loaded yet'}
              </Text>
              <Text style={styles.cardSub}>
                {project.vocal.uri ? 'Ready to mix over your beat' : 'Record or upload above'}
              </Text>
            </View>
          </View>
          {project.vocal.uri && (
            <TouchableOpacity
              onPress={() =>
                onChangeProject({
                  ...project,
                  vocal: { ...project.vocal, muted: !project.vocal.muted },
                })
              }
              style={[styles.mutePill, project.vocal.muted && styles.mutePillOn]}
            >
              <Text style={styles.mutePillText}>
                {project.vocal.muted ? 'Muted' : 'Active'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Vocal FX Rack */}
      <Text style={styles.sectionTitle}>VOCAL CLEANUP & PITCH POLISH</Text>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={styles.cardTitle}>Background Noise Cleanup</Text>
            <Text style={styles.cardSub}>Removes room hiss while keeping your natural tone</Text>
          </View>
          <Switch
            value={project.vocal.noiseCleanup}
            onValueChange={(v) =>
              onChangeProject({
                ...project,
                vocal: { ...project.vocal, noiseCleanup: v },
              })
            }
            trackColor={{ false: '#262F45', true: '#8B5CF6' }}
          />
        </View>

        <View style={styles.divider} />

        <Text style={styles.cardTitle}>Subtle Pitch Polish (AutoTune)</Text>
        <Text style={styles.cardSub}>
          Locks gently to {project.key} {project.scale} without robotic distortion
        </Text>
        <View style={styles.tuneRow}>
          {TUNE_LEVELS.map((lvl) => {
            const active = project.vocal.autoTuneAmount === lvl.value;
            return (
              <TouchableOpacity
                key={lvl.value}
                onPress={() =>
                  onChangeProject({
                    ...project,
                    vocal: { ...project.vocal, autoTuneAmount: lvl.value },
                  })
                }
                style={[styles.tunePill, active && styles.tunePillActive]}
              >
                <Text style={[styles.tuneText, active && styles.tuneTextActive]}>{lvl.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07090F' },
  content: { padding: 16, paddingBottom: 32 },
  boothCard: {
    backgroundColor: '#111521',
    borderRadius: 22,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1F263B',
    marginBottom: 18,
  },
  eyebrow: { color: '#F43F5E', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  heading: { color: '#F8FAFC', fontSize: 22, fontWeight: '800', marginTop: 6 },
  sub: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 20,
  },
  recordOrb: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: '#F43F5E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 6,
    borderColor: '#F43F5E44',
  },
  recordOrbActive: {
    backgroundColor: '#EF4444',
    borderColor: '#FCA5A5',
  },
  orbHint: { color: '#CBD5E1', fontSize: 12, fontWeight: '600', marginTop: 10, marginBottom: 18 },
  uploadCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#0A0D16',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E2538',
  },
  uploadTitle: { color: '#F8FAFC', fontSize: 13, fontWeight: '700' },
  uploadSub: { color: '#64748B', fontSize: 11, marginTop: 2 },
  sectionTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 6,
  },
  card: {
    backgroundColor: '#111521',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1F263B',
    marginBottom: 14,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  vocalLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  vocalBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F43F5E22',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { color: '#F8FAFC', fontSize: 14, fontWeight: '700' },
  cardSub: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  mutePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#10B98122',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  mutePillOn: { backgroundColor: '#F43F5E22', borderColor: '#F43F5E' },
  mutePillText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#1F263B', marginVertical: 14 },
  tuneRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tunePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#0A0D16',
    borderWidth: 1,
    borderColor: '#1E2538',
  },
  tunePillActive: { backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' },
  tuneText: { color: '#94A3B8', fontSize: 12, fontWeight: '700' },
  tuneTextActive: { color: '#fff' },
});
