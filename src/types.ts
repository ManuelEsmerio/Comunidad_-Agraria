export interface Persona {
  nombre: string
  apellido_paterno: string
  apellido_materno: string
}

/** Un renglón del padrón. La primera persona va en los campos heredados de Persona. */
export interface Miembro extends Persona {
  id: number
  /** Demás personas del mismo renglón (comparten domicilio, teléfono y tomas). */
  otras_personas: Persona[]
  domicilio: string | null
  telefono: string | null
  /** Total que paga el nombre; solo en su primera fila. NULL en las filas adicionales. */
  numero_tomas: number | null
  created_at: string
  updated_at: string
}

export type MiembroInput = Pick<
  Miembro,
  keyof Persona | 'otras_personas' | 'domicilio' | 'telefono' | 'numero_tomas'
>

export type CampoOrden = keyof Persona

export const CAMPOS_ORDEN: { value: CampoOrden; label: string }[] = [
  { value: 'apellido_paterno', label: 'Apellido paterno' },
  { value: 'apellido_materno', label: 'Apellido materno' },
  { value: 'nombre', label: 'Nombre' },
]
