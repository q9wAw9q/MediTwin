-- MediTwin schema. Stores learning activity only: no medical records, symptoms or diagnoses.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 60),
  email text not null default '',
  created_at timestamptz not null default now()
);
create table public.organs (
  id text primary key check (id ~ '^[a-z-]{2,40}$'),
  name text not null, description text not null, body_system text not null,
  functions jsonb not null default '[]', educational_facts jsonb not null default '[]', model_reference text not null
);
create table public.lessons (
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
  title text not null, category text not null,
  difficulty text not null check (difficulty in ('Beginner', 'Intermediate', 'Advanced')),
  content jsonb not null, estimated_duration int not null check (estimated_duration between 1 and 120)
);
create table public.user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id text not null references public.lessons (id) on delete cascade,
  completion_status text not null default 'completed' check (completion_status in ('started', 'completed')),
  completed_at timestamptz,
  unique (user_id, lesson_id), check (completion_status <> 'completed' or completed_at is not null)
);
create table public.organ_views (
  user_id uuid not null references public.profiles (id) on delete cascade,
  organ_id text not null references public.organs (id) on delete cascade,
  first_viewed_at timestamptz not null default now(), primary key (user_id, organ_id)
);
create table public.quiz_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  quiz_id text not null check (char_length(quiz_id) <= 80),
  score int not null check (score >= 0), total int not null check (total between 1 and 50),
  created_at timestamptz not null default now(), check (score <= total)
);
create table public.simulations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  input_parameters jsonb not null check (jsonb_typeof(input_parameters) = 'object' and pg_column_size(input_parameters) < 4096),
  educational_results jsonb not null check (jsonb_typeof(educational_results) = 'object' and pg_column_size(educational_results) < 4096),
  created_at timestamptz not null default now()
);
create table public.favourites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  organ_id text references public.organs (id) on delete cascade,
  lesson_id text references public.lessons (id) on delete cascade,
  check (num_nonnulls(organ_id, lesson_id) = 1), unique (user_id, organ_id), unique (user_id, lesson_id)
);
create table public.activity_days (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null, xp int not null default 0 check (xp >= 0), seconds int not null default 0 check (seconds between 0 and 86400),
  primary key (user_id, day)
);
create index quiz_results_user on public.quiz_results (user_id, created_at desc);
create index simulations_user on public.simulations (user_id, created_at desc);

-- A profile row is created with each account.
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name, email)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'name', ''), 60), coalesce(new.email, ''));
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Row level security: library content is readable by everyone, personal rows only by their owner.
do $$ declare t text; begin
  foreach t in array array['organs', 'lessons'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "read library" on public.%I for select to anon, authenticated using (true)', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
  end loop;
  foreach t in array array['user_progress', 'organ_views', 'quiz_results', 'simulations', 'favourites', 'activity_days'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
alter table public.profiles enable row level security;
create policy "read own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "rename self" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name) on public.profiles to authenticated;
