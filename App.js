import { useEffect } from 'react';
import { StatusBar, Platform, LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './src/navigation';
import { AuthProvider } from './src/context/AuthContext';
import { CurrencyProvider } from './src/context/CurrencyContext';

// expo-notifications remote push is unsupported in Expo Go since SDK 53.
// These are known/expected warnings — suppress them from cluttering the console.
LogBox.ignoreLogs([
  'expo-notifications: Android Push notifications',
  '`expo-notifications` functionality is not fully supported in Expo Go',
]);

export default function App() {
  useEffect(() => {
    if (Platform.OS === 'android') {
      StatusBar.setTranslucent(true);
      StatusBar.setBackgroundColor('transparent');
    }
  }, []);

  return (
    <AuthProvider>
      <CurrencyProvider>
        <SafeAreaProvider>
          <AppNavigator />
        </SafeAreaProvider>
      </CurrencyProvider>
    </AuthProvider>
  );
}
