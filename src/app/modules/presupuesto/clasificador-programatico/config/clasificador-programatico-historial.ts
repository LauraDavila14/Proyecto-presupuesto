import type { DocumentsRecordsRow, RecordHistory, RecordHistoryEntry, RecordHistorySection } from '../../../../shared/types/documents-records.types';
import { NOMBRE_CATEGORIA } from '../models/cadenas-programaticas.mock';
import { etiquetaDe } from '../pages/solicitud/ver-clasificador/etiquetas-registro';

const NOMBRE_DOCUMENTO = 'Solicitud de clasificador programático';
const FECHA_DESDE = '26/08/2025';
const FECHA_DEMO = '26/10/2025 08:00:59';
const FECHA_REGISTRO = '26/10/25 08:00:59';
/** Responsables de demostración: el creador y el aprobador de los usuarios demo (no hay backend). */
const RESPONSABLES = [
  { label: 'Elaborado por', actionBy: 'ANA TORRES DÍAZ', date: FECHA_DEMO },
  { label: 'Verificado por', actionBy: 'ANA TORRES DÍAZ', date: FECHA_DEMO },
  { label: 'Aprobado por', actionBy: 'LUIS RAMÍREZ SOTO', date: FECHA_DEMO },
];

/** Un campo del detalle con «código nombre» en mayúsculas; sin dato («-») no se muestra. */
const campo = (label: string, valor: string) => (valor === '-' ? null : { label, value: valor.toUpperCase() });
const campos = (lista: ({ label: string; value: string } | null)[]) => lista.filter((c): c is { label: string; value: string } => c !== null);

function estructura(fila: DocumentsRecordsRow): RecordHistorySection[] {
  const categoria = String(fila['categoria'] ?? '-');
  return [
    {
      title: 'Estructura programática',
      columns: 1,
      fields: campos([
        campo('Categoría presupuestaria', NOMBRE_CATEGORIA[categoria] ? `${categoria} - ${NOMBRE_CATEGORIA[categoria]}` : categoria),
        campo('Programa presupuestal', etiquetaDe(fila, 'programa')),
        campo('Producto', etiquetaDe(fila, 'producto')),
        campo('Actividad', etiquetaDe(fila, 'actividad')),
      ]),
    },
    {
      title: 'Clasificador funcional',
      columns: 3,
      fields: campos([
        campo('Función', etiquetaDe(fila, 'funcion')),
        campo('División funcional', etiquetaDe(fila, 'division')),
        campo('Grupo funcional', etiquetaDe(fila, 'grupoFuncional')),
      ]),
    },
  ];
}

const VIGENCIA: RecordHistorySection = {
  title: 'Vigencia',
  columns: 3,
  fields: [
    { label: 'Estado', value: 'SI' },
    { label: 'Fecha desde', value: FECHA_DESDE },
    { label: 'Fecha hasta', value: '--/--/----' },
  ],
};

/** Procesos de la modificación: resalta los que cambió (Programación y Gestión). */
const PROCESOS: RecordHistorySection = {
  title: 'Procesos',
  columns: 3,
  perRow: 2,
  fields: [
    { label: 'Proceso', value: 'PROGRAMACIÓN' },
    { label: 'Vigencia en procesos', value: 'NO', highlight: true },
    { label: 'Proceso', value: 'GESTIÓN' },
    { label: 'Vigencia en procesos', value: 'SI', highlight: true },
    { label: 'Proceso', value: 'EVALUACIÓN' },
    { label: 'Vigencia en procesos', value: 'SI' },
  ],
};

function movimiento(fila: DocumentsRecordsRow, numero: string, tipo: 'Creación' | 'Modificación'): RecordHistoryEntry {
  const modificacion = tipo === 'Modificación';
  const [programatica, funcional] = estructura(fila);
  return {
    detailTitle: modificacion ? 'Modificación del clasificador' : 'Registro de clasificador',
    documentNumber: numero,
    recordType: tipo,
    date: FECHA_REGISTRO,
    document: NOMBRE_DOCUMENTO,
    actionType: tipo,
    status: 'Activo',
    sections: modificacion ? [programatica, funcional, PROCESOS, VIGENCIA] : [programatica, funcional, VIGENCIA],
    responsibles: RESPONSABLES,
  };
}

/**
 * Historial de un registro del clasificador (Figma 3267:458260): su creación (documento 0001) y, solo para el primer
 * registro de ejemplo, una modificación (documento 0003) para ver la línea de tiempo. Del más reciente al más antiguo.
 */
export function historialDelRegistro(fila: DocumentsRecordsRow): RecordHistory {
  const entries = [movimiento(fila, '0001', 'Creación')];
  if (fila['recordId'] === 'reg-1') entries.unshift(movimiento(fila, '0003', 'Modificación'));
  return { entries };
}

const UNIDAD = 'Dirección General de Presupuesto Público';

/**
 * Historial del documento de una fila de la pestaña Documentos (Figma 3267:453748): Elaborado, Verificado y Aprobado,
 * del más reciente al más antiguo. Es el mismo para todos los documentos de ejemplo; no hay solicitud ni API detrás.
 */
export function historialDelDocumento(): Record<string, unknown> {
  const fila = (usuario: string, fecha: string, estado: string) => ({ usuario, rol: UNIDAD, fecha, hora: '08:00:59', estado, comentario: '' });
  return {
    compacto: true,
    mayusculas: true,
    staticRows: [
      fila('LUIS RAMÍREZ SOTO', '26/10/25', 'APROBADO'),
      fila('ANA TORRES DÍAZ', '25/10/25', 'VERIFICADO'),
      fila('ANA TORRES DÍAZ', '24/10/25', 'ELABORADO'),
    ],
  };
}
