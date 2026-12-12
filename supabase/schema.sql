-- Crops-Sikap database. Run this whole file once in Supabase: SQL Editor > New query > Run.
-- Draft for review. Not yet reviewed or approved by the adviser or the academic panel.

-- 1. Profiles (role: farmer or aew). Every new account starts as a farmer.
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'farmer' check (role in ('farmer','aew')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_aew() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'aew')
$$;

-- 2. Knowledge base (D2): sample entries, unverified until an AEW reviews them
create table if not exists public.knowledge (
  id text primary key,
  crop text not null,
  disease text not null,
  prevention text[] not null default '{}',
  source text,
  verified boolean not null default false
);

-- 3. Case records (D1)
create table if not exists public.cases (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  crop text not null,
  part text not null,
  barangay text not null check (char_length(barangay) between 1 and 40),
  note text check (char_length(note) <= 200),
  photo_path text not null,
  status text not null default 'pending' check (status in ('pending','confirmed')),
  aew_label text,
  aew_note text check (char_length(aew_note) <= 200),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  confirmed_by uuid references auth.users
);

-- 4. Measured requirement (NFR-1) and usability answers (NFR-2)
create table if not exists public.metrics (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  at timestamptz not null default now(),
  validate_ms int, upload_ms int, save_ms int, total_ms int, bytes int,
  ok boolean not null, reason text
);
create table if not exists public.sus (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  answers int[] not null check (array_length(answers,1) = 10),
  task text not null check (task in ('yes','help','no')),
  comment text check (char_length(comment) <= 300)
);

-- 5. Row-level security
alter table public.profiles  enable row level security;
alter table public.knowledge enable row level security;
alter table public.cases     enable row level security;
alter table public.metrics   enable row level security;
alter table public.sus       enable row level security;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_aew());

drop policy if exists knowledge_read on public.knowledge;
create policy knowledge_read on public.knowledge for select to authenticated using (true);
drop policy if exists knowledge_write on public.knowledge;
create policy knowledge_write on public.knowledge for all to authenticated
  using (public.is_aew()) with check (public.is_aew());

drop policy if exists cases_read on public.cases;
create policy cases_read on public.cases for select to authenticated
  using (owner_id = auth.uid() or public.is_aew());
drop policy if exists cases_insert on public.cases;
create policy cases_insert on public.cases for insert to authenticated
  with check (owner_id = auth.uid() and status = 'pending' and aew_label is null);
drop policy if exists cases_update on public.cases;
create policy cases_update on public.cases for update to authenticated
  using (public.is_aew()) with check (public.is_aew());

drop policy if exists metrics_read on public.metrics;
create policy metrics_read on public.metrics for select to authenticated
  using (owner_id = auth.uid() or public.is_aew());
drop policy if exists metrics_insert on public.metrics;
create policy metrics_insert on public.metrics for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists sus_read on public.sus;
create policy sus_read on public.sus for select to authenticated
  using (owner_id = auth.uid() or public.is_aew());
drop policy if exists sus_insert on public.sus;
create policy sus_insert on public.sus for insert to authenticated
  with check (owner_id = auth.uid());

-- 6. Private photo bucket: a user uploads into their own folder; owner and AEWs can read
insert into storage.buckets (id, name, public) values ('case-photos', 'case-photos', false)
  on conflict (id) do nothing;

drop policy if exists photos_insert on storage.objects;
create policy photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'case-photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists photos_read on storage.objects;
create policy photos_read on storage.objects for select to authenticated
  using (bucket_id = 'case-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_aew()));

-- 7. Realtime updates for the lists in the app
alter publication supabase_realtime add table public.cases, public.knowledge, public.metrics, public.sus;

-- 8. Sample knowledge entries (unverified; an AEW must review before real use)
insert into public.knowledge (id, crop, disease, prevention, source, verified) values
('amp-powdery','Ampalaya','Powdery mildew',array['Space plants so air can move between them.','Remove and bury badly affected leaves.','Water at the base of the plant, not over the leaves.','Plant resistant or tolerant varieties when available.'],'Prototype sample entry, to be verified by an AEW',false),
('amp-downy','Ampalaya','Downy mildew',array['Use a trellis so leaves dry quickly.','Avoid overhead watering and water in the morning.','Remove infected leaves and do not leave them in the field.','Rotate with crops outside the gourd family.'],'Prototype sample entry, to be verified by an AEW',false),
('okr-yvmv','Okra','Yellow vein mosaic virus',array['Pull out and destroy infected plants early.','Control whiteflies, which spread the virus.','Remove weeds around the field.','Plant resistant varieties when available.'],'Prototype sample entry, to be verified by an AEW',false),
('okr-powdery','Okra','Powdery mildew',array['Keep good spacing between plants.','Remove and bury badly affected leaves.','Avoid too much nitrogen fertilizer.','Check plants weekly in dry, humid weather.'],'Prototype sample entry, to be verified by an AEW',false),
('sil-anthracnose','Sili','Anthracnose',array['Use clean, healthy seed.','Pick and remove infected fruits.','Rotate with crops outside the pepper and tomato family.','Avoid working in the field when plants are wet.'],'Prototype sample entry, to be verified by an AEW',false),
('sil-leafcurl','Sili','Leaf curl (virus)',array['Remove and destroy infected plants early.','Control whiteflies and aphids that spread the virus.','Keep weeds out of and around the field.','Use healthy seedlings from a clean nursery.'],'Prototype sample entry, to be verified by an AEW',false),
('kal-powdery','Kalabasa','Powdery mildew',array['Give vines enough room for air flow.','Remove badly affected leaves.','Water at the base of the plant.','Clear crop residue after harvest.'],'Prototype sample entry, to be verified by an AEW',false),
('kal-downy','Kalabasa','Downy mildew',array['Avoid overhead watering.','Improve drainage and air flow.','Remove infected leaves from the field.','Rotate with crops outside the gourd family.'],'Prototype sample entry, to be verified by an AEW',false),
('sit-rust','Sitaw','Rust',array['Remove and destroy infected leaves.','Rotate with non-legume crops.','Avoid wetting leaves when watering.','Use resistant varieties when available.'],'Prototype sample entry, to be verified by an AEW',false),
('sit-cercospora','Sitaw','Cercospora leaf spot',array['Use clean seed.','Space plants and use a trellis for air flow.','Remove crop residue after harvest.','Rotate with non-legume crops.'],'Prototype sample entry, to be verified by an AEW',false)
on conflict (id) do nothing;

-- 9. Make your own account an AEW (run after you sign up; replace the email):
-- update public.profiles set role = 'aew'
--   where id = (select id from auth.users where email = 'your-email@example.com');
