# Varias personas por renglón — plan de implementación

**Goal:** que un renglón del padrón admita una o más personas, fáciles de capturar y editar.
**Architecture:** la primera persona sigue en sus columnas; las demás van en `otras_personas` (jsonb). La lógica de nombres vive en `src/lib/text.ts`; formulario, lista y PDF la consumen.
**Tech Stack:** React 19, TypeScript, Supabase, jsPDF; pruebas con `node --test` (sin dependencias nuevas).
**Spec:** `docs/superpowers/specs/2026-12-28-varias-personas-por-renglon-design.md`

## Global Constraints
- Sin columnas nuevas en la tabla ni en el PDF; separador " / ".
- No se modifican registros existentes; la migración la ejecuta el usuario antes de publicar.

## Review Focus
- Registro sin `otras_personas` (migración pendiente): se muestra como una sola persona.
- Agregar a un renglón a alguien que ya está en él: no se duplica.
- Cancelar "Agregar a este renglón": lo capturado sigue en el formulario.
- Editar sin cambiar el domicilio: no vuelve a pedir confirmación.
- Nombres largos en el PDF: pasan a otra línea, no se cortan.

## Tareas
- [x] **1. Datos y lógica** — `src/types.ts` (`Persona`, `Miembro.otras_personas: Persona[]`), `src/lib/text.ts` (`personasDe(m): Persona[]`, `nombresCompletos(m): string`, `agregarPersonas(m, nuevas): Persona[]`), `004_varias_personas_por_renglon.sql`, `schema.sql`. Prueba: `tests/text.test.ts`.
- [x] **2. PDF** — `src/lib/pdf.ts` une a las personas con " / " en el orden elegido. Prueba: `tests/pdf.test.ts`.
- [x] **3. Formulario y panel** — `MiembroForm` con lista de personas (agregar, quitar, poner primero) y aviso con "Agregar a este renglón"; `Panel` abre la edición con las personas añadidas y vacía la captura solo al guardar.
- [x] **4. Lista y eliminar** — una línea por persona, búsqueda por cualquiera, confirmación con todos los nombres.
- [x] **5. Verificación** — `npm test`, `npm run lint`, `npm run build` y recorrido en navegador con datos simulados, sin tocar la base real.
