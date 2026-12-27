-- ครูลงมือ: Supabase / PostgreSQL schema (9 core tables), mirrors src/types.ts
-- Phase 2: implement SupabaseRepository (same DataRepository interface in src/services/dataService.ts)

create table users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  name text not null,
  school_name text,
  role text not null default 'teacher' check (role in ('teacher','creator','admin')),
  target_grades smallint[] not null default '{}',
  target_subjects text[] not null default '{}',
  free_coins_balance int not null default 0 check (free_coins_balance >= 0),
  paid_coins_balance int not null default 0 check (paid_coins_balance >= 0),
  created_at timestamptz not null default now()
);

create table activities (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references users(id),
  title text not null,
  description text not null,
  category_type text not null check (category_type in ('worksheet','media','handson')),
  price_paid_coins int not null default 0 check (price_paid_coins = 0 or price_paid_coins >= 15),
  allow_free_coins boolean not null default false,
  price_free_coins int check (price_free_coins is null or price_free_coins <= 60),
  is_multigrade boolean not null default false,
  grade_levels smallint[] not null default '{}',
  subjects text[] not null default '{}',
  local_materials text[] not null default '{}',
  status text not null default 'draft' check (status in ('published','draft','archived','hidden')),
  created_at timestamptz not null default now(),
  -- free coins are never allowed above 40 paid coins
  constraint free_coin_rule check (not allow_free_coins or (price_paid_coins between 15 and 40 and price_free_coins = least(60, ceil(price_paid_coins / 3.0)::int * 5)))
);

create table activity_files (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references activities(id) on delete cascade,
  file_type text not null check (file_type in ('pdf','ppt','image','video','canva')),
  file_url text,
  preview_url text,
  canva_link text,
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table weekly_missions (
  id uuid primary key default gen_random_uuid(),
  week_id text not null,               -- e.g. 2026-W50 (Asia/Bangkok ISO week)
  title text not null,
  description text,
  reward_free_coins smallint not null check (reward_free_coins between 1 and 5),
  target_count smallint not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on weekly_missions (week_id);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  activity_id uuid not null references activities(id) on delete cascade,
  mission_id uuid references weekly_missions(id),
  week_id text not null,
  rating smallint not null check (rating between 1 and 5),
  checklist_data jsonb not null default '{}',
  observation_note text not null,
  image_evidence_urls text[] not null default '{}',
  photo_hash text,
  status text not null default 'visible' check (status in ('visible','hidden','flagged')),
  created_at timestamptz not null default now(),
  unique (user_id, activity_id, week_id)
);

create table user_library (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  activity_id uuid not null references activities(id),
  access_type text not null check (access_type in ('free','paid_coins','free_coins')),
  unlocked_at timestamptz not null default now(),
  unique (user_id, activity_id)
);

create table coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  coin_type text not null check (coin_type in ('free','paid')),
  transaction_type text not null,
  amount int not null,
  balance_after int not null,
  reference_id text,
  created_at timestamptz not null default now()
);
create index on coin_transactions (user_id, created_at desc);

create table qa_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references users(id),
  parent_id uuid references qa_posts(id) on delete cascade,
  category text not null check (category in ('multigrade','local_material','recommend','support')),
  title text,
  body_text text not null,
  upvotes_count int not null default 0,
  is_best_answer boolean not null default false,
  created_at timestamptz not null default now()
);

create table payout_requests (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references users(id),
  coin_amount int not null check (coin_amount >= 100),
  cash_amount numeric(12,2) not null,
  fee_amount numeric(12,2) not null,
  bank_account_details jsonb not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Extension tables used by the UI (notifications, follows, bookmarks, reports, qa_votes,
-- mission_claims, mission_events) are defined in src/types.ts and can be added the same way.
-- Coin movements (unlock / claim / refund / payout) should run as Postgres functions (RPC)
-- inside one transaction, with Row Level Security enabled on every table.
