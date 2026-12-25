import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Audio } from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import {
  BeatProject,
  ChatMessage,
  INITIAL_PROJECT,
  ProducerMode,
  StepStage,
} from './src/types/studio';
import { BeatEngineHandle, HiddenBeatEngine } from './src/components/HiddenBeatEngine';
import { StudioDrawer } from './src/components/StudioDrawer';
import { advanceStepByStep, processProducerMessage } from './src/engine/producerBrain';

const QUICK_PROMPTS = [
  'Make an Afrobeats beat',
  'Switch to Amapiano with log drum',
  'Make it R&B and slower',
  'Change the piano chords',
  'Add subtle autotune & cleanup',
];

function MainApp() {
  const [project, setProject] = useState<BeatProject>(INITIAL_PROJECT);
  const [mode, setMode] = useState<ProducerMode>('step-by-step');
  const [currentStage, setCurrentStage] = useState<StepStage | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [studioOpen, setStudioOpen] = useState(false);
  const [inputText, setInputText] = useState('');

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'producer',
      text: "Hey! I'm your AI Beat Producer. Record your freestyle or upload a vocal from BandLab, then tell me the vibe you want. Your real voice stays untouched—I'll build the beat around you.",
      timestamp: Date.now(),
      actionBadges: ['Vocal Identity Protected', 'Step-by-Step Ready'],
    },
  ]);

  const beatEngineRef = useRef<BeatEngineHandle>(null);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const vocalSoundRef = useRef<Audio.Sound | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    beatEngineRef.current?.updateProject(project);
  }, [project]);

  useEffect(() => {
    return () => {
      vocalSoundRef.current?.unloadAsync();
      recordingRef.current?.stopAndUnloadAsync();
    };
  }, []);

  const stopPlayback = async () => {
    beatEngineRef.current?.stop();
    if (vocalSoundRef.current) {
      try {
        await vocalSoundRef.current.stopAsync();
      } catch {
        // ignore
      }
    }
    setIsPlaying(false);
  };

  const startPlayback = async (targetProject: BeatProject = project) => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      beatEngineRef.current?.play(targetProject);
      setIsPlaying(true);

      if (targetProject.vocal.uri && !targetProject.vocal.muted) {
        if (vocalSoundRef.current) {
          await vocalSoundRef.current.unloadAsync();
        }
        const { sound } = await Audio.Sound.createAsync(
          { uri: targetProject.vocal.uri },
          { shouldPlay: true, isLooping: true, volume: targetProject.vocal.volume }
        );
        vocalSoundRef.current = sound;
      }
    } catch (err) {
      Alert.alert('Playback Error', 'Could not start audio playback.');
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback(project);
    }
  };

  const toggleRecordVocal = async () => {
    if (isRecording) {
      try {
        const rec = recordingRef.current;
        if (rec) {
          await rec.stopAndUnloadAsync();
          const uri = rec.getURI();
          const status = await rec.getStatusAsync();
          recordingRef.current = null;
          setIsRecording(false);

          if (uri) {
            const updated: BeatProject = {
              ...project,
              vocal: {
                ...project.vocal,
                uri,
                name: 'My Freestyle Vocal',
                durationMs: status.durationMillis || 0,
              },
            };
            setProject(updated);
            pushProducerMessage(
              "Got your vocal! Noise cleanup is on and your real voice is locked in. Tell me what beat to build around it (e.g. 'Make an Afrobeats beat')—or switch between Quick and Step-by-Step mode at the top.",
              ['Vocal Recorded', 'Cleanup ON']
            );
          }
        }
      } catch {
        setIsRecording(false);
      }
      return;
    }

    try {
      await stopPlayback();
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Microphone Permission', 'Please allow microphone access to sing in the app.');
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
    } catch {
      Alert.alert('Recording Error', 'Could not start recording.');
    }
  };

  const uploadVocal = async () => {
    try {
      await stopPlayback();
      const res = await DocumentPicker.getDocumentAsync({
        type: ['audio/*'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.length) return;
      const file = res.assets[0];
      const updated: BeatProject = {
        ...project,
        vocal: {
          ...project.vocal,
          uri: file.uri,
          name: file.name || 'Uploaded Vocal',
        },
      };
      setProject(updated);
      pushProducerMessage(
        `Loaded "${file.name}" into your vocal track. What style of beat should we build around your singing?`,
        ['Vocal Loaded', 'Identity Protected']
      );
    } catch {
      Alert.alert('Upload Error', 'Could not load audio file.');
    }
  };

  const pushProducerMessage = (
    text: string,
    actionBadges?: string[],
    approvalStage?: StepStage
  ) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        role: 'producer',
        text,
        timestamp: Date.now(),
        actionBadges,
        approvalStage,
      },
    ]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const handleSend = (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if (!text) return;
    if (!overrideText) setInputText('');

    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-u`,
        role: 'user',
        text,
        timestamp: Date.now(),
      },
    ]);

    const result = processProducerMessage(text, project, mode, currentStage);
    setProject(result.updatedProject);
    if (result.approvalStage) setCurrentStage(result.approvalStage);
    pushProducerMessage(result.reply, result.actionBadges, result.approvalStage);

    if (result.autoPlay) {
      startPlayback(result.updatedProject);
    }
  };

  const handleStepAction = (stage: StepStage, action: 'approve' | 'variation') => {
    const result = advanceStepByStep(project, stage, action);
    setProject(result.updatedProject);
    if (result.approvalStage) setCurrentStage(result.approvalStage);
    pushProducerMessage(result.reply, result.actionBadges, result.approvalStage);
    if (result.autoPlay) {
      startPlayback(result.updatedProject);
    }
  };

  const activeTrackCount = Object.values(project.tracks).filter((t) => t.enabled && !t.muted).length;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <HiddenBeatEngine ref={beatEngineRef} onStep={(step) => setActiveStep(step)} />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brand}>BeatMind</Text>
          <Text style={styles.projectMeta}>
            {project.genre.toUpperCase()} • {project.bpm} BPM • {project.key} {project.scale}
          </Text>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity
            onPress={() => setMode(mode === 'quick' ? 'step-by-step' : 'quick')}
            style={styles.modePill}
          >
            <Text style={styles.modeText}>
              {mode === 'quick' ? '⚡ Quick' : '🎛 Step-by-Step'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setStudioOpen(true)} style={styles.studioBtn}>
            <Ionicons name="options-outline" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Vocal & Transport Strip */}
      <View style={styles.transportCard}>
        <View style={styles.transportTop}>
          <TouchableOpacity
            onPress={toggleRecordVocal}
            style={[styles.recBtn, isRecording && styles.recBtnActive]}
          >
            <Ionicons name={isRecording ? 'stop' : 'mic'} size={18} color="#fff" />
            <Text style={styles.recText}>{isRecording ? 'Stop Rec' : 'Sing'}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={uploadVocal} style={styles.uploadBtn}>
            <Ionicons name="cloud-upload-outline" size={17} color="#CBD5E1" />
            <Text style={styles.uploadText}>Upload</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={togglePlay}
            style={[styles.playBtn, isPlaying && styles.playBtnActive]}
          >
            <Ionicons name={isPlaying ? 'pause' : 'play'} size={18} color="#fff" />
            <Text style={styles.playText}>{isPlaying ? 'Stop' : 'Play Mix'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statusStrip}>
          <Text style={styles.vocalLabel} numberOfLines={1}>
            🎤 {project.vocal.name || 'No vocal yet'} • {activeTrackCount}/4 beat layers active
          </Text>
          <View style={styles.beatDots}>
            {[0, 4, 8, 12].map((s) => (
              <View
                key={s}
                style={[
                  styles.beatDot,
                  isPlaying && activeStep >= s && activeStep < s + 4 && styles.beatDotActive,
                ]}
              />
            ))}
          </View>
        </View>
      </View>

      {/* Producer Chat */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.chatList}
        renderItem={({ item }) => {
          const isUser = item.role === 'user';
          return (
            <View style={[styles.msgBubble, isUser ? styles.userBubble : styles.producerBubble]}>
              {!isUser && <Text style={styles.producerTag}>AI PRODUCER</Text>}
              <Text style={styles.msgText}>{item.text}</Text>

              {item.actionBadges && item.actionBadges.length > 0 && (
                <View style={styles.badgeRow}>
                  {item.actionBadges.map((b, i) => (
                    <View key={i} style={styles.badge}>
                      <Text style={styles.badgeText}>{b}</Text>
                    </View>
                  ))}
                </View>
              )}

              {!isUser &&
                mode === 'step-by-step' &&
                item.approvalStage &&
                item.approvalStage !== 'arranged' &&
                item.approvalStage === currentStage && (
                  <View style={styles.approvalRow}>
                    <TouchableOpacity
                      onPress={() => handleStepAction(item.approvalStage!, 'variation')}
                      style={styles.altBtn}
                    >
                      <Text style={styles.altBtnText}>Try Another</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleStepAction(item.approvalStage!, 'approve')}
                      style={styles.approveBtn}
                    >
                      <Text style={styles.approveBtnText}>Approve & Next →</Text>
                    </TouchableOpacity>
                  </View>
                )}
            </View>
          );
        }}
      />

      {/* Quick Prompt Chips */}
      <View style={styles.promptBar}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={QUICK_PROMPTS}
          keyExtractor={(item) => item}
          contentContainerStyle={{ paddingHorizontal: 14, gap: 8 }}
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => handleSend(item)} style={styles.promptChip}>
              <Text style={styles.promptChipText}>{item}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Chat Input */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={10}
      >
        <View style={styles.inputBar}>
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder="Tell your producer what you want..."
            placeholderTextColor="#64748B"
            style={styles.input}
            onSubmitEditing={() => handleSend()}
            returnKeyType="send"
          />
          <TouchableOpacity onPress={() => handleSend()} style={styles.sendBtn}>
            <Ionicons name="arrow-up" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <StudioDrawer
        visible={studioOpen}
        project={project}
        onClose={() => setStudioOpen(false)}
        onChangeProject={setProject}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090B11' },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#171C28',
  },
  brand: { color: '#fff', fontSize: 19, fontWeight: '800', letterSpacing: 0.3 },
  projectMeta: { color: '#8B95B0', fontSize: 11, fontWeight: '600', marginTop: 2 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  modePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#1B2133',
    borderWidth: 1,
    borderColor: '#2B344D',
  },
  modeText: { color: '#E2E8F0', fontSize: 12, fontWeight: '700' },
  studioBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#1B2133',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2B344D',
  },
  transportCard: {
    marginHorizontal: 14,
    marginTop: 10,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#121622',
    borderWidth: 1,
    borderColor: '#1E2538',
  },
  transportTop: { flexDirection: 'row', gap: 8 },
  recBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#2A1925',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  recBtnActive: { backgroundColor: '#EF4444' },
  recText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#1A2030',
    borderWidth: 1,
    borderColor: '#2A334B',
  },
  uploadText: { color: '#CBD5E1', fontWeight: '600', fontSize: 13 },
  playBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#7C5CFF',
  },
  playBtnActive: { backgroundColor: '#22C55E' },
  playText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  statusStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  vocalLabel: { color: '#94A3B8', fontSize: 12, flex: 1, marginRight: 8 },
  beatDots: { flexDirection: 'row', gap: 5 },
  beatDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#262F45' },
  beatDotActive: { backgroundColor: '#7C5CFF' },
  chatList: { padding: 14, gap: 12 },
  msgBubble: {
    maxWidth: '88%',
    padding: 13,
    borderRadius: 16,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#7C5CFF',
    borderBottomRightRadius: 4,
  },
  producerBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#151A28',
    borderWidth: 1,
    borderColor: '#222B40',
    borderBottomLeftRadius: 4,
  },
  producerTag: {
    color: '#A78BFA',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 4,
  },
  msgText: { color: '#F8FAFC', fontSize: 14, lineHeight: 20 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#222A40',
  },
  badgeText: { color: '#C4B5FD', fontSize: 11, fontWeight: '600' },
  approvalRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  altBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#1E2538',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  altBtnText: { color: '#E2E8F0', fontSize: 12, fontWeight: '700' },
  approveBtn: {
    flex: 1.3,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#22C55E',
    alignItems: 'center',
  },
  approveBtnText: { color: '#052E16', fontSize: 12, fontWeight: '800' },
  promptBar: { paddingVertical: 8 },
  promptChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#151B2A',
    borderWidth: 1,
    borderColor: '#263048',
  },
  promptChipText: { color: '#CBD5E1', fontSize: 12, fontWeight: '600' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: '#171C28',
  },
  input: {
    flex: 1,
    backgroundColor: '#141926',
    color: '#fff',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#232C42',
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#7C5CFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
