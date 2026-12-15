-- Formularios KYC de cada usuario.
-- `contenido` guarda el formulario completo tal como lo define el modelo de
-- datos (src/lib/template/schema.ts); las otras columnas copian datos de él
-- para ordenar y listar sin abrir el JSON.

create table if not exists public.formularios (
  id uuid primary key,
  usuario_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  titulo text not null,
  tipo_persona text not null check (tipo_persona in ('natural', 'juridica')),
  contenido jsonb not null,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null
);

create index if not exists formularios_usuario_actualizado
  on public.formularios (usuario_id, actualizado_en desc);

-- Seguridad por filas: cada usuario ve y cambia solo sus formularios.
-- La anon key es pública; sin estas reglas cualquiera podría leerlo todo.
-- (drop ... if exists: el archivo se puede volver a ejecutar sin errores.)
alter table public.formularios enable row level security;

drop policy if exists "Ver mis formularios" on public.formularios;
create policy "Ver mis formularios"
  on public.formularios for select to authenticated
  using ((select auth.uid()) = usuario_id);

drop policy if exists "Crear mis formularios" on public.formularios;
create policy "Crear mis formularios"
  on public.formularios for insert to authenticated
  with check ((select auth.uid()) = usuario_id);

drop policy if exists "Cambiar mis formularios" on public.formularios;
create policy "Cambiar mis formularios"
  on public.formularios for update to authenticated
  using ((select auth.uid()) = usuario_id)
  with check ((select auth.uid()) = usuario_id);

drop policy if exists "Eliminar mis formularios" on public.formularios;
create policy "Eliminar mis formularios"
  on public.formularios for delete to authenticated
  using ((select auth.uid()) = usuario_id);
