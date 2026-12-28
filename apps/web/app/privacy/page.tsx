import type { Metadata } from 'next';
import { LegalPage, Summary } from '@/components/legal/LegalPage';
import { Operator } from '@/components/Operator';
import { SupportEmail } from '@/components/SupportEmail';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Syncday handles your data.',
  alternates: { canonical: '/privacy' },
};

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy" effective="28 December 2026">
      <p>
        <Operator prefix="Syncday is run by" /> (&ldquo;we&rdquo;), who is the controller of your personal data. You can reach us at{' '}
        <SupportEmail />.
      </p>
      <Summary>
        <p>
          <strong>In short:</strong> we keep only what Syncday needs to sync your plans and share them with the people you choose. No ads,
          no tracking, no selling of data, no analytics SDKs.
        </p>
      </Summary>

      <h2>What we keep</h2>
      <ul>
        <li>
          <strong>Account</strong> — your email address, the name you show to groups, an optional profile picture, and a password hash or
          the identifier Sign in with Apple gives us.
        </li>
        <li>
          <strong>Your content</strong> — schedules, activities, habits and their logs, notes, checklists, groups and their members,
          invitations and replies, and your app settings.
        </li>
        <li>
          <strong>Device</strong> — a push notification token for each signed-in iPhone, a random device identifier used to keep
          sign-ins apart, and for each phone you use Syncday on its model, system version, app version and when it last synced, so we
          know which phones and versions to support. These are deleted with your account.
        </li>
        <li>
          <strong>Steps from Apple Health</strong> — only if you turn on &ldquo;Count steps from Apple Health&rdquo; (Settings
          → Apple Health, or a step goal&apos;s settings): your daily step count for today and yesterday, read from Apple
          Health and kept as the progress of your goals counted in steps. Syncday never writes to Apple Health and reads
          nothing else from it. Health data is never used for advertising or marketing, never sold, and never shared with
          third parties. If a step goal is shared with a group, its members see your daily total. It is deleted with your
          account. Turn it off in the app at any time, or remove Syncday&apos;s access in the Apple Health app.
        </li>
        <li>
          <strong>Feedback</strong> — when you send an idea or a problem from Settings → Help us improve Syncday: your message, its
          kind, and the app version, iOS version, iPhone model, app language and plan sent with it, so we can understand it and reply
          to your account&apos;s email. It is read only by us and deleted with your account.
        </li>
        <li>
          <strong>Subscription</strong> — whether you have Syncday Pro. Payment is handled by Apple; we never see your card details.
        </li>
        <li>
          <strong>Technical logs</strong> — short-lived server logs (time, address path and status of requests, never their contents)
          used to keep the service running and secure.
        </li>
      </ul>
      <p>
        <strong>Your iPhone&apos;s calendars</strong> — if you turn on calendar events, Syncday reads the calendars you choose to show
        them in Today. They are read on your iPhone only: never sent to us, never synced and never shared with your groups. Turn it off
        in Syncday&apos;s settings or in the iPhone&apos;s Settings at any time.
      </p>

      <h2>Why we keep it</h2>
      <p>
        To provide the service you asked for (GDPR Art. 6(1)(b)): syncing your data between devices, sharing with your groups, reminders
        and notifications, account emails such as address confirmation, password reset and group invitations, and answering the feedback
        you send us. To keep the service
        secure, prevent abuse and keep it working on the phones and app versions in use (Art. 6(1)(f)). We do not use your data for advertising or profiling.
      </p>

      <h2>Who processes it for us</h2>
      <ul>
        <li>
          <strong>Cloudflare</strong> — servers and profile picture storage.
        </li>
        <li>
          <strong>Neon</strong> — the database.
        </li>
        <li>
          <strong>Apple</strong> — Sign in with Apple, push notifications and App Store payments.
        </li>
        <li>
          <strong>RevenueCat</strong> — checks your subscription status, identified only by a random account id.
        </li>
        <li>
          <strong>Resend</strong> — delivers account emails.
        </li>
      </ul>
      <p>
        Some of these providers may process data outside the European Economic Area; they do so under the European Commission&apos;s
        Standard Contractual Clauses or the EU–US Data Privacy Framework.
      </p>

      <h2>Who else sees your content</h2>
      <p>
        Only the members of the groups you join, and only what you share with those groups: your name, picture and the plans, notes and
        replies you post there. Anything you don&apos;t share stays private to your account.
      </p>

      <h2>How long we keep it</h2>
      <p>
        For as long as you have an account. When you delete your account in the app (Settings → Profile → Delete account), your email,
        name, picture, password, sign-ins, push tokens, feedback and private content are erased, and your Sign in with Apple link is revoked. Groups
        you own are deleted for everyone in them, and what you added to other groups is taken out of them. Things deleted from shared
        groups are kept as hidden records so that every member&apos;s iPhone learns they are gone. Database backups roll over and are gone
        within 30 days.
      </p>

      <h2>Your rights</h2>
      <p>
        You can access, correct, export or delete your data, object to or restrict its processing, and withdraw consent where we rely on
        it. Write to <SupportEmail />. You also have the right to complain to a supervisory authority — in the Czech Republic, the Office
        for Personal Data Protection (<a href="https://uoou.gov.cz" className="text-brand hover:underline">uoou.gov.cz</a>).
      </p>

      <h2>Children</h2>
      <p>Syncday is not directed at children under 13, and we don&apos;t knowingly collect their data.</p>

      <h2>Changes</h2>
      <p>If this policy changes, we&apos;ll update the date above and, for significant changes, let you know in the app.</p>
    </LegalPage>
  );
}
