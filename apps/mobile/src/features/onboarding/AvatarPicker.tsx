import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Image, View } from 'react-native';
import { t } from '@/i18n';
import { uploadAvatar, useSession } from '@/sync';
import { useTheme } from '@/theme';
import { Column, Icon, Pressable, Text } from '@/ui';

const SIZE = 96;

interface Props {
  /** Already resolved to something `Image` can load. */
  source: string | null;
  initials: string;
  onChanged: () => void;
}

/**
 * Uploads as soon as a picture is chosen rather than on Continue, so a failed
 * upload is reported next to the thing that failed instead of when leaving.
 */
export function AvatarPicker({ source, initials, onChanged }: Props) {
  const theme = useTheme();
  const { adopt } = useSession();
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(t('profile.photoDenied'), t('profile.photoDeniedBody'));
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      // Cropped and compressed by the picker, so nothing large is ever uploaded.
      quality: 0.7,
    });
    if (picked.canceled || !picked.assets[0]) return;

    setBusy(true);
    try {
      adopt(await uploadAvatar(picked.assets[0].uri));
      onChanged();
    } catch (cause) {
      Alert.alert(
        t('profile.photoFailed'),
        cause instanceof Error ? cause.message : String(cause),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Column gap="sm" align="center">
      <Pressable haptic="light" disabled={busy} onPress={() => void pick()}>
        <View
          style={{
            width: SIZE,
            height: SIZE,
            borderRadius: SIZE / 2,
            backgroundColor: theme.ramp(theme.accentKey).soft,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: busy ? 0.5 : 1,
            overflow: 'hidden',
          }}
        >
          {source ? (
            <Image source={{ uri: source }} style={{ width: SIZE, height: SIZE }} />
          ) : (
            <Text
              variant="title"
              tint={theme.ramp(theme.accentKey).text}
              style={{ fontSize: 34 }}
            >
              {initials}
            </Text>
          )}
        </View>

        <View
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: 30,
            height: 30,
            borderRadius: 15,
            backgroundColor: theme.color.accent,
            borderWidth: 2,
            borderColor: theme.color.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="camera.fill" size={13} tint={theme.color.onAccent} />
        </View>
      </Pressable>

      <Text variant="caption" color="tertiary">
        {t('profile.photoHint')}
      </Text>
    </Column>
  );
}
