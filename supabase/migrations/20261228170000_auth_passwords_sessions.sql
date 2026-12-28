-- Login: contraseñas y sesiones, manejadas por la API en Rust.

-- Hash Argon2id. null = la cuenta existe pero todavía no puede entrar.
alter table public.users
  add column password_hash text check (password_hash like '$argon2id$%');

create table public.sessions (
  -- SHA-256 del token: si alguien lee esta tabla, no puede entrar con ella.
  token_hash bytea primary key check (octet_length(token_hash) = 32),
  user_id uuid not null references public.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null check (expires_at > created_at)
);
create index on public.sessions (user_id);

-- Sin políticas: solo la API puede leerla.
alter table public.sessions enable row level security;
