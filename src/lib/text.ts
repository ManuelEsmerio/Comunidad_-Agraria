import type { CampoOrden, Miembro, Persona } from '../types'

/** Minúsculas y sin acentos, para búsquedas tolerantes. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

/** Quita espacios dobles y en los extremos. */
export function limpiar(texto: string): string {
  return texto.replace(/\s+/g, ' ').trim()
}

export function nombreCompleto(p: Persona) {
  return limpiar(`${p.nombre} ${p.apellido_paterno} ${p.apellido_materno}`)
}

type Renglon = Persona & Pick<Miembro, 'otras_personas'>

/** Todas las personas del renglón; la primera es la que da el orden alfabético. */
export function personasDe(m: Renglon): Persona[] {
  const { nombre, apellido_paterno, apellido_materno } = m
  // `?? []`: registros leídos antes de ejecutar la migración 004.
  return [{ nombre, apellido_paterno, apellido_materno }, ...(m.otras_personas ?? [])]
}

export const SEPARADOR_PERSONAS = ' / '

export const nombresCompletos = (m: Renglon) => personasDe(m).map(nombreCompleto).join(SEPARADOR_PERSONAS)

/** Clave para comparar personas: nombre completo sin acentos ni mayúsculas. */
export const clavePersona = (p: Persona) => normalizar(nombreCompleto(p))

/** Nuevo valor de `otras_personas` al sumar `nuevas` al renglón, sin repetir a quien ya está. */
export function agregarPersonas(m: Renglon, nuevas: Persona[]): Persona[] {
  const todas = personasDe(m)
  for (const p of nuevas) {
    if (!todas.some((q) => clavePersona(q) === clavePersona(p))) todas.push(p)
  }
  return todas.slice(1)
}

/** Clave para comparar domicilios: sin acentos, mayúsculas ni espacios. */
export const claveDomicilio = (d: string) => normalizar(d).replace(/\s+/g, '')

/** Un domicilio "con número" contiene al menos un dígito (un "#" solo no cuenta). */
export const tieneNumero = (d: string) => /\d/.test(d)

/**
 * Agrupa las filas cuyo domicilio CON número se repite (ignorando acentos, mayúsculas y espacios).
 * Devuelve id de miembro → número de grupo (0, 1, 2…). Las calles sin número no cuentan.
 */
export function gruposDomicilioRepetido(lista: Pick<Miembro, 'id' | 'domicilio'>[]): Map<number, number> {
  const porClave = new Map<string, number[]>()
  for (const m of lista) {
    if (!m.domicilio || !tieneNumero(m.domicilio)) continue
    const k = claveDomicilio(m.domicilio)
    porClave.set(k, [...(porClave.get(k) ?? []), m.id])
  }
  const grupos = new Map<number, number>()
  let g = 0
  for (const ids of porClave.values()) {
    if (ids.length < 2) continue
    ids.forEach((id) => grupos.set(id, g))
    g++
  }
  return grupos
}

/**
 * Agrupa las filas donde aparece la misma persona (nombre completo, sin acentos ni mayúsculas),
 * sea la primera del renglón o no. Devuelve id de miembro → número de grupo (0, 1, 2…).
 * Si un renglón comparte personas con varios, todos quedan en el mismo grupo.
 */
export function gruposNombreRepetido(lista: Miembro[]): Map<number, number> {
  const porClave = new Map<string, Miembro[]>()
  for (const m of lista) {
    for (const k of new Set(personasDe(m).map(clavePersona))) {
      porClave.set(k, [...(porClave.get(k) ?? []), m])
    }
  }
  const grupos = new Map<number, number>()
  let g = 0
  for (const inicial of lista) {
    if (grupos.has(inicial.id)) continue
    const pendientes = [inicial]
    const grupo = new Set<number>([inicial.id])
    for (const m of pendientes) {
      for (const p of personasDe(m)) {
        for (const otro of porClave.get(clavePersona(p)) ?? []) {
          if (grupo.has(otro.id)) continue
          grupo.add(otro.id)
          pendientes.push(otro)
        }
      }
    }
    if (grupo.size < 2) continue
    grupo.forEach((id) => grupos.set(id, g))
    g++
  }
  return grupos
}

const collator = new Intl.Collator('es', { sensitivity: 'base' })

/** Orden de desempate para cada campo principal. */
const DESEMPATE: Record<CampoOrden, CampoOrden[]> = {
  nombre: ['nombre', 'apellido_paterno', 'apellido_materno'],
  apellido_paterno: ['apellido_paterno', 'apellido_materno', 'nombre'],
  apellido_materno: ['apellido_materno', 'apellido_paterno', 'nombre'],
}

export function ordenarAlfabeticamente(lista: Miembro[], campo: CampoOrden): Miembro[] {
  const claves = DESEMPATE[campo]
  return [...lista].sort((a, b) => {
    for (const k of claves) {
      const r = collator.compare(a[k], b[k])
      if (r !== 0) return r
    }
    // Mismo nombre: primero la fila que paga las tomas, luego las adicionales.
    if ((a.numero_tomas == null) !== (b.numero_tomas == null)) return a.numero_tomas == null ? 1 : -1
    return a.id - b.id
  })
}

const fmtFecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' })
export const formatearFecha = (iso: string) => fmtFecha.format(new Date(iso))
