import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { Ionicons } from '@expo/vector-icons';
import { BeatProject, ChatMessage, ProducerMode, StepStage } from '../types/studio';
import { AnimatedEntrance, LiveWaveform, SpringButton } from '../components/Motion';
import { downloadBeatAsWav } from '../engine/wavExporter';

interface Props {
  messages: ChatMessage[];
  mode: ProducerMode;
  currentStage: StepStage | null;
  isPlaying: boolean;
  isThinking: boolean;
  productionProgress: { step: number; total: number; label: string } | null;
  activeMsgId: string | null;
  activeBar: number;
  elapsedSec: number;
  totalSec: number;
  sectionName: string;
  beatEnergy: number;
  stashedCount: number;
  onChangeMode: (mode: ProducerMode) => void;
  onSendMessage: (text: string) => void;
  onStepAction: (stage: StepStage, action: 'approve' | 'variation') => void;
  onPlaySnapshot: (msgId: string, snapshot: BeatProject) => void;
  onStopPlayback: () => void;
  onSeekBar: (bar: number) => void;
  onAdjustSnapshotVolume: (snapshot: BeatProject, delta: number) => void;
  onOpenInStudio: (snapshot: BeatProject) => void;
  onNewChat: () => void;
}

const SUGGESTIONS = [
  'Make a 3-minute sad Afrobeats song',
  'Make a sad low-pitch piano at 90 BPM',
  'Add smooth drums to match',
  'Combine all saved layers into a full song',
];

export const ProducerScreen: React.FC<Props> = ({
  messages,
  mode,
  currentStage,
  isPlaying,
  isThinking,
  productionProgress,
  activeMsgId,
  activeBar,
  elapsedSec,
  totalSec,
  sectionName,
  beatEnergy,
  stashedCount,
  onChangeMode,
  onSendMessage,
  onStepAction,
  onPlaySnapshot,
  onStopPlayback,
  onSeekBar,
  onAdjustSnapshotVolume,
  onOpenInStudio,
  onNewChat,
}) => {
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const send = (override?: string) => {
    const val = (override ?? input).trim();
    if (!val) return;
    if (!override) setInput('');
    onSendMessage(val);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 120);
  };

  const handleVoiceSpeak = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SR) {
        Alert.alert('Voice Input', 'Your browser does not support Speech Recognition. Try Chrome on Android/Desktop.');
        return;
      }
      const recognition = new SR();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.onstart = () => setListening(true);
      recognition.onend = () => setListening(false);
      recognition.onerror = () => setListening(false);
      recognition.onresult = (e: any) => {
        const transcript = e?.results?.[0]?.[0]?.transcript || '';
        if (transcript.trim()) {
          setInput(transcript.trim());
          send(transcript.trim());
        }
      };
      recognition.start();
    } else {
      Alert.alert('Voice Input', 'Use your keyboard microphone icon on mobile to speak directly to Kickwise!');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {/* Mode Switch Header */}
      <View style={styles.modeBar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TouchableOpacity
            onPress={onNewChat}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: '#1E2233',
              paddingHorizontal: 9,
              paddingVertical: 6,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: '#2E344D',
            }}
          >
            <Ionicons name="add" size={14} color="#D2F865" />
            <Text style={{ color: '#F8FAFC', fontSize: 11, fontWeight: '800' }}>New Chat</Text>
          </TouchableOpacity>
          {stashedCount > 0 && (
            <Text style={styles.stashTag}>{stashedCount} layers</Text>
          )}
        </View>
        <View style={styles.segmented}>
          <TouchableOpacity
            onPress={() => onChangeMode('step-by-step')}
            style={[styles.segBtn, mode === 'step-by-step' && styles.segBtnActive]}
          >
            <Text style={[styles.segText, mode === 'step-by-step' && styles.segTextActive]}>
              Step-by-Step
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onChangeMode('quick')}
            style={[styles.segBtn, mode === 'quick' && styles.segBtnActive]}
          >
            <Text style={[styles.segText, mode === 'quick' && styles.segTextActive]}>
              ⚡ Quick Beat
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListFooterComponent={
          productionProgress ? (
            <View style={styles.progressCard}>
              <View style={styles.progressTop}>
                <ActivityIndicator size="small" color="#D2F865" />
                <Text style={styles.progressTitle}>
                  Producing Beat • Step {productionProgress.step}/{productionProgress.total}
                </Text>
              </View>
              <Text style={styles.progressLabel}>{productionProgress.label}</Text>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${(productionProgress.step / productionProgress.total) * 100}%` },
                  ]}
                />
              </View>
            </View>
          ) : isThinking ? (
            <View style={styles.thinkingRow}>
              <ActivityIndicator size="small" color="#D2F865" />
              <Text style={styles.thinkingText}>Kickwise AI is thinking...</Text>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const isUser = item.role === 'user';
          const isThisPlaying = isPlaying && activeMsgId === item.id;
          return (
            <AnimatedEntrance style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
              {!isUser && (
                <View style={styles.aiHeader}>
                  <Ionicons name="sparkles" size={12} color="#D2F865" />
                  <Text style={styles.aiTag}>KICKWISE AI</Text>
                </View>
              )}
              <Text style={styles.text}>{item.text}</Text>

              {/* Inline Playable Beat Player Card */}
              {!isUser && item.beatSnapshot && (
                <View style={styles.playerCard}>
                  <View style={styles.playerTop}>
                    <SpringButton
                      onPress={() =>
                        isThisPlaying
                          ? onStopPlayback()
                          : onPlaySnapshot(item.id, item.beatSnapshot!)
                      }
                      scaleTo={0.88}
                      style={[styles.playBtn, isThisPlaying && styles.playBtnOn]}
                    >
                      <Ionicons
                        name={isThisPlaying ? 'pause' : 'play'}
                        size={16}
                        color="#090A0F"
                      />
                    </SpringButton>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.snapTitle} numberOfLines={1}>
                        {item.snapshotLabel || item.beatSnapshot.title}
                      </Text>
                      <Text style={styles.snapMeta}>
                        {item.beatSnapshot.genre.toUpperCase()} • {item.beatSnapshot.bpm} BPM •{' '}
                        {item.beatSnapshot.key} {item.beatSnapshot.scale}
                      </Text>
                    </View>

                    {/* Volume Low / High */}
                    <View style={styles.volGroup}>
                      <SpringButton
                        onPress={() => onAdjustSnapshotVolume(item.beatSnapshot!, -0.15)}
                        style={styles.volBtn}
                      >
                        <Ionicons name="volume-low" size={14} color="#CBD5E1" />
                      </SpringButton>
                      <SpringButton
                        onPress={() => onAdjustSnapshotVolume(item.beatSnapshot!, 0.15)}
                        style={styles.volBtn}
                      >
                        <Ionicons name="volume-high" size={14} color="#D2F865" />
                      </SpringButton>
                    </View>
                  </View>

                  {/* Real Sound-Reactive Waveform inside Chat Player */}
                  <View style={{ marginTop: 10 }}>
                    <LiveWaveform
                      active={isThisPlaying}
                      level={beatEnergy}
                      color={isThisPlaying ? '#D2F865' : '#334155'}
                      barCount={18}
                      maxHeight={26}
                    />
                  </View>

                  {/* Smooth Draggable / Tappable Timeline Progress Bar + Live Timer */}
                  {(() => {
                    const snapDur = item.beatSnapshot!.durationSeconds || 150;
                    const dur = isThisPlaying && totalSec > 0 ? totalSec : snapDur;
                    const pct = isThisPlaying && dur > 0 ? Math.min(100, (elapsedSec / dur) * 100) : 0;
                    const fmt = (s: number) =>
                      `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
                    const sections = item.beatSnapshot!.arrangement || [
                      { name: 'Intro', bars: 4, tracks: ['chords'] },
                      { name: 'Verse', bars: 16, tracks: ['chords', 'drums', 'bass'] },
                      { name: 'Hook', bars: 16, tracks: ['chords', 'drums', 'bass', 'melody'] },
                      { name: 'Outro', bars: 8, tracks: ['chords'] },
                    ];
                    const totalBarsCount = sections.reduce((sum, s) => sum + s.bars, 0);
                    return (
                      <View style={{ marginTop: 10 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                          <Text style={{ color: '#D2F865', fontSize: 10, fontWeight: '800' }}>
                            {isThisPlaying ? sectionName.toUpperCase() : 'FULL ARRANGEMENT'}
                          </Text>
                          <Text style={{ color: '#94A3B8', fontSize: 10, fontWeight: '700' }}>
                            {isThisPlaying ? fmt(elapsedSec) : '0:00'} / {fmt(dur)}
                          </Text>
                        </View>
                        {/* Interactive Draggable / Tappable Progress Bar */}
                        <View
                          onStartShouldSetResponder={() => true}
                          onMoveShouldSetResponder={() => true}
                          onResponderGrant={(e) => {
                            const x = e.nativeEvent.locationX;
                            const ratio = Math.max(0, Math.min(1, x / 220));
                            if (!isThisPlaying) onPlaySnapshot(item.id, item.beatSnapshot!);
                            onSeekBar(Math.floor(ratio * totalBarsCount));
                          }}
                          onResponderMove={(e) => {
                            const x = e.nativeEvent.locationX;
                            const ratio = Math.max(0, Math.min(1, x / 220));
                            onSeekBar(Math.floor(ratio * totalBarsCount));
                          }}
                          style={{
                            height: 22,
                            justifyContent: 'center',
                          }}
                        >
                          <View style={{ height: 6, borderRadius: 3, backgroundColor: '#1E2336', overflow: 'hidden' }}>
                            <View style={{ height: '100%', width: `${pct}%`, backgroundColor: '#D2F865' }} />
                          </View>
                          <View
                            pointerEvents="none"
                            style={{
                              position: 'absolute',
                              left: `${Math.max(0, Math.min(96, pct))}%`,
                              width: 14,
                              height: 14,
                              borderRadius: 7,
                              backgroundColor: '#D2F865',
                              borderWidth: 2,
                              borderColor: '#090A0F',
                              marginLeft: -7,
                            }}
                          />
                        </View>
                      </View>
                    );
                  })()}

                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#1A1F30' }}>
                    <TouchableOpacity
                      onPress={() => onOpenInStudio(item.beatSnapshot!)}
                      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                    >
                      <Ionicons name="grid-outline" size={13} color="#D2F865" />
                      <Text style={styles.studioLinkText}>Studio</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => downloadBeatAsWav(item.beatSnapshot!, item.snapshotLabel || item.beatSnapshot!.title)}
                      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                    >
                      <Ionicons name="download-outline" size={13} color="#00C2FF" />
                      <Text style={[styles.studioLinkText, { color: '#00C2FF' }]}>Download WAV</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {item.actionBadges && item.actionBadges.length > 0 && (
                <View style={styles.badges}>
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
                  <View style={styles.actions}>
                    <SpringButton
                      onPress={() => onStepAction(item.approvalStage!, 'variation')}
                      style={styles.altBtn}
                    >
                      <Text style={styles.altText}>Try Another</Text>
                    </SpringButton>
                    <SpringButton
                      onPress={() => onStepAction(item.approvalStage!, 'approve')}
                      style={styles.okBtn}
                    >
                      <Text style={styles.okText}>Approve & Next →</Text>
                    </SpringButton>
                  </View>
                )}
            </AnimatedEntrance>
          );
        }}
      />

      {/* Quick Prompts */}
      <View style={styles.chipsWrap}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={SUGGESTIONS}
          keyExtractor={(s) => s}
          contentContainerStyle={{ paddingHorizontal: 14, gap: 8 }}
          renderItem={({ item }) => (
            <SpringButton onPress={() => send(item)} style={styles.chip}>
              <Text style={styles.chipText}>{item}</Text>
            </SpringButton>
          )}
        />
      </View>

      {/* Input Row with Voice Mic Button */}
      <View style={styles.inputRow}>
        <SpringButton
          onPress={handleVoiceSpeak}
          scaleTo={0.88}
          style={[styles.micBtn, listening && styles.micBtnOn]}
        >
          <Ionicons name="mic" size={18} color={listening ? '#090A0F' : '#FF4D6D'} />
        </SpringButton>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={listening ? 'Listening...' : 'Speak or type your beat idea...'}
          placeholderTextColor="#64748B"
          style={styles.input}
          onSubmitEditing={() => send()}
          returnKeyType="send"
        />
        <SpringButton onPress={() => send()} scaleTo={0.88} style={styles.sendBtn}>
          <Ionicons name="arrow-up" size={20} color="#090A0F" />
        </SpringButton>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090A0F' },
  modeBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#161C2C',
  },
  modeLabel: { color: '#64748B', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  stashTag: { color: '#D2F865', fontSize: 10, fontWeight: '700', marginTop: 2 },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#12141D',
    borderRadius: 999,
    padding: 3,
    borderWidth: 1,
    borderColor: '#222638',
  },
  segBtn: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999 },
  segBtnActive: { backgroundColor: '#D2F865' },
  segText: { color: '#94A3B8', fontSize: 11, fontWeight: '800' },
  segTextActive: { color: '#090A0F' },
  list: { padding: 14, gap: 12 },
  bubble: { maxWidth: '90%', padding: 14, borderRadius: 18 },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#8B5CF6',
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#12141D',
    borderWidth: 1,
    borderColor: '#222638',
    borderBottomLeftRadius: 4,
  },
  aiHeader: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 5 },
  aiTag: { color: '#D2F865', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  text: { color: '#F8FAFC', fontSize: 14, lineHeight: 20 },
  playerCard: {
    marginTop: 12,
    backgroundColor: '#090A0F',
    borderRadius: 14,
    padding: 11,
    borderWidth: 1,
    borderColor: '#262C42',
  },
  playerTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#D2F865',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnOn: { backgroundColor: '#FF4D6D' },
  snapTitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  snapMeta: { color: '#94A3B8', fontSize: 10, fontWeight: '700', marginTop: 2 },
  volGroup: { flexDirection: 'row', gap: 4 },
  volBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#161A28',
    alignItems: 'center',
    justifyContent: 'center',
  },
  barRow: { flexDirection: 'row', gap: 5, marginTop: 10 },
  barSeg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#1E2336' },
  barSegActive: { backgroundColor: '#D2F865' },
  studioLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#1A1F30',
  },
  studioLinkText: { color: '#D2F865', fontSize: 11, fontWeight: '800' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#1C2338',
  },
  badgeText: { color: '#C4B5FD', fontSize: 11, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  altBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#1A2135',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2B3552',
  },
  altText: { color: '#E2E8F0', fontSize: 12, fontWeight: '700' },
  okBtn: {
    flex: 1.3,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#D2F865',
    alignItems: 'center',
  },
  okText: { color: '#090A0F', fontSize: 12, fontWeight: '900' },
  chipsWrap: { paddingVertical: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#12141D',
    borderWidth: 1,
    borderColor: '#222638',
  },
  chipText: { color: '#CBD5E1', fontSize: 12, fontWeight: '600' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 88,
    borderTopWidth: 1,
    borderTopColor: '#161C2C',
    backgroundColor: '#090A0F',
  },
  micBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#23141E',
    borderWidth: 1,
    borderColor: '#FF4D6D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  micBtnOn: { backgroundColor: '#D2F865', borderColor: '#D2F865' },
  input: {
    flex: 1,
    backgroundColor: '#12141D',
    color: '#fff',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#222638',
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#D2F865',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thinkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#12141D',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#222638',
    alignSelf: 'flex-start',
  },
  thinkingText: { color: '#CBD5E1', fontSize: 12, fontWeight: '700' },
  progressCard: {
    backgroundColor: '#12141D',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#D2F86555',
    gap: 8,
  },
  progressTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  progressTitle: { color: '#D2F865', fontSize: 12, fontWeight: '900' },
  progressLabel: { color: '#F8FAFC', fontSize: 13, fontWeight: '600' },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#1E2336',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#D2F865', borderRadius: 3 },
});
