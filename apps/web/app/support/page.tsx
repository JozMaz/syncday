import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal/LegalPage';
import { SupportEmail } from '@/components/SupportEmail';

export const metadata: Metadata = {
  title: 'Support',
  description: 'Get help with Syncday.',
  alternates: { canonical: '/support' },
};

export default function Support() {
  return (
    <LegalPage title="Support">
      <p>
        Questions, problems or ideas? Write to <SupportEmail /> and include your app version (Settings → About Syncday) and what happened.
        We usually answer within two working days.
      </p>

      <h2>Subscriptions</h2>
      <p>
        Syncday Pro is billed by Apple. To cancel, change or check a subscription, open <strong>Settings → your name → Subscriptions</strong>{' '}
        on your iPhone. To restore a purchase on a new phone, tap <strong>Restore purchases</strong> on the Syncday Pro screen.
      </p>

      <h2>Changing your email</h2>
      <p>
        In the app open <strong>Settings → Profile</strong> and tap <strong>Email</strong>. We send a link to the new address; your
        email changes once you open it on your iPhone.
      </p>

      <h2>Deleting your account</h2>
      <p>
        In the app open <strong>Settings → Profile → Delete account</strong>. This permanently removes your account and your data; groups
        you own are deleted for everyone in them. Deleting your account does not cancel a subscription — do that in your iPhone&apos;s
        Settings.
      </p>

      <h2>Forgot your password?</h2>
      <p>
        On the sign-in screen tap <strong>Forgot your password?</strong> and open the link we email you on your iPhone.
      </p>
    </LegalPage>
  );
}
