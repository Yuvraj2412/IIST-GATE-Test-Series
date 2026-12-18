-- =====================================================================
-- IGTS Admin & Webhooks Migration
-- Run this once in: Supabase Dashboard → SQL Editor → New query → Run
-- =====================================================================

-- 1. Lecture watch tracking per participant
create table if not exists public.lecture_views (
  id                uuid primary key default gen_random_uuid(),
  "userId"          uuid not null references public.users(id) on delete cascade,
  "lectureId"       text not null,
  "lectureTitle"    text not null,
  branch            text not null check (branch in ('ECE', 'Aerospace', 'Mechanical')),
  "moduleName"      text not null default '',
  "durationSeconds" int not null default 0 check ("durationSeconds" >= 0),
  "watchedSeconds"  int not null default 0 check ("watchedSeconds" >= 0),
  "progressPercent" numeric not null default 0 check ("progressPercent" between 0 and 100),
  completed         boolean not null default false,
  "lastWatchedAt"   timestamptz not null default now(),
  "createdAt"       timestamptz not null default now(),
  "updatedAt"       timestamptz not null default now(),
  unique ("userId", "lectureId")
);
create index if not exists lecture_views_user_idx on public.lecture_views ("userId");
create index if not exists lecture_views_branch_recent_idx on public.lecture_views (branch, "lastWatchedAt" desc);

-- 2. Outgoing webhook endpoints (DHANAK website, DHANAK merch, custom integrations)
create table if not exists public.webhook_endpoints (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  target            text not null check (target in ('dhanak_website', 'dhanak_merch', 'custom')),
  url               text not null,
  secret            text not null default '',
  events            text[] not null default '{}',
  enabled           boolean not null default true,
  "lastStatus"      int,
  "lastTriggeredAt" timestamptz,
  "createdAt"       timestamptz not null default now(),
  "updatedAt"       timestamptz not null default now()
);
create index if not exists webhook_endpoints_enabled_idx on public.webhook_endpoints (enabled) where enabled = true;

-- 3. Outgoing webhook delivery logs
create table if not exists public.webhook_deliveries (
  id               uuid primary key default gen_random_uuid(),
  "endpointId"     uuid not null references public.webhook_endpoints(id) on delete cascade,
  event            text not null,
  payload          jsonb not null default '{}'::jsonb,
  "responseStatus" int,
  "responseBody"   text,
  success          boolean not null default false,
  "durationMs"     int,
  "createdAt"      timestamptz not null default now()
);
create index if not exists webhook_deliveries_endpoint_idx on public.webhook_deliveries ("endpointId", "createdAt" desc);

-- 4. Contact Us support enquiry log
create table if not exists public.support_queries (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text not null,
  message     text not null,
  "routedTo"  text not null default '',
  "createdAt" timestamptz not null default now()
);
create index if not exists support_queries_created_idx on public.support_queries ("createdAt" desc);

-- Updated-at triggers (uses existing set_updated_at() function)
do $$
declare t text;
begin
  foreach t in array array['lecture_views','webhook_endpoints']
  loop
    execute format('drop trigger if exists trg_%1$s_updated_at on public.%1$I', t);
    execute format('create trigger trg_%1$s_updated_at before update on public.%1$I
                    for each row execute function set_updated_at()', t);
  end loop;
end $$;

-- Row Level Security: deny all direct anon/authenticated access (server-only via secret key)
alter table public.lecture_views      enable row level security;
alter table public.webhook_endpoints  enable row level security;
alter table public.webhook_deliveries enable row level security;
alter table public.support_queries    enable row level security;
