import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BeatProject, Genre, MusicalKey, MusicalScale } from '../types/studio';

interface Props {
  currentProject: BeatProject;
  onLoadTemplate: (template: {
    title: string;
    genre: Genre;
    bpm: number;
    key: MusicalKey;
    scale: MusicalScale;
  }) => void;
}

const TEMPLATES: {
  title: string;
  subtitle: string;
  genre: Genre;
  bpm: number;
  key: MusicalKey;
  scale: MusicalScale;
  accent: string;
}[] = [
  {
    title: 'Lagos Sunset Bounce',
    subtitle: 'Warm Rhodes, rimshot pocket & log drum',
    genre: 'afrobeats',
    bpm: 104,
    key: 'C',
    scale: 'minor',
    accent: '#F59E0B',
  },
  {
    title: 'Amapiano Private School',
    subtitle: 'Deep log drums, shakers & jazzy chords',
    genre: 'amapiano',
    bpm: 113,
    key: 'F',
    scale: 'minor',
    accent: '#8B5CF6',
  },
  {
    title: 'Midnight Velvet R&B',
    subtitle: 'Slow emotional chords & smooth 808',
    genre: 'rnb',
    bpm: 86,
    key: 'D',
    scale: 'minor',
    accent: '#06B6D4',
  },
  {
    title: '808 Freestyle Trap',
    subtitle: 'Rolling hi-hats, dark piano & punchy kick',
    genre: 'trap',
    bpm: 138,
    key: 'G',
    scale: 'minor',
    accent: '#F43F5E',
  },
  {
    title: 'Bright Acoustic Pop',
    subtitle: 'Uplifting major progression & crisp groove',
    genre: 'pop',
    bpm: 118,
    key: 'A',
    scale: 'major',
    accent: '#10B981',
  },
];

export const ProjectsScreen: React.FC<Props> = ({ currentProject, onLoadTemplate }) => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>BEAT TEMPLATES & SESSIONS</Text>
      <Text style={styles.heading}>Start From a Studio Pack</Text>
      <Text style={styles.sub}>
        Tap any studio pack to load a full multi-track beat instantly and start singing over it.
      </Text>

      {TEMPLATES.map((t) => {
        const isCurrent = currentProject.title === t.title;
        return (
          <TouchableOpacity
            key={t.title}
            onPress={() => onLoadTemplate(t)}
            style={[styles.card, isCurrent && styles.cardActive]}
          >
            <View style={[styles.iconBox, { backgroundColor: `${t.accent}22` }]}>
              <Ionicons name="musical-notes" size={20} color={t.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{t.title}</Text>
              <Text style={styles.cardSub}>{t.subtitle}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.metaTag}>{t.genre.toUpperCase()}</Text>
                <Text style={styles.metaTag}>{t.bpm} BPM</Text>
                <Text style={styles.metaTag}>
                  {t.key} {t.scale}
                </Text>
              </View>
            </View>
            <Ionicons name="play-circle" size={28} color={t.accent} />
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07090F' },
  content: { padding: 16, paddingBottom: 32 },
  eyebrow: { color: '#8B5CF6', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  heading: { color: '#F8FAFC', fontSize: 22, fontWeight: '800', marginTop: 4 },
  sub: { color: '#94A3B8', fontSize: 13, lineHeight: 19, marginTop: 4, marginBottom: 16 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#111521',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1F263B',
    marginBottom: 12,
  },
  cardActive: { borderColor: '#8B5CF6' },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: '#F8FAFC', fontSize: 15, fontWeight: '700' },
  cardSub: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  metaRow: { flexDirection: 'row', gap: 6, marginTop: 8 },
  metaTag: {
    color: '#CBD5E1',
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: '#1B2236',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
});
