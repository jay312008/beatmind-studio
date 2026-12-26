import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioRecorder,
} from 'expo-audio';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import {
  BeatProject,
  ChatMessage,
  Genre,
  INITIAL_PROJECT,
  MusicalKey,
  MusicalScale,
  ProducerMode,
  StepStage,
} from './src/types/studio';
import { BeatEngineHandle, HiddenBeatEngine } from './src/components/HiddenBeatEngine';
import { advanceStepByStep, processProducerMessage } from './src/engine/producerBrain';
import { StudioScreen } from './src/screens/StudioScreen';
import { ProducerScreen } from './src/screens/ProducerScreen';
import { VocalBoothScreen } from './src/screens/VocalBoothScreen';
import { ProjectsScreen } from './src/screens/ProjectsScreen';

type TabId = 'studio' | 'producer' | 'vocals' | 'packs';

const TABS: { id: TabId; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'studio', label: 'Studio', icon: 'grid' },
  { id: 'producer', label: 'Producer', icon: 'sparkles' },
  { id: 'vocals', label: 'Vocals', icon: 'mic' },
  { id: 'packs', label: 'Packs', icon: 'albums' },
];

function MainApp() {
  const [activeTab, setActiveTab] = useState<TabId>('studio');
  const [project, setProject] = useState<BeatProject>({
    ...INITIAL_PROJECT,
    tracks: {
      ...INITIAL_PROJECT.tracks,
      chords: { ...INITIAL_PROJECT.tracks.chords, enabled: true },
      drums: { ...INITIAL_PROJECT.tracks.drums, enabled: true },
    },
  });
  const [mode, setMode] = useState<ProducerMode>('step-by-step');
  const [currentStage, setCurrentStage] = useState<StepStage | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [activeBar, setActiveBar] = useState(0);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'producer',
      text: "Hey! I'm your AI Beat Producer. Record in the Vocals tab or upload from BandLab, then tell me the exact beat you want. Your real voice stays untouched—I'll build and arrange the beat around you.",
      timestamp: Date.now(),
      actionBadges: ['Vocal Identity Protected', '4-Track Studio Engine'],
    },
  ]);

  const beatEngineRef = useRef<BeatEngineHandle>(null);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const vocalPlayer = useAudioPlayer(project.vocal.uri ? { uri: project.vocal.uri } : null);

  useEffect(() => {
    beatEngineRef.current?.updateProject(project);
  }, [project]);

  useEffect(() => {
    if (vocalPlayer) {
      vocalPlayer.loop = true;
      vocalPlayer.volume = project.vocal.muted ? 0 : project.vocal.volume;
    }
  }, [vocalPlayer, project.vocal.muted, project.vocal.volume]);

  const stopPlayback = async () => {
    beatEngineRef.current?.stop();
    try {
      vocalPlayer?.pause();
      vocalPlayer?.seekTo(0);
    } catch {
      // ignore
    }
    setIsPlaying(false);
  };

  const startPlayback = async (targetProject: BeatProject = project) => {
    try {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
      beatEngineRef.current?.play(targetProject);
      setIsPlaying(true);

      if (targetProject.vocal.uri && !targetProject.vocal.muted && vocalPlayer) {
        vocalPlayer.volume = targetProject.vocal.volume;
        vocalPlayer.loop = true;
        vocalPlayer.seekTo(0);
        vocalPlayer.play();
      }
    } catch {
      Alert.alert('Playback Error', 'Could not start audio playback.');
    }
  };

  const togglePlay = () => {
    if (isPlaying) stopPlayback();
    else startPlayback(project);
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
  };

  const toggleRecordVocal = async () => {
    if (isRecording) {
      try {
        await audioRecorder.stop();
        const uri = audioRecorder.uri;
        setIsRecording(false);
        if (uri) {
          setProject((prev) => ({
            ...prev,
            vocal: { ...prev.vocal, uri, name: 'My Freestyle Vocal' },
          }));
          pushProducerMessage(
            "Got your vocal! Noise cleanup is ON and your voice is protected. Tell me what beat to build around it.",
            ['Vocal Recorded', 'Cleanup ON']
          );
        }
      } catch {
        setIsRecording(false);
      }
      return;
    }

    try {
      await stopPlayback();
      const status = await AudioModule.requestRecordingPermissionsAsync();
      if (!status.granted) {
        Alert.alert('Microphone Permission', 'Please allow microphone access to sing.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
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
      setProject((prev) => ({
        ...prev,
        vocal: { ...prev.vocal, uri: file.uri, name: file.name || 'BandLab Vocal' },
      }));
      pushProducerMessage(
        `Loaded "${file.name}" into your Vocal Track. Tell me what beat style to build around it!`,
        ['Vocal Imported', 'Identity Protected']
      );
    } catch {
      Alert.alert('Upload Error', 'Could not load audio file.');
    }
  };

  const handleSendMessage = (text: string) => {
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, role: 'user', text, timestamp: Date.now() },
    ]);
    const result = processProducerMessage(text, project, mode, currentStage);
    setProject(result.updatedProject);
    if (result.approvalStage) setCurrentStage(result.approvalStage);
    pushProducerMessage(result.reply, result.actionBadges, result.approvalStage);
    if (result.autoPlay) startPlayback(result.updatedProject);
  };

  const handleStepAction = (stage: StepStage, action: 'approve' | 'variation') => {
    const result = advanceStepByStep(project, stage, action);
    setProject(result.updatedProject);
    if (result.approvalStage) setCurrentStage(result.approvalStage);
    pushProducerMessage(result.reply, result.actionBadges, result.approvalStage);
    if (result.autoPlay) startPlayback(result.updatedProject);
  };

  const handleLoadTemplate = (t: {
    title: string;
    genre: Genre;
    bpm: number;
    key: MusicalKey;
    scale: MusicalScale;
  }) => {
    const updated: BeatProject = {
      ...project,
      title: t.title,
      genre: t.genre,
      bpm: t.bpm,
      key: t.key,
      scale: t.scale,
      tracks: {
        chords: { ...project.tracks.chords, enabled: true, muted: false },
        drums: { ...project.tracks.drums, enabled: true, muted: false },
        bass: { ...project.tracks.bass, enabled: true, muted: false },
        melody: { ...project.tracks.melody, enabled: true, muted: false },
      },
    };
    setProject(updated);
    setActiveTab('studio');
    startPlayback(updated);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <HiddenBeatEngine
        ref={beatEngineRef}
        onStep={(step, bar) => {
          setActiveStep(step);
          setActiveBar(bar);
        }}
      />

      {/* Persistent Pro Studio Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>BeatMind Studio</Text>
          <Text style={styles.sub}>
            {project.genre.toUpperCase()} • {project.bpm} BPM • {project.key} {project.scale}
          </Text>
        </View>

        <View style={styles.transport}>
          <TouchableOpacity
            onPress={() => setActiveTab('vocals')}
            style={[styles.recMini, isRecording && styles.recMiniOn]}
          >
            <Ionicons name="mic" size={16} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={togglePlay}
            style={[styles.playPill, isPlaying && styles.playPillOn]}
          >
            <Ionicons name={isPlaying ? 'stop' : 'play'} size={15} color="#fff" />
            <Text style={styles.playPillText}>{isPlaying ? 'Stop' : 'Play'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Active Screen */}
      <View style={styles.body}>
        {activeTab === 'studio' && (
          <StudioScreen
            project={project}
            isPlaying={isPlaying}
            activeStep={activeStep}
            activeBar={activeBar}
            onChangeProject={setProject}
            onTogglePlay={togglePlay}
            onOpenProducer={() => setActiveTab('producer')}
            onTriggerDrum={(d) => beatEngineRef.current?.triggerDrum(d)}
            onTriggerNote={(m) => beatEngineRef.current?.triggerNote(m)}
          />
        )}
        {activeTab === 'producer' && (
          <ProducerScreen
            messages={messages}
            mode={mode}
            currentStage={currentStage}
            onChangeMode={setMode}
            onSendMessage={handleSendMessage}
            onStepAction={handleStepAction}
          />
        )}
        {activeTab === 'vocals' && (
          <VocalBoothScreen
            project={project}
            isRecording={isRecording}
            onToggleRecord={toggleRecordVocal}
            onUploadVocal={uploadVocal}
            onChangeProject={setProject}
          />
        )}
        {activeTab === 'packs' && (
          <ProjectsScreen currentProject={project} onLoadTemplate={handleLoadTemplate} />
        )}
      </View>

      {/* Floating Pill Bottom Nav Bar (Reference Image 4 inspired) */}
      <View style={styles.floatingNavWrap} pointerEvents="box-none">
        <View style={styles.tabBar}>
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={[styles.tabItem, active && styles.tabItemActive]}
              >
                <Ionicons
                  name={tab.icon}
                  size={20}
                  color={active ? '#090A0F' : '#94A3B8'}
                />
                {active && <Text style={styles.tabLabelActive}>{tab.label}</Text>}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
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
  container: { flex: 1, backgroundColor: '#090A0F' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#161C2C',
  },
  brand: { color: '#F8FAFC', fontSize: 18, fontWeight: '800', letterSpacing: 0.2 },
  sub: { color: '#64748B', fontSize: 11, fontWeight: '700', marginTop: 2 },
  transport: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  recMini: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#251520',
    borderWidth: 1,
    borderColor: '#FF4D6D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recMiniOn: { backgroundColor: '#FF4D6D' },
  playPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#D2F865',
  },
  playPillOn: { backgroundColor: '#FF4D6D' },
  playPillText: { color: '#090A0F', fontSize: 13, fontWeight: '900' },
  body: { flex: 1 },
  floatingNavWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
    alignItems: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#151824EE',
    borderRadius: 999,
    padding: 6,
    borderWidth: 1,
    borderColor: '#272C40',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 999,
  },
  tabItemActive: {
    backgroundColor: '#D2F865',
    flex: 1.35,
  },
  tabLabelActive: { color: '#090A0F', fontSize: 12, fontWeight: '900' },
});
