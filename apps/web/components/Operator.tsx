import { site } from '@/lib/site';

/** Who runs Syncday, as the law asks for it on every page that sells something. */
export function Operator({ prefix = 'Syncday is operated by' }: { prefix?: string }) {
  const { name, registry, id, address } = site.operator;
  return (
    <>
      {prefix} {name}, {registry}, ID No. (IČO) {id}, {address}
    </>
  );
}
