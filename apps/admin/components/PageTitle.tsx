export function PageTitle({ children }: { children: string }) {
  return <h1 className="mb-5 text-2xl font-bold">{children}</h1>;
}

export function SectionTitle({ children }: { children: string }) {
  return <h2 className="mt-7 mb-3 text-[17px] font-semibold">{children}</h2>;
}
