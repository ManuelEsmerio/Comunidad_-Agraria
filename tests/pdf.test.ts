import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generarPdf, nombreSegun } from '../src/lib/pdf.ts'
import type { Miembro } from '../src/types.ts'

const fila: Miembro = {
  id: 1, nombre: 'Juan', apellido_paterno: 'Pérez', apellido_materno: 'Ruiz',
  otras_personas: [{ nombre: 'María', apellido_paterno: 'López', apellido_materno: '' }],
  domicilio: 'Hidalgo 12', telefono: null, numero_tomas: 1, created_at: '', updated_at: '',
}

test('cada nombre sigue el orden elegido', () => {
  assert.equal(nombreSegun(fila, 'apellido_paterno'), 'Pérez Ruiz Juan / López María')
  assert.equal(nombreSegun(fila, 'nombre'), 'Juan Pérez Ruiz / María López')
})

test('genera el PDF y parte en líneas los nombres que no caben', async () => {
  const larga = { nombre: 'María Guadalupe del Carmen', apellido_paterno: 'Hernández', apellido_materno: 'Villavicencio' }
  const r = await generarPdf([{ ...fila, otras_personas: [larga, larga, larga] }], 'apellido_paterno', 2026)
  assert.equal(r.paginas, 1)
  assert.equal(r.filasPartidas, 1)
})
