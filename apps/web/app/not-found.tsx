import { Container } from '@/components/Container';

export default function NotFound() {
  return (
    <Container className="py-32 text-center">
      <h1 className="text-[clamp(36px,6vw,52px)] font-bold tracking-[-0.03em]">Page not found</h1>
      <p className="mt-3 text-ink-2">
        That page doesn&apos;t exist. Try{' '}
        <a href="/" className="text-brand hover:underline">
          the home page
        </a>{' '}
        or{' '}
        <a href="/support" className="text-brand hover:underline">
          Support
        </a>
        .
      </p>
    </Container>
  );
}
