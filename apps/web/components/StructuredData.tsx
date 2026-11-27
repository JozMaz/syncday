import { faqs, plans } from '@/lib/content';
import { numericPrice } from '@/lib/price';
import { site } from '@/lib/site';

const amount = (price: string) => String(numericPrice(price));

/** What search engines read about the app: the app and its prices, the site, and the questions. */
export function StructuredData() {
  const publisher = { '@type': 'Person', name: site.operator.name, url: site.url };
  const data = [
    {
      '@context': 'https://schema.org',
      '@type': 'MobileApplication',
      name: site.name,
      url: `${site.url}/`,
      description: site.description,
      image: `${site.url}/og.png`,
      logo: `${site.url}/icon-512.png`,
      operatingSystem: 'iOS',
      downloadUrl: site.appStore.url,
      installUrl: site.appStore.url,
      applicationCategory: 'ProductivityApplication',
      sameAs: site.socials.map((social) => social.url),
      inLanguage: 'en',
      author: publisher,
      publisher,
      offers: [
        { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'CZK' },
        { '@type': 'Offer', name: 'Syncday Pro, yearly', price: amount(plans.prices.pro.year.amount), priceCurrency: 'CZK' },
        { '@type': 'Offer', name: 'Syncday Pro, monthly', price: amount(plans.prices.pro.month.amount), priceCurrency: 'CZK' },
        { '@type': 'Offer', name: 'Syncday Team, yearly', price: amount(plans.prices.team.year.amount), priceCurrency: 'CZK' },
        { '@type': 'Offer', name: 'Syncday Team, monthly', price: amount(plans.prices.team.month.amount), priceCurrency: 'CZK' },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: site.name,
      alternateName: ['Syncday app', 'getsyncday.com'],
      url: `${site.url}/`,
      publisher,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    },
  ];
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
  );
}
