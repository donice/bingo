/*
# Photo proof for bingo marks

Marking a square now requires snapping a picture with the person you met.
The photo is stored in Supabase Storage (public bucket `bingo-photos`) and the
storage path is saved on the mark row so the card can render it.

1. Schema
- `marks.photo_path` — storage object path, e.g. `<card_id>/12.jpg`.
  NULL for marks created before this feature.

2. Storage
- Bucket `bingo-photos`, public read, 5 MB limit, images only.
- Anon can insert/delete (participants upload their own proof from the browser).
  Object paths are namespaced by card id.

3. marks UPDATE
- Added so a re-taken photo can update `photo_path` on an existing row.
*/

ALTER TABLE marks ADD COLUMN IF NOT EXISTS photo_path text;

GRANT UPDATE ON marks TO anon, authenticated;

DROP POLICY IF EXISTS "update_marks" ON marks;
CREATE POLICY "update_marks" ON marks FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('bingo-photos', 'bingo-photos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "bingo_photos_read" ON storage.objects;
CREATE POLICY "bingo_photos_read" ON storage.objects FOR SELECT
TO anon, authenticated USING (bucket_id = 'bingo-photos');

DROP POLICY IF EXISTS "bingo_photos_insert" ON storage.objects;
CREATE POLICY "bingo_photos_insert" ON storage.objects FOR INSERT
TO anon, authenticated WITH CHECK (bucket_id = 'bingo-photos');

DROP POLICY IF EXISTS "bingo_photos_delete" ON storage.objects;
CREATE POLICY "bingo_photos_delete" ON storage.objects FOR DELETE
TO anon, authenticated USING (bucket_id = 'bingo-photos');
