import type { Metadata } from 'next';
import ErrorScreen from '../components/errors/ErrorScreen';
import { Button } from '../components/ds';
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
            lead="Signal"
            accent="lost"
            message="Bit looked everywhere and this page is not here. It may have moved, or the link has a typo."
            actions={
                <>
                    <Button href="/">Back to home</Button>
                    <Button kind="outline" href="/consoles">Browse consoles</Button>
                </>
            }
        />
        </>
    );
}
