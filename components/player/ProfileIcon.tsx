import Link from 'next/link';

/** The little ghost in the header: the way to your own profile. No prefetch, because /profile is
 *  drawn per visit and runs the proxy. */
export default function ProfileIcon({ className = '' }: { className?: string }) {
    return (
        <Link href="/profile" prefetch={false} aria-label="Your profile" title="Your profile" className={`shrink-0 flex items-center justify-center ${className}`}>
            <svg width="24" height="24" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
                <path fill="#8B5CF6" d="M2 0h4v1h1v1h1v6H7V7H6v1H5V7H3v1H2V7H1v1H0V2h1V1h1z" />
                <path fill="#fff" d="M1 2h2v3H1zM5 2h2v3H5z" />
                <path fill="#17131F" d="M2 3h1v1H2zM6 3h1v1H6z" />
            </svg>
        </Link>
    );
}
