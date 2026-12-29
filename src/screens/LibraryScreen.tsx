import React, { useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { Album, BeatProject, SavedSong } from '../types/studio';
import { downloadBeatAsWav } from '../engine/wavExporter';

interface Props {
  songs: SavedSong[];
  albums: Album[];
  currentProject: BeatProject;
  isPlaying: boolean;
  elapsedSec: number;
  totalSec: number;
  onSeekBar: (bar: number) => void;
  onPlaySong: (song: SavedSong) => void;
  onTogglePlay: () => void;
  onSaveCurrentSong: (
    title: string,
    albumId: string | null,
    coverColor: string,
    coverImageUri?: string | null
  ) => void;
  onCreateAlbum: (title: string, coverColor: string) => void;
  onAssignSongToAlbum: (songId: string, albumId: string | null) => void;
  onToggleFavorite: (songId: string) => void;
}

const COVER_COLORS = ['#9D4EDD', '#FF4D6D', '#00C2FF', '#10B981', '#F59E0B', '#D2F865'];

function fmtTime(sec: number) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const LibraryScreen: React.FC<Props> = ({
  songs,
  albums,
  currentProject,
  isPlaying,
  elapsedSec,
  totalSec,
  onSeekBar,
  onPlaySong,
  onTogglePlay,
  onSaveCurrentSong,
  onCreateAlbum,
  onAssignSongToAlbum,
  onToggleFavorite,
}) => {
  const [tab, setTab] = useState<'songs' | 'albums'>('songs');
  const [activeAlbumFilter, setActiveAlbumFilter] = useState<string | null>(null);
  const [assignSongId, setAssignSongId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [playerIndex, setPlayerIndex] = useState<number | null>(null);
  const [shuffle, setShuffle] = useState(false);
  const [barWidth, setBarWidth] = useState(280);

  // Save Song / Create Album modals
  const [saveModal, setSaveModal] = useState(false);
  const [albumModal, setAlbumModal] = useState(false);
  const [newTitle, setNewTitle] = useState(currentProject.title);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(albums[0]?.id ?? null);
  const [selectedColor, setSelectedColor] = useState(COVER_COLORS[0]);
  const [coverImageUri, setCoverImageUri] = useState<string | null>(null);
  const [newAlbumTitle, setNewAlbumTitle] = useState('');

  const pickCoverImage = async () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setCoverImageUri(reader.result);
          }
        };
        reader.readAsDataURL(file);
      };
      input.click();
      return;
    }
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['image/*'],
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        setCoverImageUri(res.assets[0].uri);
      }
    } catch {
      Alert.alert('Image Error', 'Could not load image.');
    }
  };

  const filteredSongs = songs.filter((s) => {
    const matchesSearch =
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.genre.toLowerCase().includes(search.toLowerCase());
    const matchesAlbum = activeAlbumFilter ? s.albumId === activeAlbumFilter : true;
    return matchesSearch && matchesAlbum;
  });

  const activeSong = playerIndex !== null ? songs[playerIndex] : null;
  const totalBars =
    (activeSong?.arrangement || currentProject.arrangement)?.reduce((sum, a) => sum + a.bars, 0) || 48;
  const effectiveTotal = totalSec > 0 ? totalSec : activeSong?.durationSec || 150;
  const pct = Math.min(100, Math.max(0, (elapsedSec / Math.max(1, effectiveTotal)) * 100));

  const openPlayer = (song: SavedSong) => {
    const idx = songs.findIndex((s) => s.id === song.id);
    setPlayerIndex(idx >= 0 ? idx : 0);
    onPlaySong(song);
  };

  const skipTrack = (dir: -1 | 1) => {
    if (songs.length === 0 || playerIndex === null) return;
    const nextIdx = shuffle
      ? Math.floor(Math.random() * songs.length)
      : (playerIndex + dir + songs.length) % songs.length;
    setPlayerIndex(nextIdx);
    onPlaySong(songs[nextIdx]);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Top Search & Action Row */}
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color="#64748B" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search your songs or genres..."
              placeholderTextColor="#64748B"
              style={styles.searchInput}
            />
          </View>
          <TouchableOpacity
            onPress={() => {
              setNewTitle(currentProject.title);
              setSaveModal(true);
            }}
            style={styles.addBtn}
          >
            <Ionicons name="add" size={22} color="#090A0F" />
          </TouchableOpacity>
        </View>

        {/* Songs / Albums Segmented Pill */}
        <View style={styles.segRow}>
          <TouchableOpacity
            onPress={() => {
              setActiveAlbumFilter(null);
              setTab('songs');
            }}
            style={[styles.segBtn, tab === 'songs' && styles.segBtnActive]}
          >
            <Ionicons
              name="musical-notes"
              size={14}
              color={tab === 'songs' ? '#090A0F' : '#94A3B8'}
            />
            <Text style={[styles.segText, tab === 'songs' && styles.segTextActive]}>
              My Songs ({songs.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('albums')}
            style={[styles.segBtn, tab === 'albums' && styles.segBtnActive]}
          >
            <Ionicons
              name="folder"
              size={14}
              color={tab === 'albums' ? '#090A0F' : '#94A3B8'}
            />
            <Text style={[styles.segText, tab === 'albums' && styles.segTextActive]}>
              Albums ({albums.length})
            </Text>
          </TouchableOpacity>
        </View>

        {activeAlbumFilter && tab === 'songs' && (
          <TouchableOpacity
            onPress={() => setActiveAlbumFilter(null)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              marginBottom: 10,
              backgroundColor: '#1E2233',
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              alignSelf: 'flex-start',
            }}
          >
            <Ionicons name="arrow-back" size={14} color="#D2F865" />
            <Text style={{ color: '#F8FAFC', fontSize: 12, fontWeight: '800' }}>
              All Songs • Viewing: {albums.find((a) => a.id === activeAlbumFilter)?.title || 'Album'}
            </Text>
          </TouchableOpacity>
        )}

        {/* MY SONGS LIST */}
        {tab === 'songs' && (
          <View style={{ gap: 10 }}>
            {filteredSongs.length === 0 && (
              <Text style={{ color: '#64748B', textAlign: 'center', marginTop: 24, fontSize: 13 }}>
                No songs here yet. Create a beat in AI or Create (+) and it will appear here!
              </Text>
            )}
            {filteredSongs.map((song) => (
              <TouchableOpacity
                key={song.id}
                onPress={() => openPlayer(song)}
                style={styles.songRow}
              >
                <View style={[styles.songArt, { backgroundColor: song.coverColor, overflow: 'hidden' }]}>
                  {song.coverImageUri ? (
                    <Image source={{ uri: song.coverImageUri }} style={{ width: '100%', height: '100%' }} />
                  ) : (
                    <Ionicons name="disc" size={24} color="#090A0F" />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.songTitle}>{song.title}</Text>
                  <Text style={styles.songMeta}>
                    {song.artist} • {song.genre.toUpperCase()} • {song.bpm} BPM
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setAssignSongId(song.id)}
                  style={styles.iconAction}
                >
                  <Ionicons name="folder-open-outline" size={18} color="#94A3B8" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onToggleFavorite(song.id)}
                  style={styles.iconAction}
                >
                  <Ionicons
                    name={song.favorite ? 'heart' : 'heart-outline'}
                    size={18}
                    color={song.favorite ? '#FF4D6D' : '#64748B'}
                  />
                </TouchableOpacity>
                <View style={styles.playCircle}>
                  <Ionicons name="play" size={14} color="#090A0F" />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* ALBUMS GRID */}
        {tab === 'albums' && (
          <View>
            <View style={styles.albumGrid}>
              {albums.map((alb) => {
                const count = songs.filter((s) => s.albumId === alb.id).length;
                return (
                  <TouchableOpacity
                    key={alb.id}
                    onPress={() => {
                      setActiveAlbumFilter(alb.id);
                      setTab('songs');
                    }}
                    style={styles.albumCard}
                  >
                    <View style={styles.vinylPeek}>
                      <View style={styles.vinylDisc}>
                        <View
                          style={[styles.vinylCenter, { backgroundColor: alb.coverColor }]}
                        />
                      </View>
                    </View>
                    <View
                      style={[
                        styles.folderFront,
                        { backgroundColor: `${alb.coverColor}CC` },
                      ]}
                    >
                      <Text style={styles.folderCount}>{count} Tracks</Text>
                      <Ionicons name="play" size={14} color="#fff" />
                    </View>
                    <Text style={styles.albumTitle} numberOfLines={1}>
                      {alb.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                onPress={() => setAlbumModal(true)}
                style={styles.newAlbumCard}
              >
                <Ionicons name="add-circle-outline" size={30} color="#D2F865" />
                <Text style={styles.newAlbumText}>New Album</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* FULL NOW-PLAYING MUSIC PLAYER MODAL */}
      <Modal visible={activeSong !== null} animationType="slide" presentationStyle="fullScreen">
        {activeSong && (
          <View style={styles.playerContainer}>
            <View style={styles.playerTop}>
              <TouchableOpacity
                onPress={() => setPlayerIndex(null)}
                style={styles.playerRoundBtn}
              >
                <Ionicons name="chevron-down" size={22} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.playerHeaderTitle}>Now Playing</Text>
              <TouchableOpacity
                onPress={() => setAssignSongId(activeSong.id)}
                style={styles.playerRoundBtn}
              >
                <Ionicons name="folder-open-outline" size={19} color="#D2F865" />
              </TouchableOpacity>
            </View>

            {/* Circular Vinyl Cover Art */}
            <View style={[styles.playerArtOuter, { borderColor: activeSong.coverColor }]}>
              <View style={[styles.playerArtInner, { backgroundColor: activeSong.coverColor, overflow: 'hidden' }]}>
                {activeSong.coverImageUri ? (
                  <Image source={{ uri: activeSong.coverImageUri }} style={{ width: '100%', height: '100%' }} />
                ) : (
                  <Ionicons name="musical-notes" size={62} color="#090A0F" />
                )}
              </View>
            </View>

            <Text style={styles.playerSongTitle}>{activeSong.title}</Text>
            <Text style={styles.playerSongSub}>
              {activeSong.artist} • {activeSong.genre.toUpperCase()} • {activeSong.bpm} BPM •{' '}
              {activeSong.key} {activeSong.scale}
            </Text>

            {/* Lyrics Preview */}
            <View style={styles.lyricsBox}>
              <Text style={styles.lyricsText} numberOfLines={3}>
                {activeSong.lyrics || 'No lyrics added yet.'}
              </Text>
            </View>

            {/* Live Seekable / Tappable Progress Scrubber */}
            <View style={styles.progressWrap}>
              <TouchableOpacity
                activeOpacity={0.9}
                onLayout={(e) => setBarWidth(Math.max(120, e.nativeEvent.layout.width))}
                onPress={(e) => {
                  const x = e.nativeEvent.locationX;
                  const ratio = Math.max(0, Math.min(1, x / barWidth));
                  onSeekBar(Math.floor(ratio * totalBars));
                }}
                style={{ paddingVertical: 10 }}
              >
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${pct}%` }]} />
                  <View
                    style={{
                      position: 'absolute',
                      left: `${pct}%`,
                      top: -5,
                      marginLeft: -7,
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      backgroundColor: '#D2F865',
                    }}
                  />
                </View>
              </TouchableOpacity>
              <View style={styles.timeRow}>
                <Text style={styles.timeText}>{fmtTime(elapsedSec)}</Text>
                <Text style={styles.timeText}>{fmtTime(effectiveTotal)}</Text>
              </View>
            </View>

            {/* Full Player Controls: Shuffle, Back, Play/Pause, Next, Download */}
            <View style={styles.controlsRow}>
              <TouchableOpacity onPress={() => setShuffle(!shuffle)}>
                <Ionicons
                  name="shuffle"
                  size={22}
                  color={shuffle ? '#D2F865' : '#64748B'}
                />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => skipTrack(-1)} style={styles.skipBtn}>
                <Ionicons name="play-skip-back" size={24} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity onPress={onTogglePlay} style={styles.bigPlayBtn}>
                <Ionicons
                  name={isPlaying ? 'pause' : 'play'}
                  size={30}
                  color="#090A0F"
                />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => skipTrack(1)} style={styles.skipBtn}>
                <Ionicons name="play-skip-forward" size={24} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={async () => {
                  const ok = await downloadBeatAsWav(
                    currentProject,
                    activeSong.title,
                    activeSong.coverImageUri
                  );
                  if (!ok) {
                    Alert.alert('Download', `"${activeSong.title}.wav" export is ready on Web/Chrome.`);
                  }
                }}
              >
                <Ionicons name="download-outline" size={22} color="#D2F865" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>

      {/* ADD SONG TO ALBUM MODAL */}
      <Modal visible={assignSongId !== null} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Song to Album</Text>
            {albums.length === 0 ? (
              <Text style={{ color: '#94A3B8', fontSize: 13, marginBottom: 14 }}>
                No albums yet. Tap "New Album" in the Albums tab first!
              </Text>
            ) : (
              <View style={{ gap: 8, marginBottom: 14 }}>
                {albums.map((alb) => (
                  <TouchableOpacity
                    key={alb.id}
                    onPress={() => {
                      if (assignSongId) onAssignSongToAlbum(assignSongId, alb.id);
                      setAssignSongId(null);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      backgroundColor: '#1E2233',
                      padding: 12,
                      borderRadius: 12,
                    }}
                  >
                    <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: alb.coverColor }} />
                    <Text style={{ color: '#F8FAFC', fontWeight: '700', flex: 1 }}>{alb.title}</Text>
                    <Ionicons name="add-circle" size={18} color="#D2F865" />
                  </TouchableOpacity>
                ))}
              </View>
            )}
            <TouchableOpacity
              onPress={() => setAssignSongId(null)}
              style={{
                backgroundColor: '#1E2233',
                paddingVertical: 11,
                borderRadius: 12,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#CBD5E1', fontWeight: '700' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* SAVE SONG MODAL (with Song Name + Upload Cover Image + Album Picker) */}
      <Modal visible={saveModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Save Song to Library</Text>
            <Text style={styles.modalLabel}>SONG NAME (EMBEDDED IN DOWNLOAD)</Text>
            <TextInput
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Enter song name..."
              placeholderTextColor="#64748B"
              style={styles.modalInput}
            />

            {/* Cover Art Preview + Upload Image Button */}
            <Text style={styles.modalLabel}>COVER ART (EMBEDDED IN DOWNLOAD)</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <View
                style={[
                  styles.songArt,
                  { backgroundColor: selectedColor, width: 62, height: 62, overflow: 'hidden' },
                ]}
              >
                {coverImageUri ? (
                  <Image source={{ uri: coverImageUri }} style={{ width: '100%', height: '100%' }} />
                ) : (
                  <Ionicons name="disc" size={28} color="#090A0F" />
                )}
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <TouchableOpacity
                  onPress={pickCoverImage}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    backgroundColor: '#D2F865',
                    paddingVertical: 10,
                    borderRadius: 12,
                  }}
                >
                  <Ionicons name="image-outline" size={16} color="#090A0F" />
                  <Text style={{ color: '#090A0F', fontWeight: '900', fontSize: 12 }}>
                    {coverImageUri ? 'Change Image' : 'Upload Cover Image'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setCoverImageUri(null);
                    setSelectedColor(COVER_COLORS[Math.floor(Math.random() * COVER_COLORS.length)]);
                  }}
                  style={{
                    alignItems: 'center',
                    paddingVertical: 6,
                    borderRadius: 10,
                    backgroundColor: '#1E2233',
                  }}
                >
                  <Text style={{ color: '#94A3B8', fontWeight: '700', fontSize: 11 }}>
                    Random Color Cover
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Album Picker */}
            {albums.length > 0 && (
              <View style={{ marginBottom: 14 }}>
                <Text style={styles.modalLabel}>ADD TO ALBUM</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  <TouchableOpacity
                    onPress={() => setSelectedAlbumId(null)}
                    style={[
                      styles.segBtn,
                      { paddingHorizontal: 12, backgroundColor: selectedAlbumId === null ? '#D2F865' : '#1E2233' },
                    ]}
                  >
                    <Text style={{ color: selectedAlbumId === null ? '#090A0F' : '#CBD5E1', fontSize: 11, fontWeight: '800' }}>
                      Single (No Album)
                    </Text>
                  </TouchableOpacity>
                  {albums.map((a) => (
                    <TouchableOpacity
                      key={a.id}
                      onPress={() => setSelectedAlbumId(a.id)}
                      style={[
                        styles.segBtn,
                        { paddingHorizontal: 12, backgroundColor: selectedAlbumId === a.id ? '#D2F865' : '#1E2233' },
                      ]}
                    >
                      <Text style={{ color: selectedAlbumId === a.id ? '#090A0F' : '#CBD5E1', fontSize: 11, fontWeight: '800' }}>
                        {a.title}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={styles.modalBtns}>
              <TouchableOpacity onPress={() => setSaveModal(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  onSaveCurrentSong(
                    newTitle.trim() || 'Untitled Song',
                    selectedAlbumId,
                    selectedColor,
                    coverImageUri
                  );
                  setSaveModal(false);
                }}
                style={styles.confirmBtn}
              >
                <Text style={styles.confirmText}>Save Song</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* NEW ALBUM MODAL */}
      <Modal visible={albumModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Create Album</Text>
            <TextInput
              value={newAlbumTitle}
              onChangeText={setNewAlbumTitle}
              placeholder="Album name (e.g. Lagos Nights EP)..."
              placeholderTextColor="#64748B"
              style={styles.modalInput}
            />
            <Text style={styles.modalLabel}>ALBUM COVER COLOR</Text>
            <View style={styles.colorRow}>
              {COVER_COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setSelectedColor(c)}
                  style={[
                    styles.colorDot,
                    { backgroundColor: c },
                    selectedColor === c && styles.colorDotActive,
                  ]}
                />
              ))}
            </View>
            <View style={styles.modalBtns}>
              <TouchableOpacity onPress={() => setAlbumModal(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  if (newAlbumTitle.trim()) {
                    onCreateAlbum(newAlbumTitle.trim(), selectedColor);
                    setNewAlbumTitle('');
                  }
                  setAlbumModal(false);
                }}
                style={styles.confirmBtn}
              >
                <Text style={styles.confirmText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090A0F' },
  content: { padding: 14, paddingBottom: 110 },
  searchRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#12141D',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: '#222638',
  },
  searchInput: { flex: 1, color: '#fff', fontSize: 13 },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#D2F865',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segRow: {
    flexDirection: 'row',
    backgroundColor: '#12141D',
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: '#222638',
    marginBottom: 16,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 999,
  },
  segBtnActive: { backgroundColor: '#D2F865' },
  segText: { color: '#94A3B8', fontSize: 12, fontWeight: '800' },
  segTextActive: { color: '#090A0F' },
  songRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#12141D',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#222638',
  },
  songArt: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  songTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  songMeta: { color: '#94A3B8', fontSize: 11, marginTop: 3 },
  iconAction: { padding: 6 },
  playCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#D2F865',
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  albumCard: {
    width: '47%',
    backgroundColor: '#12141D',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: '#222638',
  },
  vinylPeek: { alignItems: 'center', marginBottom: -18 },
  vinylDisc: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#050608',
    borderWidth: 2,
    borderColor: '#23283A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vinylCenter: { width: 22, height: 22, borderRadius: 11 },
  folderFront: {
    height: 62,
    borderRadius: 14,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  folderCount: { color: '#fff', fontSize: 11, fontWeight: '800' },
  albumTitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', marginTop: 10 },
  newAlbumCard: {
    width: '47%',
    height: 152,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  newAlbumText: { color: '#D2F865', fontSize: 12, fontWeight: '800' },
  playerContainer: {
    flex: 1,
    backgroundColor: '#090A0F',
    paddingHorizontal: 24,
    paddingTop: 52,
    paddingBottom: 40,
    alignItems: 'center',
  },
  playerTop: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },
  playerRoundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#161924',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerHeaderTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  playerArtOuter: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 4,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  playerArtInner: {
    width: '100%',
    height: '100%',
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerSongTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '900', textAlign: 'center' },
  playerSongSub: { color: '#94A3B8', fontSize: 12, fontWeight: '600', marginTop: 6 },
  lyricsBox: {
    marginTop: 22,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: '#12141D',
    width: '100%',
  },
  lyricsText: { color: '#CBD5E1', fontSize: 13, textAlign: 'center', lineHeight: 20 },
  progressWrap: { width: '100%', marginTop: 26 },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: '#1E2233',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#D2F865' },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  timeText: { color: '#64748B', fontSize: 11, fontWeight: '700' },
  controlsRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 28,
  },
  skipBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#161924',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigPlayBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#D2F865',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: '#000000AA',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#12141D',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#222638',
  },
  modalTitle: { color: '#fff', fontSize: 17, fontWeight: '800', marginBottom: 12 },
  modalInput: {
    backgroundColor: '#090A0F',
    color: '#fff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#222638',
    marginBottom: 14,
  },
  modalLabel: { color: '#64748B', fontSize: 10, fontWeight: '800', marginBottom: 8 },
  colorRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  colorDot: { width: 30, height: 30, borderRadius: 15 },
  colorDotActive: { borderWidth: 3, borderColor: '#FFFFFF' },
  modalBtns: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#1E2233',
    alignItems: 'center',
  },
  cancelText: { color: '#CBD5E1', fontWeight: '700' },
  confirmBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#D2F865',
    alignItems: 'center',
  },
  confirmText: { color: '#090A0F', fontWeight: '900' },
});
