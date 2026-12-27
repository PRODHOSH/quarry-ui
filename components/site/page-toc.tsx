/** The headings of a long page, kept beside it on wide screens. */
export function PageToc({ items }: { items: { id: string; text: string }[] }) {
  if (items.length < 2) return null;
  return (
    <aside className="hidden w-52 shrink-0 xl:block">
      <nav aria-label="On this page" className="sticky top-24 max-h-[calc(100svh-8rem)] overflow-y-auto scrollbar-none">
        <p className="mb-2 text-[0.8125rem] font-medium">On this page</p>
        <ul className="text-[0.8125rem] text-muted-foreground">
          {items.map((t) => (
            <li key={t.id}><a href={`#${t.id}`} className="block py-1 leading-snug transition-colors hover:text-foreground">{t.text}</a></li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
