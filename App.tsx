import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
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
  Album,
  BeatProject,
  ChatMessage,
  Genre,
  INITIAL_PROJECT,
  ProducerMode,
  SavedSong,
  StepStage,
} from './src/types/studio';
import { BeatEngineHandle, HiddenBeatEngine } from './src/components/HiddenBeatEngine';
import {
  advanceStepByStep,
  AI_MODELS,
  callLiveProducerLLM,
  GENRE_BRAINS,
  processProducerMessage,
} from './src/engine/producerBrain';
import { CreateScreen } from './src/screens/CreateScreen';
import { StudioScreen } from './src/screens/StudioScreen';
import { ProducerScreen } from './src/screens/ProducerScreen';
import { VocalBoothScreen } from './src/screens/VocalBoothScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { AnimatedScreen, PulseRing, SpringButton } from './src/components/Motion';

type TabId = 'create' | 'studio' | 'producer' | 'vocals' | 'library';

const TABS: { id: TabId; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'create', label: 'Create', icon: 'add-circle' },
  { id: 'studio', label: 'Studio', icon: 'grid' },
  { id: 'producer', label: 'AI', icon: 'sparkles' },
  { id: 'vocals', label: 'Vocals', icon: 'mic' },
  { id: 'library', label: 'Library', icon: 'albums' },
];

const INITIAL_ALBUMS: Album[] = [];

const INITIAL_SONGS: SavedSong[] = [];

