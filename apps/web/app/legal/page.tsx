import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal/LegalPage';
import { Operator } from '@/components/Operator';
import { SupportEmail } from '@/components/SupportEmail';

export const metadata: Metadata = {
  title: 'Legal',
  description: 'Who runs Syncday and how to reach them.',
  alternates: { canonical: '/legal' },
};

export default function Legal() {
  return (
    <LegalPage title="Legal">
      <p>
        <Operator />.
      </p>
      <p>
        Contact: <SupportEmail />
      </p>
      <p>Apple, iPhone, App Store and Dynamic Island are trademarks of Apple Inc.</p>
    </LegalPage>
  );
}
