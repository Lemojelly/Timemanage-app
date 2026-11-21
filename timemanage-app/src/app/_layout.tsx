import { DarkTheme, Tabs, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Text } from 'react-native';

import { Button, color, FeedbackOverlay, Icon, Page, ui } from '../components/game-ui';
import { GameProvider, useGame } from '../game/use-game';

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: color.bg, card: color.card, border: color.line } };

function Navigation() {
  const { game, companion, storageError, retryStorage } = useGame();
  if (!game) {
    return (
      <Page>
        {storageError ? <>
          <Text style={ui.title}>Не удалось открыть сохранение</Text>
          <Button label="Повторить" onPress={retryStorage} />
        </> : <ActivityIndicator color={color.purple} accessibilityLabel="Загрузка сохранения" />}
      </Page>
    );
  }
  return (
    <>
      <Tabs screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: color.card, borderTopColor: color.line },
        tabBarActiveTintColor: companion.highlight,
        tabBarInactiveTintColor: color.muted,
      }}>
        <Tabs.Screen name="index" options={{ title: 'Планы', tabBarIcon: ({ color, size }) => <Icon name="calendar-outline" tint={color} size={size} /> }} />
        <Tabs.Screen name="rituals" options={{ title: 'Ритуалы', tabBarIcon: ({ color, size }) => <Icon name="flame-outline" tint={color} size={size} /> }} />
        <Tabs.Screen name="focus" options={{ title: 'Режим заговора', tabBarLabel: 'Заговор', tabBarIcon: ({ color, size }) => <Icon name="timer-outline" tint={color} size={size} /> }} />
        <Tabs.Screen name="lair" options={{ title: 'Логово', tabBarIcon: ({ color, size }) => <Icon name="skull-outline" tint={color} size={size} /> }} />
      </Tabs>
      <FeedbackOverlay />
    </>
  );
}

export default function Layout() {
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <GameProvider><Navigation /></GameProvider>
    </ThemeProvider>
  );
}
