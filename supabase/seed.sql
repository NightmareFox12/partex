-- Cuentas de prueba de CUENTAS.md, solo para la base local.
-- Se cargan al crear la base y con `npx supabase db reset`.
insert into public.users (email, full_name, password_hash) values
  ('admin@partex.test', 'Admin Partex',
   '$argon2id$v=19$m=19456,t=2,p=1$U8Utsksoi0/pvpJl0uHn5Q$rq1TSvQ056gJVbZn6b9jxAp0fVG9Duo61QKUtLZdJ6o'),
  ('cajero@partex.test', 'Cajero Partex',
   '$argon2id$v=19$m=19456,t=2,p=1$d9X5h4M9UQ3vSjVWzbcudg$61P04wXoxwBWiJne8G/rAX6QEKAgtpzY1xdxuJW1Nsc'),
  ('almacen@partex.test', 'Almacenista Partex',
   '$argon2id$v=19$m=19456,t=2,p=1$j+qAW6uF5me4e7C8xR/mbw$WAjITQTHxV2MYYChuo6eWeUWrK5itnmP1q1apXxipQU'),
  ('mostrador@partex.test', 'Mostrador Partex',
   '$argon2id$v=19$m=19456,t=2,p=1$HMTbXh1/PRD7kH4kvRDw5g$ELGpmiU09sILOAKhQWFVEGZyMhq2zzw5fiw+9VgoeUM');

insert into public.user_roles (user_id, role_id)
select u.id, r.id
from (values
  ('admin@partex.test', 'Admin'),
  ('cajero@partex.test', 'Cajero'),
  ('almacen@partex.test', 'Almacenista'),
  ('mostrador@partex.test', 'Mostrador')
) as account (email, role)
join public.users u on u.email = account.email
join public.roles r on r.name = account.role;
