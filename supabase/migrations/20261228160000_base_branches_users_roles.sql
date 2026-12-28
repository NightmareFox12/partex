-- Base de Partex: sucursales, depósitos, usuarios, roles y permisos.
-- Una empresa por instalación, por eso no hay company_id.

-- Las tablas nuevas nacen cerradas para la API pública de Supabase.
-- En un Postgres normal (VPS) esos roles no existen y esto se omite.
do $$
begin
  if exists (select from pg_roles where rolname = 'anon')
     and exists (select from pg_roles where rolname = 'authenticated') then
    alter default privileges in schema public
      revoke all on tables from anon, authenticated;
    alter default privileges in schema public
      revoke all on sequences from anon, authenticated;
    alter default privileges in schema public
      revoke all on functions from anon, authenticated;
  end if;
end $$;

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end $$;

-- Sucursales y depósitos ------------------------------------------------

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9-]{2,10}$'),
  name text not null unique check (btrim(name) <> ''),
  address text,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.warehouses (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete restrict,
  name text not null check (btrim(name) <> ''),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (branch_id, name)
);

-- Usuarios --------------------------------------------------------------
-- Solo el perfil: falta decidir si el login lo maneja Rust o Supabase Auth.
-- Los usuarios se desactivan, no se borran, para conservar la auditoría.

create table public.users (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (btrim(full_name) <> ''),
  email text not null check (email = lower(email) and email like '%_@_%'),
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (email)
);

-- Roles y permisos ------------------------------------------------------

create table public.permissions (
  key text primary key check (key ~ '^[a-z_]+\.[a-z_]+$'),
  description text not null
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (btrim(name) <> ''),
  description text,
  -- Preset ("emerald") o hex ("#059669"); null usa el color del theme.
  theme_color text check (theme_color ~ '^(#[0-9a-f]{6}|[a-z]+)$'),
  -- Los del sistema no se deben borrar desde la app.
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_key text not null
    references public.permissions (key) on update cascade on delete cascade,
  primary key (role_id, permission_key)
);
create index on public.role_permissions (permission_key);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete restrict,
  -- null = el rol vale en todas las sucursales.
  branch_id uuid references public.branches (id) on delete restrict,
  created_at timestamptz not null default now(),
  unique nulls not distinct (user_id, role_id, branch_id)
);
create index on public.user_roles (role_id);
create index on public.user_roles (branch_id);

create trigger set_updated_at before update on public.branches
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.warehouses
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.users
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.roles
  for each row execute function public.set_updated_at();

-- RLS sin políticas: nadie entra por la API pública hasta definirlas.
alter table public.branches enable row level security;
alter table public.warehouses enable row level security;
alter table public.users enable row level security;
alter table public.permissions enable row level security;
alter table public.roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;

-- Datos iniciales -------------------------------------------------------

insert into public.permissions (key, description) values
  ('dashboard.view', 'Ver el panel'),
  ('branches.view', 'Ver sucursales y depósitos'),
  ('branches.manage', 'Crear y editar sucursales y depósitos'),
  ('users.view', 'Ver usuarios'),
  ('users.manage', 'Crear, editar y desactivar usuarios'),
  ('roles.manage', 'Crear, clonar y editar roles'),
  ('parts.view', 'Ver repuestos y precios'),
  ('parts.view_cost', 'Ver costos y márgenes'),
  ('parts.manage', 'Crear y editar repuestos'),
  ('inventory.view', 'Ver existencias'),
  ('inventory.adjust', 'Ajustar existencias'),
  ('inventory.transfer', 'Trasladar entre depósitos y sucursales'),
  ('sales.view', 'Ver ventas'),
  ('sales.create', 'Cobrar ventas'),
  ('sales.void', 'Anular ventas'),
  ('sales.discount', 'Aplicar descuentos'),
  ('cash.close', 'Cerrar caja'),
  ('reservations.view', 'Ver reservas'),
  ('reservations.manage', 'Confirmar y cancelar reservas'),
  ('rates.manage', 'Cambiar la tasa manualmente');

insert into public.roles (name, description, is_system) values
  ('Admin', 'Acceso completo a todas las sucursales', true),
  ('Cajero', 'Cobros, tickets y cierre de caja', false),
  ('Almacenista', 'Recepción, conteos y traslados', false),
  ('Mostrador', 'Consulta de piezas y reservas', false);

insert into public.role_permissions (role_id, permission_key)
select r.id, p.key
from public.roles r
join public.permissions p on
  r.name = 'Admin'
  or (r.name = 'Cajero' and p.key in (
    'parts.view', 'inventory.view', 'sales.view', 'sales.create',
    'cash.close', 'reservations.view'))
  or (r.name = 'Almacenista' and p.key in (
    'parts.view', 'inventory.view', 'inventory.adjust',
    'inventory.transfer', 'reservations.view'))
  or (r.name = 'Mostrador' and p.key in (
    'parts.view', 'inventory.view', 'reservations.view',
    'reservations.manage'));
