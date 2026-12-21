import '@/i18n';
import React from 'react';
import {StatusBar, StyleSheet, View} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {ThemeProvider, useTheme} from '@/core/theme/ThemeContext';
import {Splash} from '@/modules/auth/Splash';
import {RootNavigator} from '@/navigation/RootNavigator';
import {ToastHost} from '@/shared/components/toast/ToastHost';

const Root: React.FC = () => {
  const {colors, isDarkMode} = useTheme();
  return (
    <View style={[styles.fill, {backgroundColor: colors.background}]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
      <RootNavigator />
      <ToastHost />
      <Splash />
    </View>
  );
};

const App: React.FC = () => (
  <GestureHandlerRootView style={styles.fill}>
    <SafeAreaProvider>
      <ThemeProvider>
        <Root />
      </ThemeProvider>
    </SafeAreaProvider>
  </GestureHandlerRootView>
);

const styles = StyleSheet.create({fill: {flex: 1}});

export default App;
