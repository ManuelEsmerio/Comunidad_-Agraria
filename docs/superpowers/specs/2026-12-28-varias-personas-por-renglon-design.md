# Varias personas en un mismo renglón

## Intención
Dos o más personas pueden compartir domicilio. El cliente quiere sus nombres en un mismo renglón del padrón, y que capturarlos y editarlos sea fácil.

## Objetivos
- Un renglón admite una o más personas, cada una con nombre, apellido paterno y apellido materno (opcional).
- Domicilio, teléfono, número de tomas y casillas de meses son uno por renglón.
- Mismo formulario para capturar y editar.

## No objetivos
- Juntar automáticamente renglones existentes: pueden pagar tomas distintas.
- Teléfono o tomas por persona; columnas nuevas en la tabla o el PDF.

## Enfoques considerados
- **A. Personas adicionales dentro del mismo registro (elegido por el usuario)**: apellidos separados, datos actuales intactos, un solo campo nuevo.
- B. Escribir ambos nombres en el campo "Nombre": sin cambios, pero rompe el orden por apellido y la edición.
- C. Tablas separadas de domicilios y personas: lo más completo, pero obliga a migrar todo y rehacer la aplicación.

## Comportamiento
- **Formulario**: "+ Agregar otra persona" añade una fila de nombre y apellidos. Cada adicional se puede quitar (✕) o pasar a primer lugar. Nombre y apellido paterno son obligatorios para cada persona.
- **Domicilio con número ya registrado, al capturar**: se muestra quién está ahí y dos salidas:
  - "Agregar a este renglón": abre la edición del renglón existente con las personas escritas ya añadidas, para revisar y guardar. Se conservan su domicilio, teléfono y tomas. Si hay varios renglones con ese domicilio, se elige cuál. La captura solo se vacía después de guardar.
  - "Guardar aparte": crea otro renglón, para lotes con tomas separadas.
- **Mismo caso, al editar**: el aviso actual, sin opción de juntar.
- **Calles sin número**: no generan aviso, como hoy.
- **Lista**: cada persona en su propia línea dentro del mismo renglón, en computadora y celular. El buscador encuentra por cualquiera.
- **Eliminar**: borra el renglón completo; la confirmación muestra todos los nombres.
- **PDF**: nombres separados por " / ", cada uno en el orden de apellidos elegido. La posición alfabética la da la primera persona. Si no cabe, usa dos líneas. El resto del formato no cambia.
- **Tomas vacías**: se permiten si alguna persona del renglón aparece en otro renglón (extensión de la regla actual).
- **Contador "Miembros"**: sigue contando renglones, como hoy.

## Decisiones técnicas (llamadas del builder)
- Columna `otras_personas jsonb not null default '[]'` en `public.miembros`, con check de que sea un arreglo. La primera persona sigue en las columnas actuales.
- Migración `004`, repetible y sin modificar datos existentes; también se actualiza `schema.sql`. La ejecuta el usuario en Supabase **antes** de publicar la nueva versión. Los permisos y RLS actuales ya cubren la columna.

## Restricciones
- Mantener las reglas del padrón: domicilio y teléfono opcionales, tomas solo en la primera fila de cada nombre, tabla igual al papel.

## A criterio de quien construye
- Estilo visual dentro del diseño actual, y cómo probar la lógica (el proyecto aún no tiene pruebas).
