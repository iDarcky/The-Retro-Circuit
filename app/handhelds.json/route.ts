import { fetchHandhelds } from '../../lib/players/handhelds';

/* Every published handheld with its photo, for the shelf and the pickers of a player's own pages.
 * Static, like /search-index.json, so those pages cost one cached file and no image work. */
export const dynamic = 'force-static';
export const revalidate = false;

export async function GET() {
    return Response.json(await fetchHandhelds());
}
