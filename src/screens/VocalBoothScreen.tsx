import React, { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BeatProject } from '../types/studio';
import { LiveWaveform, PulseRing, SpringButton } from '../components/Motion';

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

export const VocalBoothScreen: React.FC<Props> = ({
  project,
  isRecording,
  onToggleRecord,
  onUploadVocal,
  onChangeProject,
}) => {
  const [selectedPreset, setSelectedPreset] = useState('clean');
  const [micLevel, setMicLevel] = useState(0);

  useEffect(() => {
    if (!isRecording || Platform.OS !== 'web' || typeof navigator === 'undefined') {
      setMicLevel(0);
      return;
    }
    let raf = 0;
    let stream: MediaStream | null = null;
    let ac: AudioContext | null = null;
    let cancelled = false;

    navigator.mediaDevices
      ?.getUserMedia({ audio: true })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
        ac = new AC();
        const src = ac!.createMediaStreamSource(s);
        const analyser = ac!.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);
        const sample = () => {
          if (cancelled) return;
          analyser.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) {
            const v = (buf[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / buf.length);
          setMicLevel(Math.min(1, rms * 4.5));
          raf = requestAnimationFrame(sample);
        };
        sample();
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (raf) cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      ac?.close().catch(() => {});
    };
  }, [isRecording]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* BandLab-inspired Live Animated Waveform Stage */}
      <View style={styles.waveStage}>
        <View style={styles.stageTop}>
          <View>
            <Text style={styles.stageLabel}>
              {isRecording ? '● RECORDING LIVE' : 'VOICE TRACK'}
            </Text>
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
          <LiveWaveform
            active={isRecording}
            level={micLevel}
            color={isRecording ? '#FF4D6D' : '#9D4EDD'}
            barCount={24}
            maxHeight={82}
          />
        </View>

        {/* Centered BandLab-style Pulsing Red Record Transport */}
        <View style={styles.transportRow}>
          <SpringButton onPress={onUploadVocal} style={styles.sideBtn}>
            <Ionicons name="cloud-upload-outline" size={20} color="#CBD5E1" />
            <Text style={styles.sideBtnText}>BandLab</Text>
          </SpringButton>

          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <PulseRing active={isRecording} color="#FF4D6D" size={76} />
            <SpringButton
              onPress={onToggleRecord}
              scaleTo={0.88}
              style={[styles.recOrb, isRecording && styles.recOrbActive]}
            >
              <View style={[styles.recInner, isRecording && styles.recSquare]} />
            </SpringButton>
          </View>

          <SpringButton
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
          </SpringButton>
        </View>
      </View>

      {/* AutoPitch™ / FX Presets */}
      <Text style={styles.sectionTitle}>AUTOPITCH™ & VOCAL FX</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.presetRow}
      >
        {FX_PRESETS.map((p) => {
          const active = selectedPreset === p.id;
          return (
            <SpringButton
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
            </SpringButton>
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