function MainApp() {
  const [activeTab, setActiveTab] = useState<TabId>('studio');
  const [project, setProject] = useState<BeatProject>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('kickwise_project_v1');
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return INITIAL_PROJECT;
  });
  const [songs, setSongs] = useState<SavedSong[]>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('kickwise_songs');
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return INITIAL_SONGS;
  });
  const [albums, setAlbums] = useState<Album[]>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('kickwise_albums');
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return INITIAL_ALBUMS;
  });

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('kickwise_songs', JSON.stringify(songs));
      } catch {}
    }
  }, [songs]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('kickwise_albums', JSON.stringify(albums));
      } catch {}
    }
  }, [albums]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('kickwise_project_v1', JSON.stringify(project));
      } catch {}
    }
  }, [project]);

  const [mode, setMode] = useState<ProducerMode>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('kickwise_mode_v1');
      if (saved === 'quick' || saved === 'step-by-step') return saved;
    }
    return 'step-by-step';
  });

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('kickwise_mode_v1', mode);
      } catch {}
    }
  }, [mode]);

  const [currentStage, setCurrentStage] = useState<StepStage | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [activeBar, setActiveBar] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [totalSec, setTotalSec] = useState(0);
  const [sectionName, setSectionName] = useState('Intro');
  const [beatEnergy, setBeatEnergy] = useState(0);
  const [activeMsgId, setActiveMsgId] = useState<string | null>(null);
  const [stashedTracks, setStashedTracks] = useState<('chords' | 'drums' | 'bass' | 'melody')[]>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('kickwise_stashed_v1');
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return [];
  });
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('kickwise_stashed_v1', JSON.stringify(stashedTracks));
      } catch {}
    }
  }, [stashedTracks]);

  const [isThinking, setIsThinking] = useState(false);
  const [productionProgress, setProductionProgress] = useState<{
    step: number;
    total: number;
    label: string;
  } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>(AI_MODELS[0].id);
  const [apiKey, setApiKey] = useState<string>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      return window.localStorage.getItem('kickwise_nvapi_key') || '';
    }
    return '';
  });

  const saveApiKey = (val: string) => {
    const trimmed = val.trim();
    setApiKey(trimmed);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.localStorage.setItem('kickwise_nvapi_key', trimmed);
    }
    setSettingsOpen(false);
  };

  const DEFAULT_WELCOME: ChatMessage[] = [
    {
      id: 'welcome',
      role: 'producer',
      text: "Welcome to Kickwise! In Step-by-Step mode we'll plan and audition each instrument together before combining into a full song. Switch to ⚡ Quick Beat anytime for instant full songs.",
      timestamp: Date.now(),
      actionBadges: ['12 Genre Brains', 'Step-by-Step & Quick'],
    },
  ];

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('kickwise_messages_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}
    }
    return DEFAULT_WELCOME;
  });

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('kickwise_messages_v1', JSON.stringify(messages.slice(-40)));
      } catch {}
    }
  }, [messages]);

  const handleNewChat = () => {
    setMessages(DEFAULT_WELCOME);
    setStashedTracks([]);
    setCurrentStage(null);
    setActiveMsgId(null);
  };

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
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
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
    approvalStage?: StepStage,
    beatSnapshot?: BeatProject,
    snapshotLabel?: string
  ) => {
    const id = `${Date.now()}-${Math.random()}`;
    setMessages((prev) => [
      ...prev,
      {
        id,
        role: 'producer',
        text,
        timestamp: Date.now(),
        actionBadges,
        approvalStage,
        beatSnapshot,
        snapshotLabel,
      },
    ]);
    return id;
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
            vocal: { ...prev.vocal, uri, name: 'My Freestyle Take' },
          }));
          pushProducerMessage(
            'Vocal recorded! Save it to your Library anytime or tell me how to tweak the beat around it.',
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
        vocal: { ...prev.vocal, uri: file.uri, name: file.name || 'Imported Vocal' },
      }));
      pushProducerMessage(
        `Loaded "${file.name}". Ready to arrange the beat around your singing!`,
        ['Vocal Imported']
      );
    } catch {
      Alert.alert('Upload Error', 'Could not load audio file.');
    }
  };

  const handleGenerateBeat = async (prompt: string, genre: Genre) => {
    const brain = GENRE_BRAINS[genre];
    const base: BeatProject = {
      ...project,
      title: prompt.slice(0, 28) || `${brain.label} Beat`,
      genre,
      bpm: brain.bpm,
      key: brain.key,
      scale: brain.scale,
      coverColor: brain.color,
    };
    const res = await callLiveProducerLLM(`[Quick Create] ${prompt}`, base, 'quick', null, apiKey, selectedModel);
    setProject(res.updatedProject);
    const msgId = pushProducerMessage(
      res.reply,
      res.actionBadges,
      res.approvalStage,
      res.updatedProject,
      res.snapshotLabel || base.title
    );
    setActiveMsgId(msgId);
    // Auto-save created song to Library
    const autoTitle = res.snapshotLabel || base.title || `${brain.label} Beat`;
    setSongs((prev) => [
      {
        id: `song-${Date.now()}`,
        title: autoTitle,
        artist: 'You',
        albumId: null,
        genre: res.updatedProject.genre,
        bpm: res.updatedProject.bpm,
        key: res.updatedProject.key,
        scale: res.updatedProject.scale,
        coverColor: res.updatedProject.coverColor || brain.color,
        coverAccent: '#D2F865',
        coverImageUri: null,
        durationSec: res.updatedProject.durationSeconds || 150,
        vocalUri: res.updatedProject.vocal.uri,
        lyrics: res.updatedProject.vocal.lyrics,
        favorite: false,
        createdAt: Date.now(),
      },
      ...prev,
    ]);
    setActiveTab('studio');
    startPlayback(res.updatedProject);
  };

  const PRODUCTION_STEPS = [
    'Analyzing your musical direction & mood...',
    'Selecting key, scale & harmonic tension...',
    'Composing original 4-bar chord progression from scratch...',
    'Voicing piano / keys & setting pitch register...',
    'Designing unique 16-step drum & percussion pocket...',
    'Crafting 808 / log drum bassline locked to harmony...',
    'Writing counter-melody & rhythmic motifs...',
    'Auditioning groove & checking instrument balance...',
    'Applying EQ, compression, swing & spatial mix...',
    'Finalizing master & rendering playable track...',
  ];

  const handleSendMessage = async (text: string) => {
    const history = messages.slice(-8).map((m) => ({
      role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
      content: m.text,
    }));
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, role: 'user', text, timestamp: Date.now() },
    ]);
    setIsThinking(true);
    const result = await callLiveProducerLLM(
      text,
      project,
      mode,
      currentStage,
      apiKey,
      selectedModel,
      history,
      stashedTracks
    );
    setIsThinking(false);

    if (result.autoPlay) {
      for (let i = 0; i < PRODUCTION_STEPS.length; i++) {
        setProductionProgress({
          step: i + 1,
          total: PRODUCTION_STEPS.length,
          label: PRODUCTION_STEPS[i],
        });
        await new Promise((r) => setTimeout(r, 320));
      }
      setProductionProgress(null);
    }

    setProject(result.updatedProject);
    if (result.stashedTrack && !stashedTracks.includes(result.stashedTrack)) {
      setStashedTracks((prev) => [...prev, result.stashedTrack!]);
    }
    if (result.approvalStage) setCurrentStage(result.approvalStage);
    const msgId = pushProducerMessage(
      result.reply,
      result.actionBadges,
      result.approvalStage,
      result.autoPlay ? result.updatedProject : undefined,
      result.snapshotLabel
    );
    if (result.autoPlay) {
      setActiveMsgId(msgId);
      startPlayback(result.updatedProject);
      // Auto-save full songs (Quick Beat or Combined All) to Library playlist
      if (result.combinedAll || (mode === 'quick' && !result.stashedTrack)) {
        const autoTitle =
          result.snapshotLabel ||
          result.updatedProject.title ||
          `${GENRE_BRAINS[result.updatedProject.genre].label} Song`;
        setSongs((prev) => [
          {
            id: `song-${Date.now()}`,
            title: autoTitle,
            artist: 'You',
            albumId: null,
            genre: result.updatedProject.genre,
            bpm: result.updatedProject.bpm,
            key: result.updatedProject.key,
            scale: result.updatedProject.scale,
            coverColor: result.updatedProject.coverColor || '#D2F865',
            coverAccent: '#D2F865',
            coverImageUri: null,
            durationSec: result.updatedProject.durationSeconds || 150,
            vocalUri: result.updatedProject.vocal.uri,
            lyrics: result.updatedProject.vocal.lyrics,
            favorite: false,
            createdAt: Date.now(),
          },
          ...prev,
        ]);
      }
    }
  };

  const handleStepAction = (stage: StepStage, action: 'approve' | 'variation') => {
    const result = advanceStepByStep(project, stage, action);
    setProject(result.updatedProject);
    if (result.approvalStage) setCurrentStage(result.approvalStage);
    pushProducerMessage(result.reply, result.actionBadges, result.approvalStage);
    if (result.autoPlay) startPlayback(result.updatedProject);
  };

  const handleSaveCurrentSong = (
    title: string,
    albumId: string | null,
    coverColor: string,
    coverImageUri?: string | null
  ) => {
    const newSong: SavedSong = {
      id: `song-${Date.now()}`,
      title,
      artist: 'You',
      albumId,
      genre: project.genre,
      bpm: project.bpm,
      key: project.key,
      scale: project.scale,
      coverColor,
      coverAccent: '#D2F865',
      coverImageUri: coverImageUri || null,
      durationSec: project.durationSeconds || 135,
      vocalUri: project.vocal.uri,
      lyrics: project.vocal.lyrics,
      favorite: false,
      customPlan: project.customPlan,
      arrangement: project.arrangement,
      createdAt: Date.now(),
    };
    setSongs((prev) => [newSong, ...prev]);
  };

  const handlePlaySavedSong = (song: SavedSong) => {
    const updated: BeatProject = {
      ...project,
      title: song.title,
      genre: song.genre,
      bpm: song.bpm,
      key: song.key,
      scale: song.scale,
      coverColor: song.coverColor,
      customPlan: song.customPlan,
      arrangement: song.arrangement || project.arrangement,
      durationSeconds: song.durationSec,
      vocal: { ...project.vocal, uri: song.vocalUri, lyrics: song.lyrics },
      tracks: {
        chords: { ...project.tracks.chords, enabled: true, muted: false },
        drums: { ...project.tracks.drums, enabled: true, muted: false },
        bass: { ...project.tracks.bass, enabled: true, muted: false },
        melody: { ...project.tracks.melody, enabled: true, muted: false },
      },
    };
    setProject(updated);
    startPlayback(updated);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <HiddenBeatEngine
        ref={beatEngineRef}
        onStep={(step, bar, telemetry) => {
          setActiveStep(step);
          setActiveBar(bar);
          if (telemetry?.elapsedSec !== undefined) setElapsedSec(telemetry.elapsedSec);
          if (telemetry?.totalSec !== undefined) setTotalSec(telemetry.totalSec);
          if (telemetry?.sectionName) setSectionName(telemetry.sectionName);
          if (telemetry?.energy !== undefined) setBeatEnergy(telemetry.energy);
        }}
      />

      {/* Kickwise Branded Top Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Image
            source={require('./assets/kickwise-logo.jpg')}
            style={styles.logoImg}
          />
          <View>
            <Text style={styles.brand}>Kickwise</Text>
            <Text style={styles.sub}>
              {project.genre.toUpperCase()} • {project.bpm} BPM • {project.key} {project.scale}
            </Text>
          </View>
        </View>

        <View style={styles.transport}>
          <SpringButton
            onPress={() => setSettingsOpen(true)}
            style={styles.gearBtn}
          >
            <Ionicons
              name="key-outline"
              size={16}
              color={apiKey ? '#D2F865' : '#94A3B8'}
            />
          </SpringButton>
          <SpringButton
            onPress={() => setActiveTab('vocals')}
            style={[styles.iconBtn, isRecording && styles.recOn]}
          >
            <Ionicons name="mic" size={16} color="#fff" />
          </SpringButton>
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <PulseRing active={isPlaying} color="#D2F865" size={40} />
            <SpringButton
              onPress={togglePlay}
              style={[styles.playPill, isPlaying && styles.playPillOn]}
            >
              <Ionicons
                name={isPlaying ? 'stop' : 'play'}
                size={15}
                color={isPlaying ? '#fff' : '#090A0F'}
              />
            </SpringButton>
          </View>
        </View>
      </View>

      {/* AI Model Selector Modal (5 Verified Working Models) */}
      <Modal visible={settingsOpen} transparent animationType="fade">
        <View style={styles.keyBackdrop}>
          <View style={styles.keyCard}>
            <Text style={styles.keyTitle}>Choose AI Producer Model</Text>
            <Text style={styles.keySub}>
              Connected automatically via NVIDIA NIM — all 5 models live-verified.
            </Text>
            <View style={{ gap: 8, marginBottom: 14 }}>
              {AI_MODELS.map((m) => {
                const active = selectedModel === m.id;
                return (
                  <TouchableOpacity
                    key={m.id}
                    onPress={() => {
                      setSelectedModel(m.id);
                      setSettingsOpen(false);
                    }}
                    style={[
                      styles.modelRow,
                      active && styles.modelRowActive,
                    ]}
                  >
                    <View>
                      <Text style={[styles.modelLabel, active && { color: '#090A0F' }]}>
                        {m.label}
                      </Text>
                      <Text style={[styles.modelTag, active && { color: '#1E293B' }]}>
                        {m.tag}
                      </Text>
                    </View>
                    {active && <Ionicons name="checkmark-circle" size={20} color="#090A0F" />}
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity
              onPress={() => setSettingsOpen(false)}
              style={styles.keyCancel}
            >
              <Text style={styles.keyCancelText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Active Screen with Smooth Fade + Glide Transition */}
      <View style={styles.body}>
        <AnimatedScreen screenKey={activeTab}>
          {activeTab === 'create' && (
            <CreateScreen
              activeGenre={project.genre}
              onGenerateBeat={handleGenerateBeat}
              onQuickRecord={() => setActiveTab('vocals')}
            />
          )}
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
              isPlaying={isPlaying}
              isThinking={isThinking}
              productionProgress={productionProgress}
              activeMsgId={activeMsgId}
              activeBar={activeBar}
              elapsedSec={elapsedSec}
              totalSec={totalSec}
              sectionName={sectionName}
              beatEnergy={beatEnergy}
              stashedCount={stashedTracks.length}
              onChangeMode={setMode}
              onSendMessage={handleSendMessage}
              onStepAction={handleStepAction}
              onPlaySnapshot={(msgId, snap) => {
                setActiveMsgId(msgId);
                setProject(snap);
                startPlayback(snap);
              }}
              onStopPlayback={() => {
                setActiveMsgId(null);
                stopPlayback();
              }}
              onSeekBar={(bar) => beatEngineRef.current?.seekToBar(bar)}
              onAdjustSnapshotVolume={(snap, delta) => {
                const clamp = (v: number) => Math.max(0.1, Math.min(1, v + delta));
                const updated: BeatProject = {
                  ...snap,
                  tracks: {
                    chords: { ...snap.tracks.chords, volume: clamp(snap.tracks.chords.volume) },
                    drums: { ...snap.tracks.drums, volume: clamp(snap.tracks.drums.volume) },
                    bass: { ...snap.tracks.bass, volume: clamp(snap.tracks.bass.volume) },
                    melody: { ...snap.tracks.melody, volume: clamp(snap.tracks.melody.volume) },
                  },
                };
                setProject(updated);
                beatEngineRef.current?.updateProject(updated);
              }}
              onOpenInStudio={(snap) => {
                setProject(snap);
                setActiveTab('studio');
              }}
              onNewChat={handleNewChat}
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
          {activeTab === 'library' && (
            <LibraryScreen
              songs={songs}
              albums={albums}
              currentProject={project}
              isPlaying={isPlaying}
              elapsedSec={elapsedSec}
              totalSec={totalSec}
              onSeekBar={(bar) => beatEngineRef.current?.seekToBar(bar)}
              onPlaySong={handlePlaySavedSong}
              onTogglePlay={togglePlay}
              onSaveCurrentSong={handleSaveCurrentSong}
              onCreateAlbum={(title, coverColor) =>
                setAlbums((prev) => [
                  { id: `alb-${Date.now()}`, title, coverColor, coverAccent: '#D2F865', createdAt: Date.now() },
                  ...prev,
                ])
              }
              onAssignSongToAlbum={(songId, albumId) =>
                setSongs((prev) =>
                  prev.map((s) => (s.id === songId ? { ...s, albumId } : s))
                )
              }
              onToggleFavorite={(id) =>
                setSongs((prev) =>
                  prev.map((s) => (s.id === id ? { ...s, favorite: !s.favorite } : s))
                )
              }
            />
          )}
        </AnimatedScreen>
      </View>

      {/* Fixed Uniform Floating Pill Bottom Nav Bar */}
      <View style={styles.floatingNavWrap} pointerEvents="box-none">
        <View style={styles.tabBar}>
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <SpringButton
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                scaleTo={0.92}
                containerStyle={{ flex: 1 }}
                style={styles.tabItem}
              >
                <View style={[styles.tabIconPill, active && styles.tabIconPillActive]}>
                  <Ionicons
                    name={tab.icon}
                    size={18}
                    color={active ? '#090A0F' : '#94A3B8'}
                  />
                </View>
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {tab.label}
                </Text>
              </SpringButton>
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
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#161C2C',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoImg: { width: 34, height: 34, borderRadius: 10 },
  brand: { color: '#F8FAFC', fontSize: 17, fontWeight: '900', letterSpacing: 0.3 },
  sub: { color: '#64748B', fontSize: 10, fontWeight: '700', marginTop: 1 },
  transport: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#251520',
    borderWidth: 1,
    borderColor: '#FF4D6D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recOn: { backgroundColor: '#FF4D6D' },
  playPill: {
    width: 40,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#D2F865',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playPillOn: { backgroundColor: '#FF4D6D' },
  body: { flex: 1 },
  floatingNavWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 10,
    alignItems: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#121520F2',
    borderRadius: 24,
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: '#252A3D',
    width: '100%',
    alignItems: 'center',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabIconPill: {
    width: 46,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconPillActive: {
    backgroundColor: '#D2F865',
  },
  tabLabel: { color: '#64748B', fontSize: 10, fontWeight: '700' },
  tabLabelActive: { color: '#D2F865', fontSize: 10, fontWeight: '900' },
  gearBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#12141D',
    borderWidth: 1,
    borderColor: '#222638',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyBackdrop: {
    flex: 1,
    backgroundColor: '#000000BB',
    justifyContent: 'center',
    padding: 20,
  },
  keyCard: {
    backgroundColor: '#12141D',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#222638',
  },
  keyTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  keySub: { color: '#94A3B8', fontSize: 12, marginTop: 4, marginBottom: 14 },
  keyInput: {
    backgroundColor: '#090A0F',
    color: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#222638',
    marginBottom: 14,
  },
  keyBtns: { flexDirection: 'row', gap: 10 },
  keyCancel: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#1E2233',
    alignItems: 'center',
  },
  keyCancelText: { color: '#CBD5E1', fontWeight: '700' },
  keySave: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#D2F865',
    alignItems: 'center',
  },
  keySaveText: { color: '#090A0F', fontWeight: '900' },
  modelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#090A0F',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#222638',
  },
  modelRowActive: {
    backgroundColor: '#D2F865',
    borderColor: '#D2F865',
  },
  modelLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  modelTag: { color: '#94A3B8', fontSize: 11, marginTop: 2 },
});
