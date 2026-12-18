import type { TrophyFinish } from '../../lib/awards/editions';

/** dark edge, face, highlight, detail */
const FINISH: Record<TrophyFinish, [string, string, string, string]> = {
    gold: ['#a16207', '#facc15', '#fef08a', '#ca8a04'],
    silver: ['#52525b', '#d4d4d8', '#fafafa', '#a1a1aa'],
    neon: ['#065f46', '#34d399', '#a7f3d0', '#059669'],
    bronze: ['#7c3f16', '#d08a4f', '#f3c69b', '#9a5a2a'],
};

/** The awards trophy: a pixel d-pad on a small base. One shape, four finishes. */
export function Trophy({ finish = 'gold', className, title }: { finish?: TrophyFinish; className?: string; title?: string }) {
    const [edge, face, light, detail] = FINISH[finish];
    return (
        <svg
            viewBox="0 0 32 36"
            shapeRendering="crispEdges"
            className={className}
            role={title ? 'img' : undefined}
            aria-label={title}
            aria-hidden={title ? undefined : true}
        >
            <rect x="11" y="2" width="10" height="26" fill={edge} />
            <rect x="3" y="10" width="26" height="10" fill={edge} />
            <rect x="12" y="3" width="8" height="24" fill={face} />
            <rect x="4" y="11" width="24" height="8" fill={face} />
            <rect x="12" y="3" width="8" height="2" fill={light} />
            <rect x="4" y="11" width="2" height="8" fill={light} />
            <rect x="14" y="13" width="4" height="4" fill={detail} />
            <rect x="15" y="5" width="2" height="3" fill={detail} />
            <rect x="15" y="22" width="2" height="3" fill={detail} />
            <rect x="7" y="14" width="3" height="2" fill={detail} />
            <rect x="22" y="14" width="3" height="2" fill={detail} />
            <rect x="13" y="28" width="6" height="2" fill={edge} />
            <rect x="8" y="30" width="16" height="5" fill="#26262c" />
            <rect x="9" y="31" width="14" height="3" fill="#17171b" />
            <rect x="10" y="32" width="12" height="1" fill={face} />
        </svg>
    );
}
