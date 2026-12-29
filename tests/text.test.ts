import { test } from 'node:test'
import assert from 'node:assert/strict'
import { agregarPersonas, gruposNombreRepetido, nombresCompletos, ordenarAlfabeticamente, personasDe } from '../src/lib/text.ts'
import type { Miembro } from '../src/types.ts'

const p = (nombre: string, apellido_paterno: string, apellido_materno = '') => ({ nombre, apellido_paterno, apellido_materno })
const juan = p('Juan', 'Pérez', 'Ruiz')
const maria = p('María', 'López', 'Díaz')
const fila = (id: number, primera: typeof juan, otras: (typeof juan)[] = []): Miembro => ({
  id, ...primera, otras_personas: otras, domicilio: 'Hidalgo 12', telefono: null, numero_tomas: 1, created_at: '', updated_at: '',
})

test('personasDe devuelve a todas, la primera al inicio', () => {
  assert.deepEqual(personasDe(fila(1, juan, [maria])), [juan, maria])
})

test('un registro sin otras_personas se lee como una sola persona', () => {
  const { otras_personas: _, ...viejo } = fila(1, juan)
  assert.deepEqual(personasDe(viejo as Miembro), [juan])
})

test('nombresCompletos separa con " / "', () => {
  assert.equal(nombresCompletos(fila(1, juan, [maria])), 'Juan Pérez Ruiz / María López Díaz')
  assert.equal(nombresCompletos(fila(1, juan)), 'Juan Pérez Ruiz')
})

test('agregarPersonas no duplica a quien ya está, aunque cambien acentos o mayúsculas', () => {
  const r = agregarPersonas(fila(1, juan), [p('JUAN', 'Perez', 'ruiz'), maria, maria])
  assert.deepEqual(r, [maria])
})

test('el orden alfabético lo da la primera persona', () => {
  const a = fila(1, juan, [p('Ana', 'Aguilar')])
  const b = fila(2, maria)
  assert.deepEqual(ordenarAlfabeticamente([a, b], 'apellido_paterno').map((m) => m.id), [2, 1])
})

test('gruposNombreRepetido junta el mismo nombre sin importar acentos, mayúsculas ni espacios', () => {
  const g = gruposNombreRepetido([fila(1, juan), fila(2, maria), fila(3, p('JUAN ', 'Perez', 'ruiz'))])
  assert.deepEqual([...g], [[1, 0], [3, 0]])
})

test('gruposNombreRepetido exige que coincidan ambos apellidos', () => {
  assert.equal(gruposNombreRepetido([fila(1, juan), fila(2, p('Juan', 'Pérez', 'Díaz'))]).size, 0)
})

test('gruposNombreRepetido revisa a todas las personas y une renglones encadenados', () => {
  const ana = p('Ana', 'Aguilar')
  const g = gruposNombreRepetido([fila(1, juan), fila(2, maria), fila(3, ana), fila(4, ana), fila(5, maria, [juan])])
  assert.equal(g.size, 5)
  assert.equal(g.get(1), g.get(5))
  assert.equal(g.get(2), g.get(5))
  assert.equal(g.get(3), g.get(4))
  assert.notEqual(g.get(1), g.get(3))
})

test('una persona escrita dos veces en el mismo renglón no cuenta como fila repetida', () => {
  assert.equal(gruposNombreRepetido([fila(1, juan, [juan])]).size, 0)
})
