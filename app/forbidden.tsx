import type { Metadata } from 'next';
import ErrorScreen from '../components/errors/ErrorScreen';
import { Button, buttonClass } from '../components/ds';
import { siteConfig } from '../config/site';

export const metadata: Metadata = {
    title: 'No access | The Retro Circuit',
    robots: { index: false },
};

/** 403: shown when a page calls forbidden() for a signed in visitor without access. */
export default function Forbidden() {
    return (
        <ErrorScreen
            code="Error 403"
            lead="Access"
            accent="denied"
            message="You are signed in, but this area is locked for your account. If you think that is a mistake, get in touch."
            actions={
                <>
                    <Button href="/">Back to home</Button>
                    <a href={siteConfig.links.email} className={buttonClass('outline')}>Contact us</a>
                </>
            }
        />
    );
}
