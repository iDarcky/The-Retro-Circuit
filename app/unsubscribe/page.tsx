import Bit from '../../components/brand/Bit';
import { Band, Look } from '../../components/look/Look';
import { button } from '../../components/look/styles';
import Link from '../../components/ui/HoverPrefetchLink';
import { createAdminClient } from '../../lib/supabase/admin';

// Make sure it doesn't get cached so the unsubscription actually hits the DB immediately
export const revalidate = 0;

interface UnsubscribePageProps {
    searchParams: Promise<{ email?: string }>;
}

export default async function UnsubscribePage({ searchParams }: UnsubscribePageProps) {
    // Await searchParams in Next 15+
    const params = await searchParams;
    const email = params.email;

    let success = false;
    let errorMsg = '';

    if (!email) {
        errorMsg = 'No email provided.';
    } else {
        try {
            const supabase = createAdminClient();

            // Attempt to update the user
            const { error, data } = await supabase
                .from('subscribers')
                .update({ unsubscribed_at: new Date().toISOString() })
                .eq('email', email.toLowerCase().trim())
                .select();

            if (error) {
                console.error('Error unsubscribing:', error);
                errorMsg = 'Could not process unsubscription. Please try again or contact us.';
            } else if (!data || data.length === 0) {
                errorMsg = 'Could not find a matching subscription.';
            } else {
                success = true;
            }
        } catch (err) {
            console.error('Unexpected error unsubscribing:', err);
            errorMsg = 'An unexpected error occurred.';
        }
    }

    return (
        <Look page="home" tone="violet">
            <Band
                title={success ? 'Signal ended' : 'That did not work'}
                lead={success ? "You've been unsubscribed. You won't hear from us again." : errorMsg}
                artCentered
                art={<Bit size={200} />}
            >
                <Link href="/" className={`${button.band} mt-6 lg:mt-7`}>Back to home</Link>
            </Band>
        </Look>
    );
}
