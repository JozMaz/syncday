import { AccountSection, ProfileSection } from '@/features/account';
import { GroupsSection } from '@/features/groups';
import { FormScreen } from '@/ui';
import { ThemeSection } from './ThemeSection';

export function SettingsScreen() {
  return (
    <FormScreen>
      <ProfileSection />
      <GroupsSection />
      <ThemeSection />
      <AccountSection />
    </FormScreen>
  );
}
