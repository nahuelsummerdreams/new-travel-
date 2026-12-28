-- NEW TRAVEL · esquema base (multiempresa)
create schema if not exists private;

create type public.user_role as enum ('admin','receptionist');
create type public.currency_code as enum ('ARS','USD');
create type public.package_status as enum ('draft','active','archived');
-- "Completo" no es un estado: se deriva de los cupos, para no confundirlo con "confirmado".
create type public.trip_status as enum ('draft','preparing','confirmed','in_progress','finished','cancelled');
create type public.reservation_status as enum ('pending','reserved','confirmed','cancelled','finished');
create type public.payment_method as enum ('cash','transfer','card','other');
create type public.payment_kind as enum ('deposit','installment');
create type public.document_type as enum ('dni','passport','authorization','other');
create type public.document_status as enum ('complete','pending','expired','missing');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  whatsapp_number text check (whatsapp_number ~ '^[0-9]{8,15}$'),
  timezone text not null default 'America/Argentina/Buenos_Aires',
  receipt_counter bigint not null default 0,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id),
  full_name text not null check (btrim(full_name) <> ''),
  email text not null,
  role public.user_role not null default 'receptionist',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, id)
);

create table public.passengers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  first_name text not null check (btrim(first_name) <> ''),
  last_name text not null check (btrim(last_name) <> ''),
  dni text not null check (dni ~ '^[A-Z0-9]{6,15}$'),
  birth_date date,
  nationality text,
  phone text,
  email text,
  address text,
  city text,
  emergency_contact_name text,
  emergency_contact_phone text,
  notes text,
  archived_at timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, dni)
);
create index passengers_name_idx on public.passengers (organization_id, last_name, first_name);

create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  name text not null check (btrim(name) <> ''),
  country text,
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, name)
);

create table public.packages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  destination_id uuid not null,
  name text not null check (btrim(name) <> ''),
  description text,
  photo_paths text[] not null default '{}',
  transport text,
  hotel text,
  meal_plan text,
  included text[] not null default '{}',
  excluded text[] not null default '{}',
  duration_days int check (duration_days > 0),
  reference_price numeric(14,2) check (reference_price >= 0),
  currency public.currency_code not null default 'ARS',
  terms text,
  notes text,
  status public.package_status not null default 'draft',
  published boolean not null default false,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, destination_id) references public.destinations (organization_id, id),
  check (not published or status = 'active')
);
create index packages_destination_idx on public.packages (organization_id, destination_id);

-- Las observaciones internas de un paquete/salida nunca se publican.
create table public.trips (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  package_id uuid not null,
  name text not null check (btrim(name) <> ''),
  departure_date date not null,
  return_date date not null,
  departure_time time,
  return_time time,
  meeting_point text,
  transport text,
  hotel text,
  capacity int not null check (capacity > 0),
  price_per_passenger numeric(14,2) not null check (price_per_passenger >= 0),
  currency public.currency_code not null default 'ARS',
  status public.trip_status not null default 'draft',
  published boolean not null default false,
  coordinator text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, package_id) references public.packages (organization_id, id),
  check (return_date >= departure_date),
  check (not published or status not in ('draft','cancelled'))
);
create index trips_dates_idx on public.trips (organization_id, departure_date, return_date);
create index trips_package_idx on public.trips (organization_id, package_id);

create table public.trip_itinerary (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  trip_id uuid not null,
  activity_date date not null,
  activity_time time,
  title text not null check (btrim(title) <> ''),
  location text,
  description text,
  notes text,
  foreign key (organization_id, trip_id) references public.trips (organization_id, id) on delete cascade
);
create index itinerary_trip_idx on public.trip_itinerary (trip_id, activity_date, activity_time);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  trip_id uuid not null,
  holder_passenger_id uuid not null,
  total_price numeric(14,2) not null check (total_price >= 0),
  currency public.currency_code not null,
  status public.reservation_status not null default 'pending',
  notes text,
  reserved_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, trip_id) references public.trips (organization_id, id),
  foreign key (organization_id, holder_passenger_id) references public.passengers (organization_id, id)
);
create index reservations_trip_idx on public.reservations (organization_id, trip_id);

create table public.reservation_passengers (
  organization_id uuid not null references public.organizations(id),
  reservation_id uuid not null,
  passenger_id uuid not null,
  primary key (reservation_id, passenger_id),
  foreign key (organization_id, reservation_id) references public.reservations (organization_id, id) on delete cascade,
  foreign key (organization_id, passenger_id) references public.passengers (organization_id, id)
);
create index reservation_passengers_passenger_idx on public.reservation_passengers (passenger_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  reservation_id uuid not null,
  amount numeric(14,2) not null check (amount > 0),
  currency public.currency_code not null,
  kind public.payment_kind not null default 'installment',
  method public.payment_method not null,
  paid_on date not null,
  notes text,
  receipt_number bigint not null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  voided_by uuid,
  void_reason text,
  unique (organization_id, receipt_number),
  foreign key (organization_id, reservation_id) references public.reservations (organization_id, id),
  check ((voided_at is null) = (void_reason is null))
);
create index payments_reservation_idx on public.payments (reservation_id);
create index payments_date_idx on public.payments (organization_id, paid_on);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  trip_id uuid not null,
  room_number text not null,
  capacity int not null check (capacity between 1 and 20),
  unique (organization_id, id),
  unique (trip_id, id),
  unique (trip_id, room_number),
  foreign key (organization_id, trip_id) references public.trips (organization_id, id) on delete cascade
);

create table public.room_assignments (
  organization_id uuid not null references public.organizations(id),
  trip_id uuid not null,
  room_id uuid not null,
  passenger_id uuid not null,
  primary key (trip_id, passenger_id),
  foreign key (trip_id, room_id) references public.rooms (trip_id, id) on delete cascade,
  foreign key (organization_id, room_id) references public.rooms (organization_id, id) on delete cascade,
  foreign key (organization_id, passenger_id) references public.passengers (organization_id, id)
);
create index room_assignments_room_idx on public.room_assignments (room_id);

create table public.passenger_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  passenger_id uuid not null,
  doc_type public.document_type not null,
  status public.document_status not null default 'pending',
  storage_path text,
  expires_on date,
  notes text,
  uploaded_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (organization_id, passenger_id) references public.passengers (organization_id, id),
  check (storage_path is null or storage_path like organization_id::text || '/%')
);
create index documents_passenger_idx on public.passenger_documents (organization_id, passenger_id);

create table public.passenger_list_versions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  trip_id uuid not null,
  version int not null,
  snapshot jsonb not null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (trip_id, version),
  foreign key (organization_id, trip_id) references public.trips (organization_id, id)
);

create table public.website_content (
  organization_id uuid not null references public.organizations(id),
  key text not null,
  content jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (organization_id, key)
);

create table public.users_activity (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  user_id uuid,
  action text not null check (action in ('insert','update','delete')),
  table_name text not null,
  record_id text,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz not null default now()
);
create index activity_recent_idx on public.users_activity (organization_id, created_at desc);
