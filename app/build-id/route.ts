/* Which deployment is live, as a tiny static file. An admin tab compares it with the
 * deployment it was opened on, and asks for a reload once they differ: after a deploy the
 * old tab's saves are refused ("Server Action was not found").
 *
 * force-static: written once at build time and served from Vercel's cache, so the admin
 * checking it costs no function time. */
export const dynamic = 'force-static';

export function GET() {
    const id = process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || 'dev';
    return Response.json({ id }, { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
