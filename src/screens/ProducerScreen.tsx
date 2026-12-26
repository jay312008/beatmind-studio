import React, { useRef, useState } from 'react';
import {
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
import { ChatMessage, ProducerMode, StepStage } from '../types/studio';

interface Props {
  messages: ChatMessage[];
  mode: ProducerMode;
  currentStage: StepStage | null;
  onChangeMode: (mode: ProducerMode) => void;
  onSendMessage: (text: string) => void;
  onStepAction: (stage: StepStage, action: 'approve' | 'variation') => void;
}

const SUGGESTIONS = [
  'Make an Afrobeats beat',
  'Switch to Amapiano log drum',
  'Make it R&B & slower',
  'Change piano chords',
  'Drop drums & boost bass',
];

export const ProducerScreen: React.FC<Props> = ({
  messages,
  mode,
  currentStage,
  onChangeMode,
  onSendMessage,
  onStepAction,
}) => {
  const [input, setInput] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const send = (override?: string) => {
    const val = (override ?? input).trim();
    if (!val) return;
    if (!override) setInput('');
    onSendMessage(val);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 120);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {/* Mode Switch Header */}
      <View style={styles.modeBar}>
        <Text style={styles.modeLabel}>PRODUCER WORKFLOW</Text>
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
        renderItem={({ item }) => {
          const isUser = item.role === 'user';
          return (
            <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
              {!isUser && (
                <View style={styles.aiHeader}>
                  <Ionicons name="sparkles" size={12} color="#A78BFA" />
                  <Text style={styles.aiTag}>AI PRODUCER</Text>
                </View>
              )}
              <Text style={styles.text}>{item.text}</Text>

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
                    <TouchableOpacity
                      onPress={() => onStepAction(item.approvalStage!, 'variation')}
                      style={styles.altBtn}
                    >
                      <Text style={styles.altText}>Try Another</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => onStepAction(item.approvalStage!, 'approve')}
                      style={styles.okBtn}
                    >
                      <Text style={styles.okText}>Approve & Next →</Text>
                    </TouchableOpacity>
                  </View>
                )}
            </View>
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
            <TouchableOpacity onPress={() => send(item)} style={styles.chip}>
              <Text style={styles.chipText}>{item}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Input */}
      <View style={styles.inputRow}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Describe the beat, chords, drums, or mood..."
          placeholderTextColor="#64748B"
          style={styles.input}
          onSubmitEditing={() => send()}
          returnKeyType="send"
        />
        <TouchableOpacity onPress={() => send()} style={styles.sendBtn}>
          <Ionicons name="arrow-up" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07090F' },
  modeBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#161C2C',
  },
  modeLabel: { color: '#64748B', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#111521',
    borderRadius: 999,
    padding: 3,
    borderWidth: 1,
    borderColor: '#1F263B',
  },
  segBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  segBtnActive: { backgroundColor: '#8B5CF6' },
  segText: { color: '#94A3B8', fontSize: 11, fontWeight: '700' },
  segTextActive: { color: '#fff' },
  list: { padding: 14, gap: 12 },
  bubble: { maxWidth: '88%', padding: 14, borderRadius: 18 },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#8B5CF6',
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#111521',
    borderWidth: 1,
    borderColor: '#1F263B',
    borderBottomLeftRadius: 4,
  },
  aiHeader: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 5 },
  aiTag: { color: '#A78BFA', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  text: { color: '#F8FAFC', fontSize: 14, lineHeight: 20 },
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
    backgroundColor: '#10B981',
    alignItems: 'center',
  },
  okText: { color: '#052E16', fontSize: 12, fontWeight: '800' },
  chipsWrap: { paddingVertical: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#111521',
    borderWidth: 1,
    borderColor: '#1F263B',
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
  input: {
    flex: 1,
    backgroundColor: '#111521',
    color: '#fff',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#1F263B',
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#8B5CF6',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
