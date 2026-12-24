/** Questions with the answer one tap away. The text is always in the page. */
export default function Questions({ items }: { items: { q: string; a: string }[] }) {
    return (
        <div className="border-b border-line">
            {items.map((f) => (
                <details key={f.q} className="group border-t border-line">
                    <summary className="flex items-center justify-between gap-5 py-4 cursor-pointer text-[19px] lg:text-[20px] leading-[1.35] font-bold hover:text-link">
                        {f.q}
                        <span aria-hidden="true" className="shrink-0 text-[26px] leading-none font-normal text-link"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">&minus;</span></span>
                    </summary>
                    <p className="pb-5 max-w-[70ch] text-fg-secondary">{f.a}</p>
                </details>
            ))}
        </div>
    );
}
