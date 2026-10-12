import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal/LegalPage';
import { Operator } from '@/components/Operator';
import { SupportEmail } from '@/components/SupportEmail';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description: 'Terms of Use for Syncday.',
  alternates: { canonical: '/terms' },
};

const appleEula = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

export default function Terms() {
  return (
    <LegalPage title="Terms of Use" effective="12 October 2026">
      <p>
        Syncday is licensed to you under Apple&apos;s{' '}
        <a href={appleEula} className="text-brand hover:underline">
          Licensed Application End User License Agreement
        </a>{' '}
        (the &ldquo;Standard EULA&rdquo;), which governs your use of the app.
      </p>

      <h2>Syncday Pro</h2>
      <p>
        Syncday Pro is an auto-renewable subscription, billed monthly or yearly through your Apple Account. Payment is charged when you
        confirm the purchase. The subscription renews automatically unless it is cancelled at least 24 hours before the end of the current
        period, and the renewal is charged within 24 hours before the period ends. You can manage or cancel it at any time in your
        iPhone&apos;s Settings. If a free trial is offered, any unused part of it ends when you buy a subscription.
      </p>

      <h2>Your content</h2>
      <p>
        You keep ownership of the plans, notes and other content you add. Content you share in a group is visible to its members. Please
        don&apos;t use Syncday to share anything unlawful or abusive; we may remove such content or suspend accounts that do.
      </p>

      <h2>Provider</h2>
      <p>
        <Operator prefix="Syncday is provided by" />. Contact: <SupportEmail />
      </p>
    </LegalPage>
  );
}
