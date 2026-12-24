import type { Metadata } from 'next';
import ErrorScreen from '../components/errors/ErrorScreen';
import Link from '../components/ui/HoverPrefetchLink';
import { button } from '../components/look/styles';
import { NotFoundLogger } from '../components/analytics/NotFoundLogger';

export const metadata: Metadata = {
    title: 'Page not found | The Retro Circuit',
    robots: { index: false },
};

export default function NotFound() {
    return (
        <>
        <NotFoundLogger />
        <ErrorScreen
            code="Error 404"
            title="Signal lost"
            message="Bit looked everywhere and this page is not here. It may have moved, or the link has a typo."
            actions={
                <>
                    <Link href="/" className={button.band}>Back to home</Link>
                    <Link href="/consoles" className={button.bandLine}>Browse consoles</Link>
                </>
            }
        />
        </>
    );
}
