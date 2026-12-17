-- Update 31: eigenes Vorschaubild für Videos der Galerie (Link zu einem Bild, nur https)
alter table public.videos add column if not exists bild text not null default ''
  check (bild = '' or (bild ~* '^https://' and char_length(bild) <= 500));
grant update (bild) on public.videos to authenticated;
