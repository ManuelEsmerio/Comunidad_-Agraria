import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { Miembro, MiembroInput, Persona } from '../types'
import { claveDomicilio, clavePersona, limpiar, nombresCompletos, personasDe } from '../lib/text'
import { IconoCerrar, IconoMas, Spinner } from './Icons'

interface Props {
  inicial?: MiembroInput
  textoBoton: string
  onGuardar: (datos: MiembroInput) => Promise<void>
  onCancelar?: () => void
  /** ¿Alguna de estas personas aparece en otra fila? */
  nombreExiste: (personas: Persona[]) => boolean
  /** Otras filas con el mismo domicilio numerado (vacío si no hay). */
  domicilioOcupadoPor: (domicilio: string) => Miembro[]
  /** Suma las personas escritas a un renglón existente (solo en altas). */
  onAgregarA?: (renglon: Miembro, personas: Persona[]) => void
  /** Vacía el formulario tras guardar (alta de registros). */
  reiniciar?: boolean
}

const PERSONA_VACIA: Persona = { nombre: '', apellido_paterno: '', apellido_materno: '' }
const VACIO = { domicilio: '', telefono: '', numero_tomas: '1' }
type Campos = typeof VACIO
/** `clave` identifica a cada persona aunque cambie de lugar en la lista. */
type PersonaForm = Persona & { clave: number }
/** Llave: nombre del campo, o `${clave}-${campo}` para los de cada persona. */
type Errores = Record<string, string | undefined>

const limpiarPersona = (p: Persona): Persona => ({
  nombre: limpiar(p.nombre),
  apellido_paterno: limpiar(p.apellido_paterno),
  apellido_materno: limpiar(p.apellido_materno),
})

function validarPersonas(personas: PersonaForm[]): Errores {
  const e: Errores = {}
  const vistas = new Set<string>()
  for (const p of personas) {
    if (!limpiar(p.nombre)) e[`${p.clave}-nombre`] = 'Escribe el nombre'
    if (!limpiar(p.apellido_paterno)) e[`${p.clave}-apellido_paterno`] = 'Escribe el apellido paterno'
    const k = clavePersona(p)
    if (k && vistas.has(k)) e[`${p.clave}-nombre`] = 'Esta persona ya está en el renglón'
    vistas.add(k)
  }
  return e
}

function validar(personas: PersonaForm[], c: Campos, nombreExiste: Props['nombreExiste']): Errores {
  const e = validarPersonas(personas)
  const nombresValidos = Object.keys(e).length === 0
  const tel = limpiar(c.telefono)
  if (tel && !/^[\d\s()+-]{7,20}$/.test(tel)) e.telefono = 'Solo números, espacios, ( ) + -'
  if (c.numero_tomas.trim() === '') {
    if (nombresValidos && !nombreExiste(personas))
      e.numero_tomas = 'Vacío solo si el nombre ya tiene otra fila que paga las tomas'
  } else {
    const n = Number(c.numero_tomas)
    if (!Number.isInteger(n) || n < 1) e.numero_tomas = 'Debe ser un número entero mayor a 0'
  }
  return e
}

