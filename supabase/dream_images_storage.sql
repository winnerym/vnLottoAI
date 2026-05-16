-- dream-images: 꿈 해몽 썸네일/히어로용 공개 읽기 버킷 (업로드는 서비스 롤 키로 AI 프록시에서 수행)
-- Supabase Dashboard → SQL Editor 에서 실행

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dream-images',
  'dream-images',
  true,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp']::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "dream_images_public_read" on storage.objects;
create policy "dream_images_public_read"
  on storage.objects
  for select
  to public
  using (bucket_id = 'dream-images');
