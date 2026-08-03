import 'react-native-gesture-handler';

import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Colors } from './src/core/theme';
import { AuthProvider } from './src/presentation/context/AuthContext';
import { useAuth } from './src/presentation/context/AuthContext';
import { AppThemeProvider, useAppTheme } from './src/presentation/context/ThemeContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AuthNavigator } from './src/navigation/AuthNavigator';
import { navigationRef } from './src/navigation/navigationRef';
import { PushNotificationsBootstrap } from './src/presentation/components/PushNotificationsBootstrap';

function Root() {
  const { isDarkMode, paperTheme } = useAppTheme();
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <PaperProvider theme={paperTheme}>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />
      <NavigationContainer ref={navigationRef}>
        <PushNotificationsBootstrap />
        {isLoading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.black }}>
            <ActivityIndicator color={Colors.primary} size="large" />
          </View>
        ) : isAuthenticated ? (
          <AppNavigator />
        ) : (
          <AuthNavigator />
        )}
      </NavigationContainer>
    </PaperProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <AuthProvider>
          <Root />
        </AuthProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
