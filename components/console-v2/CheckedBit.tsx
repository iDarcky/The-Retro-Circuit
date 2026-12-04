import Bit from '../brand/Bit';

/**
 * Shown in the buy box, in the space under the price, once the owner has marked the
 * console "checked by hand" in the admin (consoles.checked_at). Bit vouches for the
 * specs and points at Suggest a fix.
 */
export default function CheckedBit({ checkedAt, className = '' }: { checkedAt: string | null | undefined; className?: string }) {
    if (!checkedAt) return null;
    const when = new Date(checkedAt);
    const date = Number.isNaN(when.getTime()) ? null
        : when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    return (
        <div className={`flex items-center gap-3 ${className}`} title={date ? `Checked on ${date}` : undefined}>
            <Bit size={36} className="shrink-0" />
            <p className="relative bg-fg text-surface-page px-3 py-2 font-mono text-ds-caption text-left">
                {/* stepped pixel tail, pointing at Bit */}
                <span aria-hidden="true" className="absolute w-1.5 h-1.5 bg-fg -left-1.5 top-1/2 -translate-y-1/2" />
                <span aria-hidden="true" className="absolute w-1.5 h-1.5 bg-fg -left-3 top-[calc(50%+3px)] -translate-y-1/2" />
                Specs checked by hand.{' '}
                <a href="#suggest-fix" className="underline underline-offset-2 hover:no-underline">Spot something off? Tell me.</a>
            </p>
        </div>
    );
}
