import React, { useState } from 'react';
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

const FX_PRESETS = [
  { id: 'clean', name: 'Clean Studio', desc: 'Natural voice + noise gate', tune: 25, color: '#D2F865' },
  { id: 'space', name: 'Deep Space', desc: 'Lush vocal air & warmth', tune: 40, color: '#9D4EDD' },
  { id: 'afro', name: 'Afro Crisp', desc: 'Bright vocal pocket', tune: 50, color: '#00C2FF' },
  { id: 'raw', name: 'Raw Dry', desc: 'Zero pitch correction', tune: 0, color: '#FF4D6D' },
];

const WAVE_BARS = [14, 28, 42, 20, 54, 34, 64, 26, 48, 70, 38, 52, 24, 60, 30, 44, 18, 36, 22, 16];

export const VocalBoothScreen: React.FC<Props> = ({
  project,
  isRecording,
  onToggleRecord,
  onUploadVocal,
  onChangeProject,
}) => {
  const [selectedPreset, setSelectedPreset] = useState('clean');

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* BandLab-inspired Live Waveform Stage */}
      <View style={styles.waveStage}>
        <View style={styles.stageTop}>
          <View>
            <Text style={styles.stageLabel}>VOICE TRACK</Text>
            <Text style={styles.stageTitle}>
              {project.vocal.name || 'Ready to Record'}
            </Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {project.key} {project.scale.toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.waveform}>
          {WAVE_BARS.map((h, i) => (
            <View
              key={i}
              style={[
                styles.waveBar,
                {
                  height: isRecording ? Math.min(76, h + (i % 3) * 10) : h,
                  backgroundColor: isRecording ? '#FF4D6D' : '#9D4EDD',
                },
              ]}
            />
          ))}
        </View>

        {/* Centered BandLab-style Red Record Transport */}
        <View style={styles.transportRow}>
          <TouchableOpacity onPress={onUploadVocal} style={styles.sideBtn}>
            <Ionicons name="cloud-upload-outline" size={20} color="#CBD5E1" />
            <Text style={styles.sideBtnText}>BandLab</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onToggleRecord}
            style={[styles.recOrb, isRecording && styles.recOrbActive]}
          >
            <View style={[styles.recInner, isRecording && styles.recSquare]} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              onChangeProject({
                ...project,
                vocal: { ...project.vocal, muted: !project.vocal.muted },
              })
            }
            style={styles.sideBtn}
          >
            <Ionicons
              name={project.vocal.muted ? 'volume-mute' : 'volume-high'}
              size={20}
              color={project.vocal.muted ? '#FF4D6D' : '#D2F865'}
            />
            <Text style={styles.sideBtnText}>{project.vocal.muted ? 'Muted' : 'Monitor'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* AutoPitch™ / FX Presets (BandLab Image 9 inspired) */}
      <Text style={styles.sectionTitle}>AUTOPITCH™ & VOCAL FX</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.presetRow}
      >
        {FX_PRESETS.map((p) => {
          const active = selectedPreset === p.id;
          return (
            <TouchableOpacity
              key={p.id}
              onPress={() => {
                setSelectedPreset(p.id);
                onChangeProject({
                  ...project,
                  vocal: { ...project.vocal, autoTuneAmount: p.tune, noiseCleanup: true },
                });
              }}
              style={[styles.presetCard, active && { borderColor: '#FFFFFF' }]}
            >
              <View style={[styles.presetDot, { backgroundColor: p.color }]} />
              <Text style={styles.presetName}>{p.name}</Text>
              <Text style={styles.presetDesc}>{p.desc}</Text>
              <Text style={[styles.presetTune, { color: p.color }]}>Tune {p.tune}%</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Cleanup Toggle */}
      <View style={styles.cleanCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cleanTitle}>Background Noise Cleanup</Text>
          <Text style={styles.cleanSub}>
            Removes room noise while keeping 100% of your natural voice
          </Text>
        </View>
        <Switch
          value={project.vocal.noiseCleanup}
          onValueChange={(v) =>
            onChangeProject({
              ...project,
              vocal: { ...project.vocal, noiseCleanup: v },
            })
          }
          trackColor={{ false: '#23283A', true: '#D2F865' }}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090A0F' },
  content: { padding: 14, paddingBottom: 110 },
  waveStage: {
    backgroundColor: '#11131C',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1E2233',
    marginBottom: 18,
  },
  stageTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stageLabel: { color: '#FF4D6D', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  stageTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', marginTop: 2 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#1B1F2E',
  },
  badgeText: { color: '#D2F865', fontSize: 10, fontWeight: '800' },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 92,
    marginVertical: 20,
    paddingHorizontal: 6,
  },
  waveBar: { width: 5, borderRadius: 3 },
  transportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  sideBtn: { alignItems: 'center', gap: 4, width: 68 },
  sideBtnText: { color: '#94A3B8', fontSize: 11, fontWeight: '700' },
  recOrb: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recOrbActive: { borderColor: '#FF4D6D' },
  recInner: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#FF4D6D' },
  recSquare: { width: 24, height: 24, borderRadius: 6 },
  sectionTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 10,
  },
  presetRow: { gap: 10, paddingBottom: 14 },
  presetCard: {
    width: 132,
    backgroundColor: '#11131C',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#1E2233',
  },
  presetDot: { width: 10, height: 10, borderRadius: 5, marginBottom: 10 },
  presetName: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  presetDesc: { color: '#94A3B8', fontSize: 11, marginTop: 3, lineHeight: 15 },
  presetTune: { fontSize: 11, fontWeight: '800', marginTop: 10 },
  cleanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#11131C',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E2233',
  },
  cleanTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  cleanSub: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
});
