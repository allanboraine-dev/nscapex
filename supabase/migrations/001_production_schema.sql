-- ============================================================================
-- NSC Apex ("The Matric Exam Operating System")
-- Owned & Engineered by Boraine Tech (Pty) Ltd
-- Migration: 001_production_schema.sql
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Helper: updated_at trigger function
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Schools (Multi-tenant school & district leaderboard)
-- ----------------------------------------------------------------------------
create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  emis_number text unique not null,
  province text not null check (province in (
    'Northern Cape', 'Gauteng', 'Western Cape', 'KwaZulu-Natal',
    'Eastern Cape', 'Free State', 'Limpopo', 'Mpumalanga', 'North West'
  )),
  district text not null,
  quintile integer not null check (quintile between 1 and 5),
  arena_points integer not null default 0 check (arena_points >= 0),
  active_csi_seats integer not null default 0 check (active_csi_seats >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_schools_arena_points on public.schools (arena_points desc);
create index if not exists idx_schools_province_district on public.schools (province, district);

create trigger trg_schools_updated_at
  before update on public.schools
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. University Degrees & NSC APS Rules
-- ----------------------------------------------------------------------------
create table if not exists public.university_degrees (
  id uuid primary key default gen_random_uuid(),
  university_code text not null,
  university_name text not null,
  degree_name text not null,
  faculty text not null,
  min_aps integer not null check (min_aps between 15 and 50),
  exclude_life_orientation boolean not null default true,
  requires_nbt boolean not null default false,
  subject_requirements jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (university_code, degree_name)
);

create index if not exists idx_university_degrees_min_aps on public.university_degrees (min_aps);

create trigger trg_university_degrees_updated_at
  before update on public.university_degrees
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Profiles (1:1 with auth.users, provisioned atomically)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default 'Matric Learner',
  role text not null default 'learner' check (role in ('learner', 'parent', 'csi_sponsor', 'admin')),
  school_id uuid references public.schools (id) on delete set null,
  target_degree_id uuid references public.university_degrees (id) on delete set null,
  subscription_tier text not null default 'free' check (subscription_tier in ('free', 'pro_monthly', 'pro_annual', 'csi_sponsored')),
  preferred_language text not null default 'English' check (preferred_language in ('English', 'Afrikaans', 'isiZulu', 'Setswana', 'isiXhosa')),
  parent_link_code text unique not null default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  linked_learner_id uuid references public.profiles (id) on delete set null,
  arena_xp integer not null default 0 check (arena_xp >= 0),
  streak_days integer not null default 0 check (streak_days >= 0),
  last_active_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_profiles_school_id on public.profiles (school_id);
create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_parent_link_code on public.profiles (parent_link_code);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Learner APS Profiles (7 NSC Subjects)
-- ----------------------------------------------------------------------------
create table if not exists public.learner_aps_profiles (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid unique not null references public.profiles (id) on delete cascade,
  subjects jsonb not null default '[
    {"name": "Mathematics", "mark": 68, "isCompulsory": true},
    {"name": "Physical Sciences", "mark": 64, "isCompulsory": false},
    {"name": "English Home Language", "mark": 74, "isCompulsory": true},
    {"name": "Afrikaans First Additional", "mark": 66, "isCompulsory": true},
    {"name": "Life Orientation", "mark": 82, "isCompulsory": true},
    {"name": "Life Sciences", "mark": 71, "isCompulsory": false},
    {"name": "Accounting", "mark": 69, "isCompulsory": false}
  ]'::jsonb,
  computed_aps integer not null default 32 check (computed_aps between 0 and 49),
  admission_probability integer not null default 72 check (admission_probability between 0 and 100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_learner_aps_learner_id on public.learner_aps_profiles (learner_id);

create trigger trg_learner_aps_updated_at
  before update on public.learner_aps_profiles
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. DBE Past-Paper Questions & Rubrics
-- ----------------------------------------------------------------------------
create table if not exists public.dbe_questions (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  paper_number integer not null check (paper_number in (1, 2)),
  topic text not null,
  year integer not null check (year between 2015 and 2026),
  session text not null check (session in ('November', 'May/June', 'Exemplar')),
  question_number text not null,
  question_markdown text not null,
  diagram_svg text,
  max_marks integer not null check (max_marks > 0),
  rubric_steps jsonb not null default '[]'::jsonb,
  high_yield_weight integer not null default 5 check (high_yield_weight between 1 and 10),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_dbe_questions_subject_paper on public.dbe_questions (subject, paper_number);
create index if not exists idx_dbe_questions_topic on public.dbe_questions (topic);

create trigger trg_dbe_questions_updated_at
  before update on public.dbe_questions
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Ghost AI Evaluations (Rate-limiting & Telemetry)
-- ----------------------------------------------------------------------------
create table if not exists public.ghost_evaluations (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.profiles (id) on delete cascade,
  question_id uuid references public.dbe_questions (id) on delete set null,
  scan_storage_path text,
  step_text text,
  language text not null default 'English',
  verdict text not null check (verdict in ('correct', 'partial', 'incorrect')),
  marks_awarded integer not null check (marks_awarded >= 0),
  max_marks integer not null check (max_marks > 0),
  evaluation_json jsonb not null default '{}'::jsonb,
  duration_ms integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_ghost_evaluations_learner_created
  on public.ghost_evaluations (learner_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 8. Arena Matches (Idempotent via client_event_id)
-- ----------------------------------------------------------------------------
create table if not exists public.arena_matches (
  id uuid primary key default gen_random_uuid(),
  client_event_id text unique not null,
  learner_id uuid not null references public.profiles (id) on delete cascade,
  school_id uuid references public.schools (id) on delete set null,
  subject text not null,
  score integer not null check (score >= 0),
  total_questions integer not null check (total_questions > 0),
  xp_earned integer not null check (xp_earned >= 0),
  duration_seconds integer not null check (duration_seconds >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_arena_matches_learner_subject
  on public.arena_matches (learner_id, subject, created_at desc);
create index if not exists idx_arena_matches_school_id
  on public.arena_matches (school_id);

-- ----------------------------------------------------------------------------
-- 9. PayFast Payment Transactions (Idempotent ITN)
-- ----------------------------------------------------------------------------
create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  pf_payment_id text unique not null,
  learner_id uuid not null references public.profiles (id) on delete cascade,
  tier text not null check (tier in ('pro_monthly', 'pro_annual')),
  amount_zar numeric(10, 2) not null check (amount_zar > 0),
  payment_status text not null,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_payment_transactions_learner
  on public.payment_transactions (learner_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 10. CSI Cohorts (Sponsor-level aggregated telemetry)
-- ----------------------------------------------------------------------------
create table if not exists public.csi_cohorts (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid not null references public.profiles (id) on delete cascade,
  cohort_name text not null,
  school_id uuid not null references public.schools (id) on delete cascade,
  funded_seats integer not null check (funded_seats > 0),
  data_bounty_zar numeric(10, 2) not null default 0 check (data_bounty_zar >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_csi_cohorts_sponsor_school
  on public.csi_cohorts (sponsor_id, school_id);

-- ----------------------------------------------------------------------------
-- 11. Atomic User Provisioning Trigger on auth.users
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_full_name text;
  v_school_id uuid;
  v_degree_id uuid;
begin
  v_role := coalesce(new.raw_user_meta_data->>'role', 'learner');
  if v_role not in ('learner', 'parent', 'csi_sponsor', 'admin') then
    v_role := 'learner';
  end if;

  v_full_name := coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1));

  begin
    v_school_id := nullif(new.raw_user_meta_data->>'school_id', '')::uuid;
  exception when others then
    v_school_id := null;
  end;

  begin
    v_degree_id := nullif(new.raw_user_meta_data->>'target_degree_id', '')::uuid;
  exception when others then
    v_degree_id := null;
  end;

  insert into public.profiles (id, email, full_name, role, school_id, target_degree_id)
  values (new.id, coalesce(new.email, ''), v_full_name, v_role, v_school_id, v_degree_id)
  on conflict (id) do nothing;

  if v_role = 'learner' then
    insert into public.learner_aps_profiles (learner_id)
    values (new.id)
    on conflict (learner_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 12. Atomic Arena Match Submission RPC
-- ----------------------------------------------------------------------------
create or replace function public.submit_arena_match_result(
  p_client_event_id text,
  p_subject text,
  p_score integer,
  p_total_questions integer,
  p_duration_seconds integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_school_id uuid;
  v_xp_earned integer;
  v_last_active date;
  v_streak integer;
  v_today date := (timezone('Africa/Johannesburg', now()))::date;
  v_existing_id uuid;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  -- Idempotency check for offline sync retries
  select id into v_existing_id
  from public.arena_matches
  where client_event_id = p_client_event_id;

  if v_existing_id is not null then
    return jsonb_build_object(
      'status', 'duplicate_ignored',
      'match_id', v_existing_id
    );
  end if;

  select school_id, last_active_date, streak_days
  into v_school_id, v_last_active, v_streak
  from public.profiles
  where id = v_user_id
  for update;

  v_xp_earned := greatest(10, p_score * 25);

  if v_last_active is null then
    v_streak := 1;
  elsif v_last_active = v_today then
    v_streak := greatest(1, v_streak);
  elsif v_last_active = (v_today - interval '1 day')::date then
    v_streak := v_streak + 1;
  else
    v_streak := 1;
  end if;

  insert into public.arena_matches (
    client_event_id, learner_id, school_id, subject, score, total_questions, xp_earned, duration_seconds
  )
  values (
    p_client_event_id, v_user_id, v_school_id, p_subject, p_score, p_total_questions, v_xp_earned, p_duration_seconds
  )
  returning id into v_existing_id;

  update public.profiles
  set
    arena_xp = arena_xp + v_xp_earned,
    streak_days = v_streak,
    last_active_date = v_today
  where id = v_user_id;

  if v_school_id is not null then
    update public.schools
    set arena_points = arena_points + v_xp_earned
    where id = v_school_id;
  end if;

  return jsonb_build_object(
    'status', 'recorded',
    'match_id', v_existing_id,
    'xp_earned', v_xp_earned,
    'streak_days', v_streak
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 13. Row-Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.schools enable row level security;
alter table public.university_degrees enable row level security;
alter table public.profiles enable row level security;
alter table public.learner_aps_profiles enable row level security;
alter table public.dbe_questions enable row level security;
alter table public.ghost_evaluations enable row level security;
alter table public.arena_matches enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.csi_cohorts enable row level security;

-- Public catalog read policies
create policy "Public read schools" on public.schools for select using (true);
create policy "Public read degrees" on public.university_degrees for select using (true);
create policy "Public read questions" on public.dbe_questions for select using (true);

-- Admin write policies for curriculum & catalog
create policy "Admin manage questions" on public.dbe_questions
  for all using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Admin manage degrees" on public.university_degrees
  for all using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- Profiles policies
create policy "Users read own profile" on public.profiles
  for select using (
    id = auth.uid()
    or id = (select linked_learner_id from public.profiles p where p.id = auth.uid() and p.role = 'parent')
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Users update own profile" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

-- Learner APS policies (learner + linked parent + admin)
create policy "Learner or linked parent read APS" on public.learner_aps_profiles
  for select using (
    learner_id = auth.uid()
    or learner_id = (select linked_learner_id from public.profiles p where p.id = auth.uid() and p.role = 'parent')
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Learner update own APS" on public.learner_aps_profiles
  for update using (learner_id = auth.uid())
  with check (learner_id = auth.uid());

-- Ghost evaluations policies
create policy "Learner read own ghost evaluations" on public.ghost_evaluations
  for select using (
    learner_id = auth.uid()
    or learner_id = (select linked_learner_id from public.profiles p where p.id = auth.uid() and p.role = 'parent')
  );

create policy "Learner insert own ghost evaluations" on public.ghost_evaluations
  for insert with check (learner_id = auth.uid());

-- Arena matches policies
create policy "Learner read own arena matches" on public.arena_matches
  for select using (
    learner_id = auth.uid()
    or learner_id = (select linked_learner_id from public.profiles p where p.id = auth.uid() and p.role = 'parent')
  );

-- Payment transactions
create policy "Learner read own payments" on public.payment_transactions
  for select using (learner_id = auth.uid());

-- CSI Cohorts (sponsor reads own cohorts only, zero learner PII)
create policy "Sponsor read own cohorts" on public.csi_cohorts
  for select using (
    sponsor_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );
