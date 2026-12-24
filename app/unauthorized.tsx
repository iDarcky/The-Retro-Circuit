import type { Metadata } from 'next';
import ErrorScreen from '../components/errors/ErrorScreen';
import Link from '../components/ui/HoverPrefetchLink';
import { button } from '../components/look/styles';

export const metadata: Metadata = {
    title: 'Sign in needed | The Retro Circuit',
    robots: { index: false },
};

/** 401: shown when a page calls unauthorized() for a visitor who is not signed in. */
export default function Unauthorized() {
    return (
        <ErrorScreen
            code="Error 401"
            title="Player not found"
            message="This page is for signed in players. Sign in and Bit will take you right there."
            actions={
                <>
                    <Link href="/login" className={button.band}>Sign in</Link>
                    <Link href="/" className={button.bandLine}>Back to home</Link>
                </>
            }
        />
    );
}
