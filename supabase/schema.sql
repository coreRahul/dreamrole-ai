-- ─────────────────────────────────────────────────────────────
-- DreamRole AI — Complete Database Schema
-- Run this entire file in: Supabase → SQL Editor → New query
-- ─────────────────────────────────────────────────────────────

create extension if not exists "uuid-ossp";

-- ── TABLE 1: profiles ─────────────────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  full_name   text,
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

-- ── TABLE 2: saved_companies ──────────────────────────────────
create table if not exists public.saved_companies (
  id            uuid primary key default uuid_generate_v4(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  company_name  text not null,
  company_slug  text not null,
  industry      text,
  headquarters  text,
  saved_at      timestamptz default now() not null,
  unique(user_id, company_slug)
);

-- ── TABLE 3: company_job_board_mappings ───────────────────────
create table if not exists public.company_job_board_mappings (
  id              uuid primary key default uuid_generate_v4(),
  company_slug    text not null unique,
  company_name    text not null,
  greenhouse_slug text,
  lever_slug      text,
  updated_at      timestamptz default now() not null,
  constraint at_least_one_board check (
    greenhouse_slug is not null or lever_slug is not null
  )
);

-- ── TABLE 4: job_listings_cache ───────────────────────────────
create table if not exists public.job_listings_cache (
  id                uuid primary key default uuid_generate_v4(),
  external_id       text not null,
  company_slug      text,
  source            text not null check (source in ('greenhouse','lever','arbeitnow')),
  title             text not null,
  company_name      text,
  location          text,
  work_arrangement  text check (work_arrangement in ('remote','hybrid','onsite')),
  salary_raw        text,
  experience_raw    text,
  description_raw   text not null default '',
  extracted_skills  text[] default '{}',
  original_url      text not null,
  posted_at         timestamptz,
  fetched_at        timestamptz default now() not null,
  expires_at        timestamptz not null,
  unique(external_id, source)
);

create index if not exists idx_job_cache_company_slug on public.job_listings_cache(company_slug);
create index if not exists idx_job_cache_expires_at   on public.job_listings_cache(expires_at);
create index if not exists idx_job_cache_source       on public.job_listings_cache(source);

-- ── TABLE 5: resume_uploads ───────────────────────────────────
create table if not exists public.resume_uploads (
  id               uuid primary key default uuid_generate_v4(),
  user_id          uuid not null references public.profiles(id) on delete cascade,
  file_name        text not null,
  storage_path     text not null,
  file_size_bytes  integer not null,
  uploaded_at      timestamptz default now() not null,
  is_active        boolean default true not null
);

create index if not exists idx_resume_uploads_user_id on public.resume_uploads(user_id);

-- ── TABLE 6: resume_analyses ──────────────────────────────────
create table if not exists public.resume_analyses (
  id                    uuid primary key default uuid_generate_v4(),
  user_id               uuid not null references public.profiles(id) on delete cascade,
  resume_id             uuid not null references public.resume_uploads(id) on delete cascade,
  target_company_slug   text,
  target_role           text,
  extracted_skills      text[] default '{}',
  extracted_experience  jsonb default '[]',
  extracted_education   jsonb default '[]',
  score_completeness    integer check (score_completeness between 0 and 100),
  score_skill_match     integer check (score_skill_match between 0 and 100),
  score_presentation    integer check (score_presentation between 0 and 100),
  feedback_text         text,
  analyzed_at           timestamptz default now() not null
);

create index if not exists idx_resume_analyses_user_id  on public.resume_analyses(user_id);
create index if not exists idx_resume_analyses_resume_id on public.resume_analyses(resume_id);

-- ── TABLE 7: skill_gap_results ────────────────────────────────
create table if not exists public.skill_gap_results (
  id                    uuid primary key default uuid_generate_v4(),
  user_id               uuid not null references public.profiles(id) on delete cascade,
  analysis_id           uuid not null references public.resume_analyses(id) on delete cascade,
  target_company_slug   text not null,
  target_role           text not null,
  matched_skills        text[] default '{}',
  missing_skills        jsonb default '[]',
  match_percentage      integer check (match_percentage between 0 and 100),
  computed_at           timestamptz default now() not null
);

create index if not exists idx_skill_gap_user_id on public.skill_gap_results(user_id);

-- ── TABLE 8: roadmap_items ────────────────────────────────────
create table if not exists public.roadmap_items (
  id              uuid primary key default uuid_generate_v4(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  gap_result_id   uuid not null references public.skill_gap_results(id) on delete cascade,
  skill_name      text not null,
  priority        text not null check (priority in ('critical','important','nice_to_have')),
  estimated_hours integer,
  resources       jsonb default '[]',
  status          text not null default 'not_started'
                    check (status in ('not_started','in_progress','completed')),
  order_index     integer not null default 0,
  created_at      timestamptz default now() not null,
  updated_at      timestamptz default now() not null
);

create index if not exists idx_roadmap_items_user_id      on public.roadmap_items(user_id);
create index if not exists idx_roadmap_items_gap_result_id on public.roadmap_items(gap_result_id);

-- ─────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ─────────────────────────────────────────────────────────────
alter table public.profiles                   enable row level security;
alter table public.saved_companies            enable row level security;
alter table public.resume_uploads             enable row level security;
alter table public.resume_analyses            enable row level security;
alter table public.skill_gap_results          enable row level security;
alter table public.roadmap_items              enable row level security;
alter table public.company_job_board_mappings enable row level security;
alter table public.job_listings_cache         enable row level security;

-- profiles
create policy "Users can view own profile"   on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

-- saved_companies
create policy "Users can view own saved companies"   on public.saved_companies for select using (auth.uid() = user_id);
create policy "Users can insert own saved companies" on public.saved_companies for insert with check (auth.uid() = user_id);
create policy "Users can delete own saved companies" on public.saved_companies for delete using (auth.uid() = user_id);

-- resume_uploads
create policy "Users can view own resume uploads"   on public.resume_uploads for select using (auth.uid() = user_id);
create policy "Users can insert own resume uploads" on public.resume_uploads for insert with check (auth.uid() = user_id);
create policy "Users can update own resume uploads" on public.resume_uploads for update using (auth.uid() = user_id);

-- resume_analyses
create policy "Users can view own resume analyses"   on public.resume_analyses for select using (auth.uid() = user_id);
create policy "Users can insert own resume analyses" on public.resume_analyses for insert with check (auth.uid() = user_id);

-- skill_gap_results
create policy "Users can view own skill gap results"   on public.skill_gap_results for select using (auth.uid() = user_id);
create policy "Users can insert own skill gap results" on public.skill_gap_results for insert with check (auth.uid() = user_id);

-- roadmap_items
create policy "Users can view own roadmap items"   on public.roadmap_items for select using (auth.uid() = user_id);
create policy "Users can insert own roadmap items" on public.roadmap_items for insert with check (auth.uid() = user_id);
create policy "Users can update own roadmap items" on public.roadmap_items for update using (auth.uid() = user_id);

-- company_job_board_mappings — read-only for authenticated users
create policy "Authenticated users can read company mappings"
  on public.company_job_board_mappings for select to authenticated using (true);

-- job_listings_cache — read-only for authenticated users
create policy "Authenticated users can read job cache"
  on public.job_listings_cache for select to authenticated using (true);

-- ─────────────────────────────────────────────────────────────
-- PROFILE AUTO-CREATE TRIGGER
-- Creates a profiles row automatically on signup.
-- ─────────────────────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─────────────────────────────────────────────────────────────
-- STORAGE BUCKET POLICIES
-- Run AFTER creating the 'resumes' bucket in Storage UI (set to Private).
-- ─────────────────────────────────────────────────────────────
create policy "Users can upload their own resumes"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users can read their own resumes"
  on storage.objects for select to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users can delete their own resumes"
  on storage.objects for delete to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);
