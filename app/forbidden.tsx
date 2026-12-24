import type { Metadata } from 'next';
import ErrorScreen from '../components/errors/ErrorScreen';
import Link from '../components/ui/HoverPrefetchLink';
import { button } from '../components/look/styles';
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
            title="Access denied"
            message="You are signed in, but this area is locked for your account. If you think that is a mistake, get in touch."
            actions={
                <>
                    <Link href="/" className={button.band}>Back to home</Link>
                    <a href={siteConfig.links.email} className={button.bandLine}>Contact us</a>
                </>
            }
        />
    );
}
