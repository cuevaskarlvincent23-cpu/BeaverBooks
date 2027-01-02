import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const firebaseConfig = {
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.firebasestorage.app',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      Alert.alert('Missing info', 'Enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, cleanEmail, password);
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      }
    } catch (err) {
      Alert.alert('Auth error', err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.authContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Text style={styles.brandTitle}>BeaverBooks</Text>
      <Text style={styles.brandSubtitle}>
        {isSignUp ? 'Create Firebase account' : 'Log in to sync online'}
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#71717a"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#71717a"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#0b0b0d" />
        ) : (
          <Text style={styles.primaryButtonText}>
            {isSignUp ? 'Sign Up' : 'Log In'}
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setIsSignUp((v) => !v)}>
        <Text style={styles.linkText}>
          {isSignUp ? 'Already have an account? Log in' : 'Need an account? Sign up'}
        </Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

function DashboardScreen({ user }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [progress, setProgress] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    const q = query(
      collection(db, 'entries'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs
          .map((d) => ({
            id: d.id,
            title: d.data().title || '',
            progress: d.data().progress || '',
            updatedAtMs: d.data().updatedAt?.toMillis?.() ?? 0,
          }))
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs);

        setItems(docs);
        setLoading(false);
      },
      (err) => {
        Alert.alert('Sync error', err.message || 'Could not sync online entries.');
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [user.uid]);

  const resetForm = () => {
    setTitle('');
    setProgress('');
    setEditingId(null);
  };

  const handleSave = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      Alert.alert('Missing title', 'Enter a title before saving.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, 'entries', editingId), {
          title: cleanTitle,
          progress: progress.trim(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, 'entries'), {
          userId: user.uid,
          title: cleanTitle,
          progress: progress.trim(),
          updatedAt: serverTimestamp(),
        });
      }

      resetForm();
    } catch (err) {
      Alert.alert('Save error', err.message || 'Could not save entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setItems([]);
      resetForm();
    } catch (err) {
      Alert.alert('Logout error', err.message || 'Could not log out.');
    }
  };

  return (
    <View style={styles.dashboard}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>BeaverBooks</Text>
          <Text style={styles.headerSub}>{user.email}</Text>
        </View>
        <TouchableOpacity style={styles.secondaryButton} onPress={handleLogout}>
          <Text style={styles.secondaryButtonText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>
          {editingId ? 'Edit Online Entry' : 'New Online Entry'}
        </Text>
        <TextInput
          style={styles.input}
          placeholder="Title / Chapter"
          placeholderTextColor="#71717a"
          value={title}
          onChangeText={setTitle}
        />
        <TextInput
          style={styles.input}
          placeholder="Progress / Notes"
          placeholderTextColor="#71717a"
          value={progress}
          onChangeText={setProgress}
        />
        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.primaryButton, styles.flex1]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.primaryButtonText}>
              {saving ? 'Saving...' : editingId ? 'Update' : 'Save'}
            </Text>
          </TouchableOpacity>
          {editingId && (
            <TouchableOpacity style={styles.secondaryButton} onPress={resetForm}>
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.loader} color="#ffffff" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No online entries yet.</Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.itemCard}
              onPress={() => {
                setEditingId(item.id);
                setTitle(item.title);
                setProgress(item.progress);
              }}
            >
              <Text style={styles.itemTitle}>{item.title}</Text>
              {!!item.progress && (
                <Text style={styles.itemProgress}>{item.progress}</Text>
              )}
              <Text style={styles.itemHint}>Tap to edit</Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

function BeaverBooksFirebaseApp() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setBooting(false);
    });
    return unsub;
  }, []);

  if (booting) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#ffffff" />
      </View>
    );
  }

  return user ? <DashboardScreen user={user} /> : <AuthScreen />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar barStyle="light-content" backgroundColor="#0b0b0d" />
        <BeaverBooksFirebaseApp />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b0b0d' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  authContainer: { flex: 1, justifyContent: 'center', padding: 24 },
  brandTitle: { color: '#ffffff', fontSize: 28, fontWeight: '700', marginBottom: 4 },
  brandSubtitle: { color: '#a1a1aa', fontSize: 15, marginBottom: 24 },
  dashboard: { flex: 1, padding: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: { color: '#ffffff', fontSize: 22, fontWeight: '700' },
  headerSub: { color: '#a1a1aa', fontSize: 12 },
  card: {
    backgroundColor: '#18181b',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  cardLabel: { color: '#e4e4e7', fontWeight: '600', marginBottom: 10 },
  input: {
    backgroundColor: '#09090b',
    color: '#ffffff',
    borderColor: '#27272a',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  flex1: { flex: 1 },
  primaryButton: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: { color: '#0b0b0d', fontWeight: '700', fontSize: 15 },
  secondaryButton: {
    backgroundColor: '#27272a',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  secondaryButtonText: { color: '#ffffff', fontWeight: '600', fontSize: 13 },
  loader: { marginTop: 24 },
  listContent: { paddingBottom: 24, gap: 10 },
  emptyText: { color: '#71717a', textAlign: 'center', marginTop: 24 },
  itemCard: {
    backgroundColor: '#18181b',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  itemTitle: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  itemProgress: { color: '#d4d4d8', marginTop: 4 },
  itemHint: { color: '#71717a', fontSize: 12, marginTop: 6 },
});
