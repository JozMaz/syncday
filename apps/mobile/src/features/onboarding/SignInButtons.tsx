import * as AppleAuthentication from 'expo-apple-authentication';
import { useTheme } from '@/theme';
import { Column, FormGroup, Text } from '@/ui';
import { GoogleButton } from '@/features/account';
import type { AccountState } from '@/features/account';

/**
 * The one place the provider buttons are built, so onboarding and any later
 * re-authentication prompt cannot drift apart.
 */
export function SignInButtons({ account }: { account: AccountState }) {
  const theme = useTheme();

  return (
    <Column gap="md">
      {account.appleAvailable ? (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={
            theme.scheme === 'dark'
              ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
              : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
          }
          cornerRadius={theme.radius.md}
          style={{ height: 50 }}
          onPress={() => void account.withApple()}
        />
      ) : null}

      <FormGroup>
        <GoogleButton
          onToken={(token) => void account.withGoogle(token)}
          onError={account.fail}
        />
      </FormGroup>

      {account.error ? (
        <Text variant="caption" tint={theme.color.danger} align="center">
          {account.error}
        </Text>
      ) : null}
    </Column>
  );
}
