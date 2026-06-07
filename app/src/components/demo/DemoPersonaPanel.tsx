import { demoAuthAccounts, resolveDemoUserById, type DemoAuthAccount } from '@car/shared';
import { designTokens } from '@car/ui';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { useStaticDemoSession } from '../../lib/staticDemoAuth';
import { switchStaticDemoAccount } from '../../lib/staticDemoSession';
import {
  demoPersonaGroupLabels,
  demoPersonaShowcase,
  type DemoPersonaGroup,
} from './demoShowcaseContent';

const groupOrder: DemoPersonaGroup[] = ['drivers', 'passengers', 'admin'];

const panelColors = designTokens.dark;

type DemoPersonaPanelProps = {
  height: number;
  width: number;
};

export function DemoPersonaPanel({ height, width }: DemoPersonaPanelProps): JSX.Element {
  const { user } = useStaticDemoSession();
  const [switchingKey, setSwitchingKey] = useState<DemoAuthAccount['key'] | null>(null);

  async function handleSelect(accountKey: DemoAuthAccount['key']): Promise<void> {
    if (switchingKey) {
      return;
    }

    setSwitchingKey(accountKey);

    try {
      await switchStaticDemoAccount(accountKey);
    } catch (error) {
      Alert.alert(
        'Could not switch persona',
        error instanceof Error ? error.message : 'Try again from the persona panel.',
      );
    } finally {
      setSwitchingKey(null);
    }
  }

  return (
    <View style={{ width, height }}>
      <Text
        style={{
          color: panelColors.primary,
          fontSize: 13,
          fontWeight: '800',
          letterSpacing: 0.4,
          textTransform: 'uppercase',
          marginBottom: 12,
        }}
      >
        Demo personas
      </Text>

      <ScrollView
        showsVerticalScrollIndicator={false}
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 12, paddingBottom: 6 }}
      >
        {groupOrder.map((group) => {
          const personas = demoPersonaShowcase.filter((persona) => persona.group === group);

          return (
            <View key={group} style={{ gap: 8 }}>
              <Text
                style={{
                  color: panelColors.tertiary,
                  fontSize: 12,
                  fontWeight: '700',
                  letterSpacing: 0.3,
                  textTransform: 'uppercase',
                }}
              >
                {demoPersonaGroupLabels[group]}
              </Text>

              {personas.map((persona) => {
                const account = demoAuthAccounts.find((item) => item.key === persona.accountKey);
                const demoUser = account ? resolveDemoUserById(account.demoUserId) : null;
                const isActive = account?.email === user?.email;
                const isLoading = switchingKey === persona.accountKey;

                return (
                  <Pressable
                    key={persona.accountKey}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isActive }}
                    disabled={Boolean(switchingKey)}
                    onPress={() => void handleSelect(persona.accountKey)}
                    style={({ pressed }) => ({
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: isActive ? panelColors.accentBorder : panelColors.border,
                      backgroundColor: isActive ? panelColors.elevated : panelColors.surface,
                      paddingHorizontal: 12,
                      paddingVertical: 9,
                      gap: 6,
                      opacity: pressed ? 0.88 : 1,
                    })}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: isActive ? panelColors.accent : panelColors.muted,
                        }}
                      >
                        <Text
                          style={{
                            color: isActive ? panelColors.accentText : panelColors.primary,
                            fontSize: 12,
                            fontWeight: '800',
                          }}
                        >
                          {demoUser?.initials ?? '—'}
                        </Text>
                      </View>

                      <View style={{ flex: 1, gap: 2 }}>
                        <Text
                          style={{
                            color: panelColors.primary,
                            fontSize: 14,
                            fontWeight: '700',
                          }}
                        >
                          {demoUser?.name ?? persona.title}
                        </Text>
                        <Text
                          style={{
                            color: panelColors.secondary,
                            fontSize: 12,
                            fontWeight: '600',
                          }}
                        >
                          {persona.title}
                        </Text>
                      </View>

                      {isLoading ? (
                        <ActivityIndicator color={panelColors.accent} size="small" />
                      ) : null}
                      {isActive && !isLoading ? (
                        <View
                          style={{
                            borderRadius: 999,
                            backgroundColor: panelColors.accent,
                            paddingHorizontal: 7,
                            paddingVertical: 3,
                          }}
                        >
                          <Text
                            style={{
                              color: panelColors.accentText,
                              fontSize: 11,
                              fontWeight: '800',
                            }}
                          >
                            Active
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
