import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generarPdf, HOJAS, nombreArchivoPdf, nombreAutomatico, nombreSegun, TAMANOS_DEFECTO, type Hoja } from '../src/lib/pdf.ts'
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

test('tamaños de letra por defecto', () => {
  assert.deepEqual(TAMANOS_DEFECTO, { titulo: 22, tabla: 12.5, pagina: 8 })
})

test('sin elegir hoja se usa oficio legal horizontal', async () => {
  const { doc } = await generarPdf([fila], 'nombre', 2026)
  assert.equal(doc.internal.pageSize.getWidth().toFixed(1), '355.6')
  assert.equal(doc.internal.pageSize.getHeight().toFixed(1), '215.9')
})

test('en cada hoja la tabla cabe a lo ancho y el teléfono no se parte', async () => {
  const larga = { ...fila, nombre: 'José de Jesús', apellido_paterno: 'Hernández', apellido_materno: 'Villavicencio', domicilio: 'Prolongación Francisco I. Madero #1234', telefono: '(311) 123-4567' }
  for (const h of Object.keys(HOJAS) as Hoja[]) {
    const { doc } = await generarPdf([larga], 'nombre', 2026, { hoja: h })
    const [ancho, alto] = HOJAS[h].mm
    assert.equal(doc.internal.pageSize.getWidth().toFixed(1), ancho.toFixed(1), h)
    assert.equal(doc.internal.pageSize.getHeight().toFixed(1), alto.toFixed(1), h)
    const tabla = (doc as unknown as { lastAutoTable: { columns: { width: number }[]; body: { cells: { text: string[] }[] }[] } }).lastAutoTable
    assert.ok(tabla.columns.reduce((s, c) => s + c.width, 0) <= ancho - 16 + 0.01, h)
    assert.equal(tabla.body[0].cells[4].text.length, 1, h)
  }
})

test('una fila de varias líneas no se corta entre dos hojas', async () => {
  const larga = { ...fila, domicilio: 'Prolongación Francisco I. Madero #1234' }
  const { doc, paginas } = await generarPdf(Array.from({ length: 40 }, (_, i) => ({ ...larga, id: i })), 'nombre', 2026, { hoja: 'carta' })
  assert.ok(paginas > 1)
  const paginasPdf = (doc.internal as unknown as { pages: string[][] }).pages.slice(1).map((p) => p.join('\n'))
  for (const p of paginasPdf) assert.equal(p.split('(Prolongación').length, p.split('#1234').length)
})

test('nombre del archivo: el escrito, siempre con una sola terminación .pdf', () => {
  assert.equal(nombreArchivoPdf('Padrón enero', 'auto'), 'Padrón enero.pdf')
  assert.equal(nombreArchivoPdf('  lista.PDF ', 'auto'), 'lista.pdf')
})

test('nombre del archivo: vacío usa el automático y se quitan los caracteres no permitidos', () => {
  const auto = nombreAutomatico(2026, 'apellido_paterno')
  assert.equal(auto, 'usuarios-agua-2026-apellido-paterno')
  assert.equal(nombreArchivoPdf('', auto), `${auto}.pdf`)
  assert.equal(nombreArchivoPdf(' .pdf', auto), `${auto}.pdf`)
  assert.equal(nombreArchivoPdf('???', auto), `${auto}.pdf`)
  assert.equal(nombreArchivoPdf('Padrón 29/12/2026: final', auto), 'Padrón 29-12-2026- final.pdf')
})
