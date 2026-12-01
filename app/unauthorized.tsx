import type { Metadata } from 'next';
import ErrorScreen from '../components/errors/ErrorScreen';
import { Button } from '../components/ds';

export const metadata: Metadata = {
    title: 'Sign in needed | The Retro Circuit',
    robots: { index: false },
};

/** 401: shown when a page calls unauthorized() for a visitor who is not signed in. */
export default function Unauthorized() {
    return (
        <ErrorScreen
            code="Error 401"
            lead="Player"
            accent="not found"
            message="This page is for signed in players. Sign in and Bit will take you right there."
            actions={
                <>
                    <Button href="/login">Sign in</Button>
                    <Button kind="outline" href="/">Back to home</Button>
                </>
            }
        />
    );
}
