import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, SegmentedControl } from '@car/ui';

import {
  TopGlassScrollOverlay,
  topGlassScrollPaddingTop,
} from '../../../src/components/GlassChrome';
import { getBottomTabScrollPadding } from '../../../src/components/layout/BottomTabScrollSpacer';
import { signOut, useAuthSession } from '../../../src/lib/auth';
import {
  getVisibleVerificationItems,
  getVerificationItemLabel,
  useCurrentUser,
  type UserReviewPreview,
  type VerificationItem,
} from '../../../src/lib/user';
import { useThemeStore, type ThemeMode } from '../../../src/store/theme';
import { tDynamic } from '../../../src/i18n';

type ProfileActionRow = {
  label: string;
  value?: string;
  helper?: string;
  iconName: 'bell' | 'chevronRight' | 'idCard' | 'luggage' | 'phone' | 'settings' | 'shieldCheck';
  verified?: boolean;
  onPress: () => void;
};

function isDriverRole(role: string | undefined): boolean {
  return role === 'driver' || role === 'both';
}

function getVerificationDone(
  verifications: VerificationItem[],
  key: VerificationItem['key'],
  labels: string[],
): boolean {
  return verifications.some(
    (item) =>
      (item.key === key ||
        labels.some((label) =>
          getVerificationItemLabel(item).toLowerCase().includes(label.toLowerCase()),
        )) &&
      item.done,
  );
}

function formatLuggagePreference(
  preferences:
    | {
        defaultLuggageCapacity: {
          small: number;
          medium: number;
          large: number;
        };
      }
    | null
    | undefined,
): string {
  if (!preferences) {
    return 'Sin preferencia';
  }

  const { small, medium, large } = preferences.defaultLuggageCapacity;
  return `${small} chica · ${medium} mediana · ${large} grande`;
}

function formatTripPreferenceSummary(
  preferences:
    | {
        defaultTripPreferences: {
          smoking: boolean;
          children: boolean;
          pets: boolean;
        };
      }
    | null
    | undefined,
): string {
  if (!preferences) {
    return 'Sin preferencia';
  }

  const enabled = Object.values(preferences.defaultTripPreferences).filter(Boolean).length;
  return `${enabled} permitidas · ${3 - enabled} desactivadas`;
}

