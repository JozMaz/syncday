import { DeveloperSection } from '@/dev/DeveloperSection';
import { AccountSection, ProfileSection } from '@/features/account';
import { GroupsSection } from '@/features/groups';
import { SubscriptionSection } from '@/features/premium';
import { FormScreen } from '@/ui';
import { AccountTypeRow } from './AccountTypeRow';
import { DigestSection } from './DigestSection';
import { QuietHoursSection } from './QuietHoursSection';
import { ThemeSection } from './ThemeSection';

export function SettingsScreen() {
  return (
    <FormScreen>
      <ProfileSection />
      <AccountTypeRow />
      <SubscriptionSection />
      <GroupsSection />
      <ThemeSection />
      <DigestSection />
      <QuietHoursSection />
      <AccountSection />
      <DeveloperSection />
    </FormScreen>
  );
}
