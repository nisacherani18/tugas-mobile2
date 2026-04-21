/**
 * mahasiswa-cloud.tsx — CRUD Mahasiswa via Supabase.
 * Button aksi dipindah ke bawah card & Button tambah sejajar muat ulang.
 */

import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';

type MahasiswaRow = {
  id: string;
  nim: string;
  nama: string;
  prodi: string;
  kelas: string | null;
  created_at: string;
  updated_at: string;
};

export default function MahasiswaCloudScreen() {
  const [rows, setRows] = useState<MahasiswaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- CRUD States ---
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ nim: '', nama: '', prodi: '', kelas: '' });

  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isNarrow = width < 420;
  const padH = Math.max(16, Math.min(24, width * 0.045));

  const loadData = useCallback(async () => {
    if (!supabase) {
      setRows([]);
      setError(null);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setError(null);
    const { data, error: qErr } = await supabase
      .from('mahasiswa')
      .select('id,nim,nama,prodi,kelas,created_at,updated_at')
      .order('nim', { ascending: true });

    if (qErr) {
      setError(qErr.message);
      setRows([]);
    } else {
      setRows((data as MahasiswaRow[]) ?? []);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadData();
    }, [loadData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const openModal = (item?: MahasiswaRow) => {
    if (item) {
      setEditingId(item.id);
      setForm({ nim: item.nim, nama: item.nama, prodi: item.prodi, kelas: item.kelas ?? '' });
    } else {
      setEditingId(null);
      setForm({ nim: '', nama: '', prodi: '', kelas: '' });
    }
    setModalVisible(true);
  };

  const saveMahasiswa = async () => {
    if (!supabase) return;
    if (!form.nim || !form.nama) {
      Alert.alert('Error', 'NIM dan Nama tidak boleh kosong.');
      return;
    }

    setLoading(true);
    const { error: saveErr } = editingId
      ? await supabase.from('mahasiswa').update(form).eq('id', editingId)
      : await supabase.from('mahasiswa').insert([form]);

    if (saveErr) {
      Alert.alert('Error', saveErr.message);
      setLoading(false);
    } else {
      setModalVisible(false);
      loadData();
    }
  };

  const deleteMahasiswa = (item: MahasiswaRow) => {
    Alert.alert(
      'Konfirmasi Hapus',
      `Apakah anda yakin ingin menghapus mahasiswa ${item.nama}?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            const { error: delErr } = await supabase!.from('mahasiswa').delete().eq('id', item.id);
            if (delErr) {
              Alert.alert('Error', delErr.message);
              setLoading(false);
            } else {
              loadData();
            }
          },
        },
      ]
    );
  };

  const configured = isSupabaseConfigured();

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingHorizontal: padH, paddingBottom: 32 + insets.bottom },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} enabled={configured} />
        }
        showsVerticalScrollIndicator={false}>

        <Text style={styles.title}>Data Mahasiswa (Cloud)</Text>
        <Text style={styles.subtitle}>
          Data dari tabel <Text style={styles.mono}>public.mahasiswa</Text>
        </Text>

        {loading && !refreshing && (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#1A237E" />
            <Text style={styles.muted}>Memuat data…</Text>
          </View>
        )}

        {!loading && configured && !error && (
          <Text style={styles.count}>Total {rows.length} mahasiswa</Text>
        )}

        {/* --- Tampilan Card (Mobile) --- */}
        {!loading && configured && !error && rows.length > 0 && isNarrow ? (
          <View style={styles.cardList}>
            {rows.map((m, index) => (
              <View key={m.id} style={styles.card}>
                <View style={styles.cardRow}>
                  <Text style={styles.cardLabel}>No</Text>
                  <Text style={styles.cardValue}>#{index + 1}</Text>
                </View>
                <View style={styles.cardRow}>
                  <Text style={styles.cardLabel}>NIM</Text>
                  <Text style={styles.cardValue}>{m.nim}</Text>
                </View>
                <View style={styles.cardRow}>
                  <Text style={styles.cardLabel}>Nama</Text>
                  <Text style={[styles.cardValue, styles.cardValueBold]}>{m.nama}</Text>
                </View>
                <View style={styles.cardRow}>
                  <Text style={styles.cardLabel}>Prodi</Text>
                  <Text style={styles.cardValue}>{m.prodi}</Text>
                </View>
                <View style={styles.cardRow}>
                  <Text style={styles.cardLabel}>Kelas</Text>
                  <Text style={styles.cardValue}>{m.kelas ?? '—'}</Text>
                </View>

                {/* Tombol aksi di bawah card */}
                <View style={styles.cardActionContainer}>
                  <Pressable style={[styles.btnAction, styles.btnEdit]} onPress={() => openModal(m)}>
                    <Text style={styles.btnEditText}>Edit</Text>
                  </Pressable>
                  <Pressable style={[styles.btnAction, styles.btnDelete]} onPress={() => deleteMahasiswa(m)}>
                    <Text style={styles.btnDeleteText}>Hapus</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {/* --- Footer Buttons (Sejajar) --- */}
        {configured && !loading ? (
          <View style={styles.footerActions}>
            <Pressable
              style={({ pressed }) => [styles.btnFooter, styles.btnRefresh, pressed && styles.btnPressed]}
              onPress={onRefresh}>
              <Text style={styles.btnFooterText}>Muat ulang</Text>
            </Pressable>
            
            <Pressable
              style={({ pressed }) => [styles.btnFooter, styles.btnAdd, pressed && styles.btnPressed]}
              onPress={() => openModal()}>
              <Text style={styles.btnFooterText}>Tambah Data</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      {/* --- Modal Input --- */}
      <Modal visible={modalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingId ? 'Edit Data' : 'Tambah Mahasiswa'}</Text>
            <TextInput style={styles.input} placeholder="NIM" value={form.nim} onChangeText={(t) => setForm({ ...form, nim: t })} keyboardType="numeric" />
            <TextInput style={styles.input} placeholder="Nama" value={form.nama} onChangeText={(t) => setForm({ ...form, nama: t })} />
            <TextInput style={styles.input} placeholder="Prodi" value={form.prodi} onChangeText={(t) => setForm({ ...form, prodi: t })} />
            <TextInput style={styles.input} placeholder="Kelas" value={form.kelas} onChangeText={(t) => setForm({ ...form, kelas: t })} />

            <View style={styles.modalBtns}>
              <Pressable style={[styles.btnModal, styles.btnCancelModal]} onPress={() => setModalVisible(false)}>
                <Text style={{ color: '#666' }}>Batal</Text>
              </Pressable>
              <Pressable style={[styles.btnModal, styles.btnSaveModal]} onPress={saveMahasiswa}>
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Simpan</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  scroll: { flex: 1 },
  content: { paddingTop: 24, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 4 },
  subtitle: { fontSize: 15, color: '#5c5c5c', marginBottom: 20 },
  mono: { fontFamily: 'monospace', fontSize: 14, color: '#333', fontWeight: 'bold' },
  count: { fontSize: 14, color: '#333', marginBottom: 14, fontWeight: '500' },
  centerBox: { paddingVertical: 32, alignItems: 'center' },
  muted: { fontSize: 15, color: '#666', marginTop: 8 },
  
  // Card List
  cardList: { gap: 16 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#e8e8e8', elevation: 2 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  cardLabel: { fontSize: 13, color: '#6c6c6c' },
  cardValue: { fontSize: 14, color: '#1a1a1a', fontWeight: '400' },
  cardValueBold: { fontWeight: '700' },
  
  // Action Buttons inside Card
  cardActionContainer: { flexDirection: 'row', gap: 10, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  btnAction: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  btnEdit: { backgroundColor: '#E8EAF6' },
  btnDelete: { backgroundColor: '#FFEBEE' },
  btnEditText: { color: '#1A237E', fontWeight: 'bold', fontSize: 13 },
  btnDeleteText: { color: '#B71C1C', fontWeight: 'bold', fontSize: 13 },

  // Footer Buttons (Muat Ulang & Tambah)
  footerActions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  btnFooter: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  btnRefresh: { backgroundColor: '#455A64' },
  btnAdd: { backgroundColor: '#1A237E' },
  btnFooterText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  btnPressed: { opacity: 0.8 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', borderRadius: 15, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  input: { borderBottomWidth: 1, borderBottomColor: '#ddd', paddingVertical: 8, marginBottom: 15 },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  btnModal: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8 },
  btnCancelModal: { backgroundColor: '#eee' },
  btnSaveModal: { backgroundColor: '#1A237E' },
});