export default function ProfileTab(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user: sessionUser } = useAuthSession();
  const { data: userData, isLoading } = useCurrentUser();
  const user = userData?.user;
  const verifications = getVisibleVerificationItems(userData?.verifications);
  const profileRatingSummary = userData?.ratingSummary;
  const latestReviews = userData?.reviews ?? [];
  const themeMode = useThemeStore((state) => state.mode);
  const setThemeMode = useThemeStore((state) => state.setMode);
  // Using tDynamic to avoid deep instantiation error during i18n rollout
  const driver = isDriverRole(user?.role);
  const passengerRating = profileRatingSummary?.byRole.find((item) => item.role === 'passenger');
  const driverRating = profileRatingSummary?.byRole.find((item) => item.role === 'driver');

  const verificationState = useMemo(
    () => ({
      dni: getVerificationDone(verifications, 'identity', ['identidad', 'dni', 'identity']),
      phone: getVerificationDone(verifications, 'phone', ['teléfono', 'telefono', 'phone']),
      license: getVerificationDone(verifications, 'driver_license', ['licencia', 'license']),
      background: getVerificationDone(verifications, 'background_check', [
        'antecedentes',
        'background',
      ]),
      vehicle: getVerificationDone(verifications, 'vehicle', ['vehículo', 'vehiculo', 'vehicle']),
    }),
    [verifications],
  );
  const displayEmail = user?.email || sessionUser?.email || null;
  const displayPhone = user?.phone ?? sessionUser?.phoneNumber ?? null;
  const displayName = user?.name || sessionUser?.fullName || sessionUser?.name || null;
  const displayEmailVerified = Boolean(user?.emailVerified || sessionUser?.emailVerified);
  const displayPhoneVerified = verificationState.phone || Boolean(sessionUser?.phoneNumberVerified);

  const startDniVerification = (): void => {
    if (!user?.id) {
      return;
    }

    router.push('/verification/license-choice?entryPoint=home_banner');
  };

  const startLicenseVerification = (): void => {
    if (!user?.id) {
      return;
    }

    router.push('/verification/license-choice?purpose=driver_license&entryPoint=driver_profile');
  };

  if (isLoading && !user) {
    return (
      <View
        testID="profile-screen"
        className="flex-1 items-center justify-center bg-cream-50 dark:bg-dark-bg"
      >
        <Text className="text-base font-bold text-gray-500 dark:text-dark-tertiary">
          {tDynamic('profile.loadingProfile')}
        </Text>
      </View>
    );
  }

  return (
    <View testID="profile-screen" className="flex-1 bg-cream-50 dark:bg-dark-bg">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: topGlassScrollPaddingTop(insets.top),
          paddingBottom: getBottomTabScrollPadding(insets.bottom),
          paddingHorizontal: 20,
          gap: 16,
        }}
      >
        <View
          className="rounded-3xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-5 dark:border-dark-border dark:bg-dark-surface"
          style={{ gap: 16 }}
        >
          <View className="flex-row items-center" style={{ gap: 14 }}>
            <View className="size-20 items-center justify-center rounded-full border-2 border-primary-600 dark:border-dark-primary dark:border-dark-primary bg-accent-100 dark:border-dark-action dark:bg-dark-muted">
              <Text
                className="text-2xl font-black text-primary-600 dark:text-dark-primary"
                style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
              >
                {user?.initials ?? 'U'}
              </Text>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text
                className="text-xl font-black text-primary-600 dark:text-dark-primary"
                style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
              >
                {displayName ?? 'Tu perfil'}
              </Text>
              <Text className="text-sm text-gray-600 dark:text-dark-secondary">
                {user?.location ?? 'Ubicación no configurada'}
              </Text>
            </View>
          </View>

          <View className="flex-row items-start" style={{ gap: 10 }}>
            <Text
              className="flex-1 text-base text-gray-700 dark:text-dark-secondary"
              style={{ lineHeight: 23 }}
            >
              {user?.bio ?? 'Agregá una bio para contar cómo coordinás tus viajes.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Editar bio"
              onPress={() => router.push('/profile/edit')}
              className="size-9 items-center justify-center rounded-2xl bg-gray-50 dark:bg-dark-muted"
            >
              <Icon name="edit3" size={16} className="text-primary-600 dark:text-dark-secondary" />
            </Pressable>
          </View>
        </View>

        <View className="flex-row" style={{ gap: 10 }}>
          <RatingTile
            label="Como pasajero"
            value={passengerRating?.averageScore ?? 0}
            helper={`${passengerRating?.ratingsCount ?? 0} calificaciones`}
          />
          {driver ? (
            <RatingTile
              label="Como conductor"
              value={driverRating?.averageScore ?? 0}
              helper={`${driverRating?.ratingsCount ?? 0} calificaciones`}
            />
          ) : null}
        </View>

        <ProfileBlock title="Datos de cuenta">
          <StaticInfoRow label="Nombre" value={displayName ?? 'Sin nombre'} />
          <ActionRow
            label="Email"
            value={displayEmail ?? 'Sin email'}
            helper="Cambiar requiere código por email"
            iconName="shieldCheck"
            verified={displayEmailVerified}
            onPress={() =>
              router.push({
                pathname: '/(auth)/sign-up-email',
                params: {
                  mode: 'profile-email',
                  next: '/(root)/(tabs)/profile',
                },
              })
            }
          />
          <ActionRow
            label="Teléfono"
            value={displayPhone ?? 'Sin teléfono'}
            helper="Cambiar requiere código por SMS o WhatsApp"
            iconName="phone"
            verified={displayPhoneVerified}
            onPress={() =>
              router.push({
                pathname: '/(auth)/sign-up-phone',
                params: {
                  mode: 'profile-phone',
                  next: '/(root)/(tabs)/profile',
                },
              })
            }
          />
          <ActionRow
            label="Equipaje por defecto"
            value={formatLuggagePreference(user?.driverPreferences)}
            helper="Para viajes como conductor"
            iconName="luggage"
            onPress={() => router.push('/profile/luggage-preferences')}
          />
          <ActionRow
            label="Preferencias de viaje"
            value={formatTripPreferenceSummary(user?.driverPreferences)}
            helper="Fumar, niños y mascotas"
            iconName="settings"
            onPress={() => router.push('/profile/luggage-preferences')}
          />
        </ProfileBlock>

        <ProfileBlock title="Documentos verificados">
          <ActionRow
            label="DNI"
            helper="Seleccionar y subir con Didit"
            iconName="idCard"
            verified={verificationState.dni}
            onPress={() => {
              startDniVerification();
            }}
          />
          <ActionRow
            label="Licencia"
            helper="Seleccionar y subir con Didit"
            iconName="idCard"
            verified={verificationState.license}
            onPress={() => {
              startLicenseVerification();
            }}
          />
          <ActionRow
            label="Antecedentes"
            helper="Revisión explícita para conductores"
            iconName="shieldCheck"
            verified={verificationState.background}
            onPress={() => router.push('/offer/background-check')}
          />
          <ActionRow
            label="Vehículo"
            helper="Datos y evidencia del vehículo"
            iconName="shieldCheck"
            verified={verificationState.vehicle}
            onPress={() => router.push('/profile/vehicle-summary')}
          />
        </ProfileBlock>

        <ProfileBlock
          title="Reviews"
          actionLabel="Ver más"
          onActionPress={() =>
            Alert.alert(
              'Reviews',
              'La lista completa de reviews se conecta cuando esté el endpoint.',
            )
          }
        >
          {latestReviews.length === 0 ? (
            <EmptyStateText>Todavía no hay reviews públicas.</EmptyStateText>
          ) : null}
          {latestReviews.map((review) => (
            <ReviewRow key={review.id} review={review} />
          ))}
        </ProfileBlock>

        <ProfileBlock title="Más">
          <View testID="profile-theme-control" style={{ gap: 8 }}>
            <Text className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-dark-tertiary">
              Tema
            </Text>
            <SegmentedControl
              options={[
                { label: 'Sistema', value: 'system' },
                { label: 'Claro', value: 'light' },
                { label: 'Oscuro', value: 'dark' },
              ]}
              value={themeMode}
              onChange={(value) => setThemeMode(value as ThemeMode)}
            />
          </View>
          <ActionRow
            label="Notificaciones"
            helper="Alertas de viajes, mensajes y pagos"
            iconName="bell"
            onPress={() => Alert.alert('Notificaciones', 'Esta sección se agregará en ajustes.')}
          />
          <ActionRow
            label="Ayuda"
            helper="Soporte y preguntas frecuentes"
            iconName="chevronRight"
            onPress={() => Alert.alert('Ayuda', 'El centro de ayuda se conectará al soporte.')}
          />
          <ActionRow
            label="Términos"
            helper="Condiciones y privacidad"
            iconName="chevronRight"
            onPress={() =>
              Alert.alert('Términos', 'Los términos legales estarán disponibles aquí.')
            }
          />
        </ProfileBlock>

        <Pressable
          testID="profile-sign-out-button"
          className="min-h-[54px] items-center justify-center rounded-2xl bg-gray-900 px-4 py-3 dark:bg-dark-action"
          onPress={() => {
            void signOut();
          }}
        >
          <Text className="text-center font-extrabold text-white dark:text-dark-inverse">
            Cerrar sesión
          </Text>
        </Pressable>
      </ScrollView>

      <TopGlassScrollOverlay title="Perfil" titleTestID="profile-screen-title" />
    </View>
  );
}

