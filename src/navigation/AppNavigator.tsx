import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HookScreen from '../screens/HookScreen';
import GenrePickScreen from '../screens/GenrePickScreen';
import PaywallScreen from '../screens/PaywallScreen';
import AuthScreen from '../screens/AuthScreen';
import TabNavigator from './TabNavigator';
import { useApp } from '../store/app';
import { usePremium } from '../store/premium';

export type RootStackParamList = {
  Hook:         undefined;
  GenrePick:    undefined;
  Tabs:         undefined;
  Paywall:      undefined;
  Auth:         undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const { onboarded, sawPaywall, skippedAuth, setOnboarded, setSawPaywall, setSkippedAuth } = useApp();
  const { isPremium } = usePremium();

  const showPaywall = onboarded && !sawPaywall && !isPremium;
  const showAuth    = onboarded && sawPaywall && !skippedAuth && !isPremium;

  function handlePaywallClose() {
    setSawPaywall(true);
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        {!onboarded ? (
          <>
            <Stack.Screen name="Hook">
              {({ navigation }) => (
                <HookScreen onStart={() => navigation.navigate('GenrePick')} />
              )}
            </Stack.Screen>
            <Stack.Screen name="GenrePick">
              {() => (
                <GenrePickScreen onComplete={() => setOnboarded(true)} />
              )}
            </Stack.Screen>
          </>
        ) : showPaywall ? (
          <Stack.Screen name="Paywall">
            {() => <PaywallScreen onClose={handlePaywallClose} />}
          </Stack.Screen>
        ) : showAuth ? (
          <Stack.Screen name="Auth">
            {() => <AuthScreen onSkip={() => setSkippedAuth(true)} />}
          </Stack.Screen>
        ) : (
          <Stack.Screen name="Tabs">
            {() => (
              <TabNavigator
                onShowPaywall={() => {
                  // Navigate to paywall by resetting sawPaywall temporarily
                  setSawPaywall(false);
                }}
              />
            )}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
