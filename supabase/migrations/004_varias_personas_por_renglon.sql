-- Varias personas en un mismo renglón: la primera sigue en sus columnas y las demás
-- van en otras_personas, como [{ "nombre", "apellido_paterno", "apellido_materno" }].
-- No borra ni modifica registros existentes. Se puede ejecutar más de una vez.

alter table public.miembros add column if not exists otras_personas jsonb not null default '[]'::jsonb;

alter table public.miembros drop constraint if exists miembros_otras_personas_check;
alter table public.miembros add constraint miembros_otras_personas_check
  check (jsonb_typeof(otras_personas) = 'array');
