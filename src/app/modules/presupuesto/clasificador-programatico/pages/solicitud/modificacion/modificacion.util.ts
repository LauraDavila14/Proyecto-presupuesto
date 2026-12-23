import type { DocumentsRecordsRow } from '../../../../../../shared/types/documents-records.types';
import { FILAS_MODIFICACION_DGPP, VER_CLASIFICADOR_COLUMNAS, VER_CLASIFICADOR_FILAS } from '../../../config/clasificador-programatico-documents.config';
import { ModificacionRegistro, RegistroClasificador, conPuntoTrasCodigo } from '../../../models/clasificador-programatico.model';
import { registroDesdeFila } from '../../documents/registro-desde-fila';
import { etiquetaDe } from '../ver-clasificador/etiquetas-registro';

/** Cómo llega cada registro aprobado antes de modificarlo. */
export const SIN_CAMBIOS: ModificacionRegistro = { programacion: 'Si', gestion: 'Si', vigente: 'Si' };

/** Columnas de las dos grillas de la modificación: las de «Ver clasificador», sin «Fecha hasta». */
export const COLUMNAS_MODIFICACION = VER_CLASIFICADOR_COLUMNAS.filter((c) => c.key !== 'fechaHasta');

/** Cabecera agrupada: nombre de cada grupo y cuántas columnas seguidas abarca. */
export const GRUPOS_MODIFICACION = COLUMNAS_MODIFICACION.reduce<{ nombre: string; columnas: number }[]>((grupos, c) => {
  const nombre = c.grupo ?? '';
  const ultimo = grupos.at(-1);
  if (ultimo?.nombre === nombre) ultimo.columnas += 1;
  else grupos.push({ nombre, columnas: 1 });
  return grupos;
}, []);

/** Desplegables de selección múltiple de «Filtros», uno por campo. */
export const CAMPOS_FILTRO_MODIFICACION = [
  { clave: 'categoria', etiqueta: 'Categoría presupuestaria' },
  { clave: 'programa', etiqueta: 'Programa' },
  { clave: 'producto', etiqueta: 'Producto / Proyecto' },
  { clave: 'actividad', etiqueta: 'Actividad / Acción Inversión / Obra' },
  { clave: 'finalidad', etiqueta: 'Finalidad' },
  { clave: 'funcion', etiqueta: 'Función' },
  { clave: 'division', etiqueta: 'División funcional' },
  { clave: 'grupoFuncional', etiqueta: 'Grupo funcional' },
];

/** Valores elegidos por campo; vacío o ausente = sin filtrar. */
export type FiltrosModificacion = Partial<Record<string, string[]>>;

const textoDe = (fila: DocumentsRecordsRow, clave: string): string => conPuntoTrasCodigo(etiquetaDe(fila, clave));

export function opcionesDeFiltro(filas: DocumentsRecordsRow[]): Record<string, { value: string; label: string }[]> {
  return Object.fromEntries(
    CAMPOS_FILTRO_MODIFICACION.map(({ clave }) => {
      const valores = [...new Set(filas.map((f) => textoDe(f, clave)))].sort((a, b) => a.localeCompare(b));
      return [clave, valores.map((valor) => ({ value: valor, label: valor }))];
    }),
  );
}

export function filtrarFilas(filas: DocumentsRecordsRow[], busqueda: string, filtros: FiltrosModificacion): DocumentsRecordsRow[] {
  const texto = busqueda.trim().toLowerCase();
  return filas.filter(
    (fila) =>
      CAMPOS_FILTRO_MODIFICACION.every(({ clave }) => !filtros[clave]?.length || filtros[clave]!.includes(textoDe(fila, clave))) &&
      (!texto || COLUMNAS_MODIFICACION.some((c) => String(fila[c.key] ?? '').toLowerCase().includes(texto))),
  );
}

/** La fila aprobada de un registro. El de una entidad adicional lleva `fila|entidad` como id. */
export const filaDelClasificador = (id: string): DocumentsRecordsRow | undefined => {
  const fila = id.split('|')[0];
  return [...VER_CLASIFICADOR_FILAS, ...FILAS_MODIFICACION_DGPP].find((f) => f['recordId'] === fila);
};

/** Cómo está aprobado el registro, antes de modificarlo. */
export function valoresOriginales(id: string): ModificacionRegistro {
  const fila = filaDelClasificador(id);
  const valor = (clave: string): 'Si' | 'No' => (fila?.[clave] === 'No' ? 'No' : 'Si');
  return { programacion: valor('vigenciaProgramacion'), gestion: valor('vigenciaGestion'), vigente: valor('vigente') };
}

/** El registro que entra a la solicitud de modificación desde una fila del clasificador. */
export function registroAModificar(id: string): RegistroClasificador {
  return { ...registroDesdeFila(filaDelClasificador(id)!), modificacion: valoresOriginales(id) };
}

export function fueEditado(registro: RegistroClasificador): boolean {
  const originales = valoresOriginales(registro.id);
  const cambios = registro.modificacion ?? originales;
  return (Object.keys(originales) as (keyof ModificacionRegistro)[]).some((clave) => cambios[clave] !== originales[clave]);
}
