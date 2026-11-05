import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AudienceFaq } from '@/components/audience/AudienceFaq';
import { AudienceHero } from '@/components/audience/AudienceHero';
import { AudienceIdeas } from '@/components/audience/AudienceIdeas';
import { AudienceLinks } from '@/components/audience/AudienceLinks';
import { AudienceRoles } from '@/components/audience/AudienceRoles';
import { AudienceWeek } from '@/components/audience/AudienceWeek';
import { GroupCost } from '@/components/audience/GroupCost';
import { Closing } from '@/components/home/Closing';
import { audienceBySlug, audiences } from '@/lib/audiences';

type Props = { params: Promise<{ audience: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return audiences.map((audience) => ({ audience: audience.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const audience = audienceBySlug((await params).audience);
  if (!audience) return {};
  const { title, description } = audience.seo;
  const url = `/for/${audience.slug}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { url, title, description },
    twitter: { title, description },
  };
}

export default async function AudiencePage({ params }: Props) {
  const audience = audienceBySlug((await params).audience);
  if (!audience) notFound();
  return (
    <>
      <AudienceHero audience={audience} />
      <AudienceWeek audience={audience} />
      <AudienceRoles audience={audience} />
      <AudienceIdeas audience={audience} />
      <GroupCost />
      <AudienceFaq audience={audience} />
      <AudienceLinks current={audience} />
      <div className="pt-16 sm:pt-20">
        <Closing />
      </div>
    </>
  );
}
