import type { ColorKey } from '@scheduler/core';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { t } from '@/i18n';
import { uploadAvatar, useSession } from '@/sync';
import { useTheme } from '@/theme';
import { Avatar, Column, Icon, Pressable, Text } from '@/ui';

const SIZE = 96;

interface Props {
  /** Already resolved to something `Image` can load. */
  source: string | null;
  initials: string;
  /** The disc behind the initials, which is the person's own colour. */
  colour: ColorKey;
  onChanged: () => void;
  /** Shown under the picture; omitted where the surrounding screen says it. */
  hint?: string;
}

/**
 * Uploads as soon as a picture is chosen rather than on Continue, so a failed
 * upload is reported next to the thing that failed instead of when leaving.
 */
export function AvatarPicker({ source, initials, colour, onChanged, hint }: Props) {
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
      // Read here rather than off the uri: the picker knows the real format.
      base64: true,
    });
    const asset = picked.assets?.[0];
    if (picked.canceled || !asset?.base64) return;

    setBusy(true);
    try {
      adopt(await uploadAvatar(asset.base64, asset.mimeType ?? 'image/jpeg'));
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
        <View style={{ opacity: busy ? 0.5 : 1 }}>
          <Avatar
            initials={initials}
            imageUrl={source}
            size={SIZE}
            tint={theme.ramp(colour).soft}
            textColor={theme.ramp(colour).text}
          />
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

      {hint ? (
        <Text variant="caption" color="tertiary">
          {hint}
        </Text>
      ) : null}
    </Column>
  );
}
