import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Genre } from '../types/studio';
import { GENRE_BRAINS } from '../engine/producerBrain';

interface Props {
  activeGenre: Genre;
  onGenerateBeat: (prompt: string, genre: Genre, variations: boolean) => void;
  onQuickRecord: () => void;
}

const GENRE_LIST = Object.entries(GENRE_BRAINS) as [
  Genre,
  (typeof GENRE_BRAINS)[Genre],
][];

const QUICK_IDEAS = [
  'Sad Afrobeats, 102 BPM, soft piano, heavy log drum, for a love song',
  'Energetic Makossa groove, 122 BPM, bright guitar & bass',
  'Fast Bikutsi 132 BPM, heavy African percussion & brass',
  'Late night R&B, 88 BPM, warm Rhodes & smooth 808',
];

export const CreateScreen: React.FC<Props> = ({
  activeGenre,
  onGenerateBeat,
  onQuickRecord,
}) => {
  const [prompt, setPrompt] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<Genre>(activeGenre);
  const [threeVariations, setThreeVariations] = useState(true);
  const [producingStep, setProducingStep] = useState<number | null>(null);

  const handleProduce = (customPrompt?: string) => {
    const finalPrompt =
      (customPrompt ?? prompt).trim() ||
      `Make a ${GENRE_BRAINS[selectedGenre].label} beat at ${GENRE_BRAINS[selectedGenre].bpm} BPM`;
    setProducingStep(0);
    setTimeout(() => setProducingStep(1), 350);
    setTimeout(() => setProducingStep(2), 700);
    setTimeout(() => setProducingStep(3), 1050);
    setTimeout(() => {
      setProducingStep(null);
      onGenerateBeat(finalPrompt, selectedGenre, threeVariations);
    }, 1450);
  };

  if (producingStep !== null) {
    const stages = [
      { label: 'Drums & African Percussion', icon: 'disc' as const },
      { label: '808 & Log Drum Bassline', icon: 'pulse' as const },
      { label: 'Piano Chords & Counter-Melody', icon: 'musical-notes' as const },
      { label: 'Mix, Swing & Master', icon: 'options' as const },
    ];
    const pct = Math.min(100, (producingStep + 1) * 25);
    return (
      <View style={styles.producingWrap}>
        <View style={styles.vinylRing}>
          <View style={styles.vinylInner}>
            <Text style={styles.pctText}>{pct}%</Text>
            <Text style={styles.pctSub}>PRODUCING</Text>
          </View>
        </View>
        <Text style={styles.prodTitle}>Kickwise AI Producer</Text>
        <Text style={styles.prodSub}>Building your editable JSON song plan...</Text>

        <View style={styles.stageList}>
          {stages.map((s, idx) => {
            const done = idx <= producingStep;
            return (
              <View key={s.label} style={styles.stageRow}>
                <Ionicons
                  name={done ? 'checkmark-circle' : s.icon}
                  size={20}
                  color={done ? '#D2F865' : '#475569'}
                />
                <Text style={[styles.stageText, done && styles.stageTextDone]}>{s.label}</Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Prompt Card */}
      <View style={styles.promptCard}>
        <View style={styles.promptHeader}>
          <Ionicons name="sparkles" size={16} color="#D2F865" />
          <Text style={styles.promptTitle}>Describe your beat</Text>
        </View>
        <TextInput
          value={prompt}
          onChangeText={setPrompt}
          multiline
          placeholder="e.g. Sad Afrobeats, 102 BPM, soft piano, heavy log drum, for a love song..."
          placeholderTextColor="#64748B"
          style={styles.textArea}
        />
        <View style={styles.promptActions}>
          <TouchableOpacity onPress={onQuickRecord} style={styles.voiceBtn}>
            <Ionicons name="mic" size={18} color="#FF4D6D" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleProduce()} style={styles.genBtn}>
            <Ionicons name="sparkles" size={16} color="#090A0F" />
            <Text style={styles.genBtnText}>Generate Beat</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 12 Genre Brains */}
      <Text style={styles.sectionLabel}>12 GENRE BRAINS</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.genreRow}
      >
        {GENRE_LIST.map(([id, info]) => {
          const active = selectedGenre === id;
          return (
            <TouchableOpacity
              key={id}
              onPress={() => setSelectedGenre(id)}
              style={[styles.genreChip, active && styles.genreChipActive]}
            >
              <View style={[styles.genreDot, { backgroundColor: active ? '#090A0F' : info.color }]} />
              <Text style={[styles.genreText, active && styles.genreTextActive]}>
                {info.label}
              </Text>
              <Text style={[styles.genreBpm, active && { color: '#090A0F' }]}>
                {info.bpm}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* 3 Variations Toggle */}
      <View style={styles.optionRow}>
        <View style={styles.optionLeft}>
          <Ionicons name="layers-outline" size={18} color="#D2F865" />
          <View>
            <Text style={styles.optionTitle}>3 Variations per prompt</Text>
            <Text style={styles.optionSub}>Switch A / B / C grooves instantly</Text>
          </View>
        </View>
        <Switch
          value={threeVariations}
          onValueChange={setThreeVariations}
          trackColor={{ false: '#23283A', true: '#D2F865' }}
        />
      </View>

      {/* Quick Ideas */}
      <Text style={styles.sectionLabel}>ONE-TAP IDEAS</Text>
      {QUICK_IDEAS.map((idea) => (
        <TouchableOpacity
          key={idea}
          onPress={() => {
            setPrompt(idea);
            handleProduce(idea);
          }}
          style={styles.ideaCard}
        >
          <Ionicons name="flash" size={16} color="#D2F865" />
          <Text style={styles.ideaText}>{idea}</Text>
          <Ionicons name="arrow-forward" size={16} color="#64748B" />
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090A0F' },
  content: { padding: 14, paddingBottom: 110 },
  promptCard: {
    backgroundColor: '#12141D',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#222638',
    marginBottom: 18,
  },
  promptHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  promptTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  textArea: {
    backgroundColor: '#0B0D14',
    color: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    minHeight: 84,
    textAlignVertical: 'top',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#1E2233',
  },
  promptActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  voiceBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#23141E',
    borderWidth: 1,
    borderColor: '#FF4D6D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  genBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#D2F865',
    borderRadius: 14,
    height: 46,
  },
  genBtnText: { color: '#090A0F', fontSize: 14, fontWeight: '900' },
  sectionLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 10,
  },
  genreRow: { gap: 8, paddingBottom: 16 },
  genreChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#12141D',
    borderWidth: 1,
    borderColor: '#222638',
  },
  genreChipActive: { backgroundColor: '#D2F865', borderColor: '#D2F865' },
  genreDot: { width: 7, height: 7, borderRadius: 4 },
  genreText: { color: '#E2E8F0', fontSize: 12, fontWeight: '700' },
  genreTextActive: { color: '#090A0F', fontWeight: '900' },
  genreBpm: { color: '#64748B', fontSize: 10, fontWeight: '700' },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#12141D',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#222638',
    marginBottom: 18,
  },
  optionLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  optionTitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  optionSub: { color: '#64748B', fontSize: 11, marginTop: 2 },
  ideaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#12141D',
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: '#222638',
    marginBottom: 8,
  },
  ideaText: { flex: 1, color: '#CBD5E1', fontSize: 12, lineHeight: 17 },
  producingWrap: {
    flex: 1,
    backgroundColor: '#090A0F',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  vinylRing: {
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 4,
    borderColor: '#D2F865',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#12141D',
    marginBottom: 20,
  },
  vinylInner: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: '#090A0F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pctText: { color: '#D2F865', fontSize: 28, fontWeight: '900' },
  pctSub: { color: '#64748B', fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  prodTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  prodSub: { color: '#94A3B8', fontSize: 13, marginTop: 4, marginBottom: 22 },
  stageList: { width: '100%', gap: 10 },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#12141D',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#222638',
  },
  stageText: { color: '#64748B', fontSize: 13, fontWeight: '700' },
  stageTextDone: { color: '#FFFFFF' },
});
