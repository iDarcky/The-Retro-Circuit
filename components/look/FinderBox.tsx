import Link from '../ui/HoverPrefetchLink';
import Bit from '../brand/Bit';
import { button, COLUMN } from './styles';

/** "Not sure?": Bit and the way into the Finder, at the foot of lists and rankings. */
export default function FinderBox({ text = 'Not sure which fits you? Answer eight quick questions.', className = '' }: { text?: string; className?: string }) {
    return (
        <div className={`${COLUMN} ${className}`}>
            <div className="flex flex-col sm:flex-row sm:items-center gap-x-7 gap-y-5 bg-surface-card px-5 lg:px-8 py-6 lg:py-7">
                <div className="flex items-center gap-5 sm:contents">
                    <Bit size={84} className="shrink-0" />
                    <p className="grow text-[20px] lg:text-[22px] leading-[1.35] font-bold">{text}</p>
                </div>
                <Link href="/finder" className={`${button.main} shrink-0`}>Find my handheld</Link>
            </div>
        </div>
    );
}
