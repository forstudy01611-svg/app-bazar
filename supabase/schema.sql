-- App Bazar Supabase PostgreSQL Schema & Row Level Security
-- Run this script once in your Supabase Dashboard -> SQL Editor

create table if not exists public.categories (
  id text primary key,
  slug text not null unique,
  name text not null,
  description text not null default '',
  icon_key text not null default 'globe',
  display_order integer not null default 0
);

create table if not exists public.software (
  id text primary key,
  name text not null,
  category_id text not null references public.categories(id) on delete cascade,
  version text not null default 'Latest',
  architecture text not null default '64-bit',
  size text not null default 'Varies',
  platforms text[] not null default '{}',
  is_new boolean not null default false,
  short_description text not null default '',
  description text not null default '',
  system_requirements text not null default '',
  official_url text not null,
  direct_download_url text default '',
  platform_download_urls jsonb not null default '{}'::jsonb,
  icon_url text not null default '',
  developer text not null default '',
  license text not null default 'Free',
  tags text[] not null default '{}',
  download_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- Safe column upgrade if software table already existed
alter table public.software
  add column if not exists platform_download_urls jsonb not null default '{}'::jsonb;

create table if not exists public.content_entries (
  id text primary key,
  type text not null check (type in ('ebook', 'course', 'blog', 'about')),
  title text not null,
  summary text not null default '',
  body text not null default '',
  author text not null default 'App Bazar',
  published_at timestamptz not null default now(),
  external_url text default '',
  cover_url text default '',
  meta_label text default ''
);

create table if not exists public.site_settings (
  id text primary key default 'main',
  brand_name text not null default 'App Bazar',
  logo_url text not null default '',
  hero_title text not null default 'Find your next download',
  hero_subtitle text not null default 'Explore free software and apps',
  hero_banner_url text not null default '',
  footer_about text not null default '',
  advertise_text text not null default '',
  copyright_text text not null default '',
  social_links jsonb not null default '{}'::jsonb,
  chatbot_welcome text not null default 'স্বাগতম! আপনার কোন ধরনের সফটওয়্যার প্রয়োজন?',
  chatbot_enabled boolean not null default true
);

create table if not exists public.contact_messages (
  id text primary key,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  status text not null default 'unread' check (status in ('unread', 'read', 'replied')),
  created_at timestamptz not null default now()
);

create table if not exists public.software_requests (
  id text primary key,
  user_id text not null,
  user_name text not null,
  software_name text not null,
  platform text not null,
  official_url text default '',
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now()
);

create table if not exists public.download_logs (
  id text primary key,
  user_id text not null default 'visitor',
  software_id text not null references public.software(id) on delete cascade,
  software_name text not null,
  platform text not null default 'Windows',
  downloaded_at timestamptz not null default now()
);

create table if not exists public.admin_notifications (
  id text primary key,
  app_name text not null,
  user_query text not null default '',
  platform text not null default 'Cross-Platform',
  status text not null default 'unread' check (status in ('unread', 'resolved')),
  created_at timestamptz not null default now()
);

create table if not exists public.app_users (
  id text primary key,
  name text not null default '',
  email text not null default '',
  login_id text not null default '',
  role text not null default 'customer' check (role in ('admin', 'customer')),
  blocked boolean not null default false,
  favourites text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Helpful query indexes
create index if not exists idx_software_category_id on public.software(category_id);
create index if not exists idx_software_requests_user_id on public.software_requests(user_id);
create index if not exists idx_download_logs_software_id on public.download_logs(software_id);
create index if not exists idx_contact_messages_created_at on public.contact_messages(created_at desc);

-- Enable Row Level Security
alter table public.categories enable row level security;
alter table public.software enable row level security;
alter table public.content_entries enable row level security;
alter table public.site_settings enable row level security;
alter table public.contact_messages enable row level security;
alter table public.software_requests enable row level security;
alter table public.download_logs enable row level security;
alter table public.admin_notifications enable row level security;
alter table public.app_users enable row level security;

-- Public read access for directory catalog tables
drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories" on public.categories for select using (true);

drop policy if exists "Public read software" on public.software;
create policy "Public read software" on public.software for select using (true);

drop policy if exists "Public read content" on public.content_entries;
create policy "Public read content" on public.content_entries for select using (true);

drop policy if exists "Public read settings" on public.site_settings;
create policy "Public read settings" on public.site_settings for select using (true);

-- Grant schema & table permissions for Supabase API roles
grant usage on schema public to anon, authenticated, service_role;
grant select on public.categories, public.software, public.content_entries, public.site_settings to anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