function ProfileBlock({
  title,
  actionLabel,
  onActionPress,
  children,
}: {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
  children: React.ReactNode;
}): JSX.Element {
  return (
    <View
      className="rounded-3xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface"
      style={{ gap: 12 }}
    >
      <View className="flex-row items-center justify-between">
        <Text
          className="text-sm font-black uppercase tracking-widest text-gray-500 dark:text-dark-tertiary"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {title}
        </Text>
        {actionLabel && onActionPress ? (
          <Pressable onPress={onActionPress} accessibilityRole="button">
            <Text className="text-sm font-extrabold text-primary-600 dark:text-dark-primary">
              {actionLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <View style={{ gap: 10 }}>{children}</View>
    </View>
  );
}

function RatingTile({
  label,
  value,
  helper,
}: {
  label: string;
  value: number;
  helper: string;
}): JSX.Element {
  return (
    <View
      className="flex-1 rounded-3xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface"
      style={{ gap: 8 }}
    >
      <Text className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-dark-tertiary">
        {label}
      </Text>
      <View className="flex-row items-center" style={{ gap: 6 }}>
        <Icon name="star" size={18} className="text-primary-600 dark:text-dark-secondary" />
        <Text
          className="text-2xl font-black text-primary-600 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {value.toFixed(1)}
        </Text>
      </View>
      <Text className="text-xs font-semibold text-gray-500 dark:text-dark-tertiary">{helper}</Text>
    </View>
  );
}

function StaticInfoRow({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <View
      className="rounded-2xl bg-gray-50 dark:bg-dark-muted px-4 py-3 dark:bg-dark-muted"
      style={{ gap: 4 }}
    >
      <Text className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-dark-tertiary">
        {label}
      </Text>
      <Text className="text-base font-extrabold text-primary-600 dark:text-dark-primary">
        {value}
      </Text>
    </View>
  );
}

function ActionRow({
  label,
  value,
  helper,
  iconName,
  verified,
  onPress,
}: ProfileActionRow): JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[64px] flex-row items-center rounded-2xl bg-gray-50 dark:bg-dark-muted px-4 py-3 dark:bg-dark-muted"
      style={{ gap: 12 }}
    >
      <View className="size-10 items-center justify-center rounded-2xl bg-white dark:bg-dark-surface">
        <Icon name={iconName} size={19} className="text-primary-600 dark:text-dark-secondary" />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View className="flex-row items-center" style={{ gap: 6 }}>
          <Text className="text-base font-extrabold text-primary-600 dark:text-dark-primary">
            {label}
          </Text>
          {verified !== undefined ? (
            <Icon
              name={verified ? 'circleCheck' : 'circleAlert'}
              size={15}
              className={
                verified
                  ? 'text-primary-600 dark:text-dark-secondary'
                  : 'text-gray-400 dark:text-dark-tertiary'
              }
            />
          ) : null}
        </View>
        {value ? (
          <Text className="text-sm font-bold text-gray-600 dark:text-dark-secondary">{value}</Text>
        ) : null}
        {helper ? (
          <Text className="text-xs font-medium text-gray-500 dark:text-dark-tertiary">
            {helper}
          </Text>
        ) : null}
      </View>
      <Icon name="chevronRight" size={19} className="text-gray-400 dark:text-dark-tertiary" />
    </Pressable>
  );
}

function EmptyStateText({ children }: { children: string }): JSX.Element {
  return (
    <View className="rounded-2xl bg-gray-50 dark:bg-dark-muted px-4 py-3 dark:bg-dark-muted">
      <Text className="text-sm font-semibold text-gray-500 dark:text-dark-tertiary">
        {children}
      </Text>
    </View>
  );
}

function ReviewRow({ review }: { review: UserReviewPreview }): JSX.Element {
  return (
    <View
      className="rounded-2xl bg-gray-50 dark:bg-dark-muted px-4 py-3 dark:bg-dark-muted"
      style={{ gap: 6 }}
    >
      <View className="flex-row items-center justify-between" style={{ gap: 8 }}>
        <Text className="font-extrabold text-primary-600 dark:text-dark-primary">
          {review.authorName}
        </Text>
        <View className="flex-row items-center" style={{ gap: 4 }}>
          <Icon name="star" size={14} className="text-primary-600 dark:text-dark-secondary" />
          <Text className="text-xs font-black text-primary-600 dark:text-dark-primary">
            {review.score.toFixed(1)}
          </Text>
        </View>
      </View>
      <Text className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-dark-tertiary">
        {review.subjectRole === 'driver' ? 'Como conductor' : 'Como pasajero'}
      </Text>
      {review.source === 'external' ? (
        <View className="self-start rounded-full bg-gray-200 px-2 py-1 dark:bg-dark-border">
          <Text className="text-[10px] font-black uppercase tracking-widest text-gray-600 dark:text-dark-secondary">
            {tDynamic('profile.otherAppsReviewBadge')}
          </Text>
        </View>
      ) : null}
      {review.comment ? (
        <Text className="text-sm text-gray-700 dark:text-dark-secondary" style={{ lineHeight: 20 }}>
          {review.comment}
        </Text>
      ) : null}
    </View>
  );
}
