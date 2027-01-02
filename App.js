import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';
import { APP_URL, BACKGROUND } from './data';

const host = (url) => url.split('/')[2];

export default function App() {
  const web = useRef(null);
  const canGoBack = useRef(false);
  const [failed, setFailed] = useState(false);

  // Android back button goes back inside the app before closing it
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canGoBack.current || !web.current) return false;
      web.current.goBack();
      return true;
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="light" />
        {failed ? (
          <View style={styles.center}>
            <Text style={styles.text}>Could not open BeaverBooks. Check your internet connection.</Text>
            <Pressable style={styles.button} onPress={() => setFailed(false)}>
              <Text style={styles.text}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <WebView
            ref={web}
            source={{ uri: APP_URL }}
            style={styles.screen}
            domStorageEnabled
            startInLoadingState
            renderLoading={() => <ActivityIndicator style={styles.loading} size="large" color="#7b68f0" />}
            onNavigationStateChange={(s) => { canGoBack.current = s.canGoBack; }}
            onError={() => setFailed(true)}
            onShouldStartLoadWithRequest={(r) => {
              // Links to other websites open in the phone's browser
              if (!r.url.startsWith('http') || host(r.url) === host(APP_URL)) return true;
              if (r.isTopFrame === false) return true;
              Linking.openURL(r.url);
              return false;
            }}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BACKGROUND },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  loading: { ...StyleSheet.absoluteFill, backgroundColor: BACKGROUND },
  text: { color: '#fff', textAlign: 'center', fontSize: 16 },
  button: { backgroundColor: '#5b4be8', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
});
