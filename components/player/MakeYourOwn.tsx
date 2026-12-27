import Link from 'next/link';
import { button } from '../look/styles';

/** The invitation at the end of the public pages. */
export default function MakeYourOwn() {
    return (
        <div className="mt-12 px-6 lg:px-7 py-6 lg:py-[26px] bg-band text-band-ink flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
            <p className="text-[24px] leading-[1.3] font-bold">What have you beaten, and on what?</p>
            <Link href="/login?new=1" prefetch={false} className={button.main}>Make your own shelf</Link>
        </div>
    );
}
