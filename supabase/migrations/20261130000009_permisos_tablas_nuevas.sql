-- =====================================================================
-- Sistema inmobiliario · Migración 9: permisos explícitos en tablas nuevas
-- Supabase da por defecto permisos a anon sobre las tablas nuevas; el RLS
-- ya las protegía, pero aquí se deja el mínimo necesario de forma explícita.
-- =====================================================================
revoke all on public.solicitud_contacto from anon;
revoke all on public.oferta_especial from anon;
grant select on public.oferta_especial to anon;
