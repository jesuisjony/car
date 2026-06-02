import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { useQueryClient } from '@tanstack/react-query';

import { useAppThemeColors, usePlaceholderTextColor } from '../../src/lib/themeColors';
import { useCurrentUser } from '../../src/lib/user';
import { updateAuthenticatedProfile } from '../../src/lib/auth';
import { tDynamic } from '../../src/i18n';

export default function ProfileEditScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { data: userData } = useCurrentUser();
  const user = userData?.user;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const colors = useAppThemeColors();
  const placeholderTextColor = usePlaceholderTextColor();

  useEffect(() => {
    if (user) {
      setName(user.name ?? '');
      setEmail(user.email ?? '');
      setBio(user.bio ?? '');
    }
  }, [user]);

  const handleSave = async (): Promise<void> => {
    if (isSaving) return;

    setIsSaving(true);
    try {
      await updateAuthenticatedProfile({
        fullName: name,
        bio: bio.trim() || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      router.back();
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'No pudimos guardar los cambios.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View
      testID="profile-edit-screen"
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 24 }}>
        <View style={{ gap: 8 }}>
          <AppHeader onBackPress={() => router.back()} />

          <Text
            className="text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            Editar perfil
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <View style={{ gap: 4 }}>
            <Text
              className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              Nombre
            </Text>
            <TextInput
              testID="profile-edit-name-input"
              value={name}
              onChangeText={setName}
              className="h-[52px] rounded-xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface px-4 text-base font-bold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            />
          </View>

          <View style={{ gap: 4 }}>
            <Text
              className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              Email
            </Text>
            <TextInput
              testID="profile-edit-email-input"
              value={email}
              onChangeText={setEmail}
              editable={false}
              keyboardType="email-address"
              className="h-[52px] rounded-xl border border-gray-200 dark:border-dark-border bg-gray-100 dark:bg-dark-muted px-4 text-base font-bold text-gray-500 dark:text-dark-tertiary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            />
            <Text className="text-xs font-medium text-gray-500 dark:text-dark-tertiary">
              {tDynamic('profile.changeEmailRequiresVerification')}
            </Text>
          </View>

          <View style={{ gap: 4 }}>
            <Text
              className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              Bio
            </Text>
            <TextInput
              testID="profile-edit-bio-input"
              value={bio}
              onChangeText={setBio}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholder={tDynamic('profile.bioPlaceholder')}
              placeholderTextColor={placeholderTextColor}
              className="min-h-[100px] rounded-xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface px-4 py-3 text-base font-bold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 22 }}
            />
          </View>
        </View>
      </ScrollView>

      <Pressable
        testID="profile-edit-save-button"
        onPress={() => {
          void handleSave();
        }}
        disabled={isSaving}
        className={`h-[54px] items-center justify-center rounded-2xl ${isSaving ? 'bg-gray-400' : 'bg-primary-600'}`}
      >
        {isSaving ? (
          <ActivityIndicator color={colors.inverse} />
        ) : (
          <Text
            className="text-base font-extrabold text-white"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {tDynamic('common.saveChanges')}
          </Text>
        )}
      </Pressable>
    </View>
  );
}
