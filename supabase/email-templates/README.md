# Sign-up and password emails

The site asks for a code, never a link (owner, 24 Dec 2026). Supabase's own emails only carry a link, so
these two texts have to be pasted into the Supabase dashboard under Authentication > Emails before new people can
sign up:

- **Confirm sign up**: subject `Your Retro Circuit code`, body `confirm.html`
- **Reset password**: subject `Your Retro Circuit code`, body `reset.html`

The emails have to go out through Resend (Authentication > Emails > SMTP settings). Supabase's built-in sender is
only for testing and sends a few an hour.
