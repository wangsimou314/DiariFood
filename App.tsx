import 'react-native-gesture-handler';
import { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import {
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import HomeScreen from './components/HomeScreen';
import CameraScreen from './components/CameraScreen';
import HistoryScreen from './components/HistoryScreen';
import TrackScreen from './components/TrackScreen';
import ProfileScreen from './components/ProfileScreen';
import OnboardingScreen from './components/OnboardingScreen';
import { useUserStore } from './store/userStore';

const Tab = createBottomTabNavigator();

const C = {
  text: '#2C3E50',
  textLight: '#8E9BAE',
  textMuted: '#B8C1CC',
  gold: '#C9A96E',
  border: '#EEEEEA',
  bg: '#FFFFFF',
  bg2: '#F5F5F3',
};

function SnapButton() {
  const navigation = useNavigation<any>();
  const [showSheet, setShowSheet] = useState(false);

  const pickImage = async (useCamera: boolean) => {
    setShowSheet(false);
    const permission = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow access to continue.');
      return;
    }

    const result = useCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });

    if (!result.canceled) {
      navigation.navigate('Camera', { imageUri: result.assets[0].uri });
    }
  };

  const handleManual = () => {
    setShowSheet(false);
    setTimeout(() => navigation.navigate('Camera', { openManual: true }), 300);
  };

  return (
    <>
      <TouchableOpacity
        onPress={() => setShowSheet(true)}
        style={styles.snapBtn}
      >
        <Text style={styles.snapBtnIcon}>◉</Text>
      </TouchableOpacity>

      <Modal visible={showSheet} transparent animationType="slide">
        <TouchableOpacity
          style={styles.sheetOverlay}
          onPress={() => setShowSheet(false)}
          activeOpacity={1}
        >
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>LOG A MEAL</Text>

            <TouchableOpacity style={styles.sheetOption} onPress={() => pickImage(true)}>
              <Text style={styles.sheetOptionIcon}>◉</Text>
              <View>
                <Text style={styles.sheetOptionTitle}>Take Photo</Text>
                <Text style={styles.sheetOptionDesc}>AI identifies and calculates nutrition</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.sheetOption} onPress={() => pickImage(false)}>
              <Text style={styles.sheetOptionIcon}>◫</Text>
              <View>
                <Text style={styles.sheetOptionTitle}>Choose from Library</Text>
                <Text style={styles.sheetOptionDesc}>Select an existing photo</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.sheetOption} onPress={handleManual}>
              <Text style={styles.sheetOptionIcon}>◈</Text>
              <View>
                <Text style={styles.sheetOptionTitle}>Add Manually</Text>
                <Text style={styles.sheetOptionDesc}>Search, barcode or favourites</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetCancel}
              onPress={() => setShowSheet(false)}
            >
              <Text style={styles.sheetCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

export default function App() {
  const { isProfileComplete, loadProfile } = useUserStore();
  const [isLoading, setIsLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    const init = async () => {
      await loadProfile();
      setIsLoading(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (!isLoading) setShowOnboarding(!isProfileComplete);
  }, [isLoading, isProfileComplete]);

  if (isLoading) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
          <ActivityIndicator color={C.gold} />
        </View>
      </GestureHandlerRootView>
    );
  }

  if (showOnboarding) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <StatusBar style="dark" />
        <OnboardingScreen onComplete={() => setShowOnboarding(false)} />
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        <StatusBar style="dark" />
        <Tab.Navigator
          screenOptions={{
            tabBarActiveTintColor: C.gold,
            tabBarInactiveTintColor: C.textMuted,
            tabBarStyle: {
              backgroundColor: C.bg,
              borderTopColor: C.border,
              borderTopWidth: 1,
              height: 88,
              paddingBottom: 28,
              paddingTop: 10,
            },
            tabBarLabelStyle: {
              fontSize: 10,
              letterSpacing: 1,
              fontWeight: '600',
            },
            headerStyle: {
              backgroundColor: '#fff',
              shadowColor: 'transparent',
              elevation: 0,
            },
            headerTitleStyle: {
              fontSize: 13,
              fontWeight: '600',
              color: C.text,
              letterSpacing: 2,
            },
          }}
        >
          <Tab.Screen
            name="Today"
            component={HomeScreen}
            options={{
              title: 'TODAY',
              tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>○</Text>,
            }}
          />
          <Tab.Screen
            name="Track"
            component={TrackScreen}
            options={{
              title: 'TRACK',
              tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>◈</Text>,
            }}
          />
          <Tab.Screen
            name="Camera"
            component={CameraScreen}
            options={{
              title: '',
              headerShown: false,
              tabBarIcon: () => null,
              tabBarLabel: () => null,
              tabBarButton: () => <SnapButton />,
            }}
          />
          <Tab.Screen
            name="History"
            component={HistoryScreen}
            options={{
              title: 'LOG',
              tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>◫</Text>,
            }}
          />
          <Tab.Screen
            name="Profile"
            component={ProfileScreen}
            options={{
              title: 'ME',
              tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>◎</Text>,
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  snapBtn: {
    top: -20,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#2C3E50',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  snapBtnIcon: { fontSize: 26, color: '#fff' },

  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 48,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    backgroundColor: '#EEEEEA',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  sheetTitle: {
    fontSize: 11,
    letterSpacing: 3,
    color: '#B8C1CC',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 20,
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEA',
  },
  sheetOptionIcon: { fontSize: 22, color: '#C9A96E', width: 28, textAlign: 'center' },
  sheetOptionTitle: { fontSize: 15, fontWeight: '500', color: '#2C3E50', marginBottom: 2 },
  sheetOptionDesc: { fontSize: 12, color: '#B8C1CC' },
  sheetCancel: { paddingVertical: 16, alignItems: 'center', marginTop: 4 },
  sheetCancelText: { fontSize: 14, color: '#8E9BAE' },
});