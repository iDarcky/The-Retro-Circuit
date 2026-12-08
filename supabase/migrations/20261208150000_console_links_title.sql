-- Applied live 2026-12-08 through the Supabase MCP. Backup: backup.console_links_20261208.
-- Video or article title for review links (owner, 2026-12-08). label holds the channel or site name.
alter table public.console_links add column if not exists title text;
alter table public.console_links add constraint console_links_title_len check (title is null or char_length(title) <= 300);
-- A YouTube link saved as a shop is a review.
update public.console_links set kind = 'video_review' where kind = 'vendor' and url ~* '^https?://([a-z]+\.)?(youtube\.com|youtu\.be)/';