export function MiembroForm({ inicial, textoBoton, onGuardar, onCancelar, reiniciar, nombreExiste, domicilioOcupadoPor, onAgregarA }: Props) {
  const id = useId()
  const formulario = useRef<HTMLFormElement>(null)
  const [personas, setPersonas] = useState<PersonaForm[]>(() =>
    (inicial ? personasDe(inicial) : [PERSONA_VACIA]).map((p, clave) => ({ ...p, clave })),
  )
  const [campos, setCampos] = useState<Campos>(
    inicial
      ? {
          domicilio: inicial.domicilio ?? '',
          telefono: inicial.telefono ?? '',
          numero_tomas: inicial.numero_tomas == null ? '' : String(inicial.numero_tomas),
        }
      : VACIO,
  )
  const [errores, setErrores] = useState<Errores>({})
  const [guardando, setGuardando] = useState(false)
  // Domicilio repetido ya confirmado por el usuario (aviso, no bloqueo: familias comparten lote).
  const [aviso, setAviso] = useState<{ domicilio: string; renglones: Miembro[] } | null>(null)
  // Persona cuyo nombre recibe el foco después de pintar (recién agregada o tras vaciar la captura).
  const [enfocar, setEnfocar] = useState<{ clave: number } | null>(null)

  useEffect(() => {
    if (enfocar) formulario.current?.querySelector<HTMLInputElement>(`[data-persona="${enfocar.clave}"]`)?.focus()
  }, [enfocar])

  const quitarError = (k: string) => setErrores((er) => (er[k] ? { ...er, [k]: undefined } : er))

  const cambiarPersona = (clave: number, k: keyof Persona, valor: string) => {
    setPersonas((l) => l.map((p) => (p.clave === clave ? { ...p, [k]: valor } : p)))
    quitarError(`${clave}-${k}`)
  }

  const agregarPersona = () => {
    const clave = Math.max(...personas.map((p) => p.clave)) + 1
    setPersonas([...personas, { ...PERSONA_VACIA, clave }])
    setEnfocar({ clave })
  }

  const ponerPrimero = (clave: number) =>
    setPersonas((l) => [...l.filter((p) => p.clave === clave), ...l.filter((p) => p.clave !== clave)])

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const er = validar(personas, campos, nombreExiste)
    setErrores(er)
    if (Object.keys(er).length) return

    const dom = limpiar(campos.domicilio)
    // Al editar sin cambiar el domicilio no hay nada nuevo que confirmar.
    const sinCambio = inicial?.domicilio != null && claveDomicilio(inicial.domicilio) === claveDomicilio(dom)
    if (dom && !sinCambio && aviso?.domicilio !== dom) {
      const renglones = domicilioOcupadoPor(dom)
      if (renglones.length) {
        setAviso({ domicilio: dom, renglones })
        return
      }
    }

    const [primera, ...otras] = personas.map(limpiarPersona)
    setGuardando(true)
    try {
      await onGuardar({
        ...primera,
        otras_personas: otras,
        domicilio: dom || null,
        telefono: limpiar(campos.telefono) || null,
        numero_tomas: campos.numero_tomas.trim() === '' ? null : Number(campos.numero_tomas),
      })
      if (reiniciar) {
        setPersonas([{ ...PERSONA_VACIA, clave: 0 }])
        setCampos(VACIO)
        setAviso(null)
        setEnfocar({ clave: 0 })
      }
    } catch {
      // Quien guarda ya mostró el error; lo capturado se conserva para reintentar.
    } finally {
      setGuardando(false)
    }
  }

  const agregarA = (renglon: Miembro) => {
    const er = validarPersonas(personas)
    setErrores(er)
    if (Object.keys(er).length === 0) onAgregarA?.(renglon, personas.map(limpiarPersona))
  }

  const campo = (
    k: string,
    valor: string,
    onCambio: (valor: string) => void,
    etiqueta: string,
    extra: React.ComponentProps<'input'> & { 'data-persona'?: number } = {},
    clase = '',
  ) => (
    <div className={clase}>
      <label htmlFor={`${id}-${k}`} className="mb-1.5 block text-sm font-medium text-stone-700">
        {etiqueta}
      </label>
      <input
        id={`${id}-${k}`}
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        aria-invalid={Boolean(errores[k])}
        aria-describedby={errores[k] ? `${id}-${k}-error` : undefined}
        autoComplete="off"
        className="campo"
        {...extra}
      />
      {errores[k] && (
        <p id={`${id}-${k}-error`} className="anim-fade mt-1 text-xs font-medium text-red-600">
          {errores[k]}
        </p>
      )}
    </div>
  )

  const campoPersona = (p: PersonaForm, k: keyof Persona, etiqueta: string, placeholder: string, clase: string) =>
    campo(`${p.clave}-${k}`, p[k], (v) => cambiarPersona(p.clave, k, v), etiqueta, {
      autoCapitalize: 'words',
      placeholder,
      'data-persona': k === 'nombre' ? p.clave : undefined,
    }, clase)

  const campoRenglon = (k: keyof Campos, etiqueta: string, extra: React.ComponentProps<'input'>, clase: string) =>
    campo(k, campos[k], (v) => {
      setCampos((c) => ({ ...c, [k]: v }))
      quitarError(k)
      if (k === 'domicilio') setAviso(null)
    }, etiqueta, extra, clase)

  const varias = personas.length > 1

  return (
    <form ref={formulario} onSubmit={enviar} noValidate className="grid grid-cols-2 gap-x-3 gap-y-4">
      {personas.map((p, i) => (
        <fieldset
          key={p.clave}
          className={`col-span-2 grid min-w-0 grid-cols-2 gap-x-3 gap-y-3 ${varias ? 'rounded-xl p-3 ring-1 ring-stone-200' : ''}`}
        >
          <legend className="sr-only">Persona {i + 1}</legend>
          {varias && (
            <div className="col-span-2 flex items-center gap-2">
              <p className="flex-1 text-xs font-semibold tracking-wide text-stone-500 uppercase">Persona {i + 1}</p>
              {i > 0 && (
                <button type="button" onClick={() => ponerPrimero(p.clave)} className="cursor-pointer text-xs font-semibold text-green-700 hover:underline">
                  Poner primero
                </button>
              )}
              <button
                type="button"
                onClick={() => setPersonas(personas.filter((q) => q.clave !== p.clave))}
                className="boton-icono size-7 hover:bg-red-50 hover:text-red-600"
                aria-label={`Quitar a la persona ${i + 1}`}
                title="Quitar de este renglón"
              >
                <IconoCerrar width={16} height={16} />
              </button>
            </div>
          )}
          {campoPersona(p, 'nombre', 'Nombre(s)', 'Ej. María Guadalupe', 'col-span-2')}
          {campoPersona(p, 'apellido_paterno', 'Apellido paterno', 'Ej. Hernández', 'col-span-2 sm:col-span-1')}
          {campoPersona(p, 'apellido_materno', 'Apellido materno', 'Opcional', 'col-span-2 sm:col-span-1')}
        </fieldset>
      ))}

      <button type="button" onClick={agregarPersona} className="col-span-2 -mt-1 inline-flex cursor-pointer items-center gap-1.5 justify-self-start text-sm font-semibold text-green-700 hover:underline">
        <IconoMas width={16} height={16} />
        Agregar otra persona
      </button>

      {campoRenglon('domicilio', 'Domicilio', { placeholder: 'Opcional · calle, número, barrio' }, 'col-span-2')}
      {campoRenglon('telefono', 'Teléfono', { type: 'tel', inputMode: 'tel', placeholder: 'Opcional' }, 'col-span-2 sm:col-span-1')}
      {campoRenglon('numero_tomas', 'Número de tomas', { type: 'number', inputMode: 'numeric', min: 1, step: 1, placeholder: 'Vacío = 2.ª toma' }, 'col-span-2 sm:col-span-1')}

      {aviso && (
        <div role="alert" className="anim-fade col-span-2 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200">
          <p className="font-semibold">Este domicilio ya está registrado</p>
          {onAgregarA ? (
            <>
              <ul className="mt-2 grid gap-2">
                {aviso.renglones.map((m) => (
                  <li key={m.id} className="rounded-lg bg-white p-2.5 ring-1 ring-amber-200">
                    <p className="font-medium text-stone-900">{nombresCompletos(m)}</p>
                    <button type="button" onClick={() => agregarA(m)} className="mt-1 cursor-pointer text-left font-semibold text-green-700 hover:underline">
                      Agregar a este renglón
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-2">Al agregar se conservan el teléfono y las tomas de ese renglón. Si paga su toma por separado, guarda aparte.</p>
            </>
          ) : (
            <p className="mt-0.5">
              A nombre de {aviso.renglones.slice(0, 3).map(nombresCompletos).join(', ')}
              {aviso.renglones.length > 3 && ` y ${aviso.renglones.length - 3} más`}. Si es el mismo lote familiar, guarda de todos modos.
            </p>
          )}
        </div>
      )}

      <div className="col-span-2 mt-1 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancelar && (
          <button type="button" onClick={onCancelar} className="boton boton-secundario">
            Cancelar
          </button>
        )}
        <button type="submit" disabled={guardando} className="boton boton-primario sm:min-w-36">
          {guardando && <Spinner />}
          {guardando ? 'Guardando…' : aviso ? (onAgregarA ? 'Guardar aparte' : 'Guardar de todos modos') : textoBoton}
        </button>
      </div>
    </form>
  )
}
