import { NUMEROS_DE_DOCUMENTOS_APROBADOS, idDeDocumentoAprobado } from '../../../../core/state/clasificador-solicitudes.service';
import type {
  DocumentsRecordsColumn,
  DocumentsRecordsConfig,
  DocumentsRecordsCreateProcessOption,
  DocumentsRecordsFilterOption,
  DocumentsRecordsMenuOption,
  DocumentsRecordsRow,
} from '../../../../shared/types/documents-records.types';
import { buildProcessBreadcrumbs } from '../../../../shared/utils/breadcrumbs.util';
import { historialDelDocumento, historialDelRegistro } from './clasificador-programatico-historial';
import { PROCESS_ID, PROCESS_ROUTE, REQUEST_ROUTE } from './clasificador-programatico.rutas';

const NOMBRE_DOCUMENTO = 'Solicitud de clasificador programático';
const TIPOS_ACCION = ['Creación', 'Modificación', 'Anulación'];
const TIPOS_ACCION_CREAR = ['Creación', 'Modificación'];

/**
 * Configuración de «Documentos y registros» del clasificador programático. Es una pantalla de ejemplo del
 * taller (nodo de Figma 406:10759): no hay modelo, API ni backend simulado detrás, así que las filas de la
 * pestaña Documentos son fijas (las mismas del diseño). La pestaña Registros (nodo 3326:462158) muestra 10
 * registros fijos con cabecera agrupada (estructura programática, clasificador funcional y vigencia), casillas y
 * los filtros Tipo (PP, AC, APNOP) y Estado del registro.
 *
 * `modoConsulta` deja el botón «Crear documento» (con `createDocumentOptions`) y saca «Verificar»/«Aprobar» y el
 * filtrado de filas por rol — así se ve igual para Creador y Aprobador, como en el diseño. El popover «Crear
 * documento» ofrece un solo documento («Solicitud de clasificador programático») con los tipos de acción
 * Creación y Modificación; lleva a la pantalla de solicitud (nodo de Figma 406:10759), que tampoco
 * graba en un backend real: sus registros viven en memoria del componente.
 */

const documentColumns: DocumentsRecordsColumn[] = [
  { key: 'number', label: 'Número solicitud', visibility: 'visible', group: 'default', widthClass: 'w-px' },
  { key: 'actionType', label: 'Tipo de acción', visibility: 'visible', group: 'default', widthClass: 'w-px' },
  { key: 'status', label: 'Estado', visibility: 'visible', group: 'default', widthClass: 'w-px', kind: 'flow-status' },
  { key: 'date', label: 'Fecha de registro', visibility: 'visible', group: 'default', widthClass: 'w-px' },
  { key: 'entity', label: 'Unidad ejecutora', visibility: 'visible', group: 'default', widthClass: 'w-px' },
  { key: 'enteRector', label: 'Ente rector', visibility: 'visible', group: 'default', widthClass: 'w-px' },
];

const ESTRUCTURA = 'Estructura programática';
const FUNCIONAL = 'Clasificador funcional';
const VIGENCIA = 'Vigencia';

const PROCESO = 'Vigencia en proceso';

/** Columnas de la pestaña Registros (Figma 4223:204517). */
const recordColumns: DocumentsRecordsColumn[] = [
  { key: 'categoria', label: 'Cat. pres.', visibility: 'visible', group: 'default', widthClass: 'w-[85px]', grupo: ESTRUCTURA },
  { key: 'programa', label: 'Programa', visibility: 'visible', group: 'default', widthClass: 'w-[110px]', grupo: ESTRUCTURA },
  { key: 'tipoProducto', label: 'Tipo Prod / Proy', visibility: 'visible', group: 'default', widthClass: 'w-[120px]', grupo: ESTRUCTURA },
  { key: 'producto', label: 'Prod / Proy', visibility: 'visible', group: 'default', widthClass: 'w-[110px]', grupo: ESTRUCTURA },
  { key: 'tipoActividad', label: 'Tipo Act / AI / Obr', visibility: 'visible', group: 'default', widthClass: 'w-[140px]', grupo: ESTRUCTURA },
  { key: 'actividad', label: 'Act / AI / Obr', visibility: 'visible', group: 'default', widthClass: 'w-[110px]', grupo: ESTRUCTURA },
  { key: 'finalidad', label: 'Finalidad', visibility: 'visible', group: 'default', widthClass: 'w-[110px]', grupo: ESTRUCTURA },
  { key: 'funcion', label: 'Func', visibility: 'visible', group: 'default', widthClass: 'w-[50px]', grupo: FUNCIONAL },
  { key: 'division', label: 'Div_F', visibility: 'visible', group: 'default', widthClass: 'w-[60px]', grupo: FUNCIONAL },
  { key: 'grupoFuncional', label: 'Grp_F', visibility: 'visible', group: 'default', widthClass: 'w-[68px]', grupo: FUNCIONAL },
  { key: 'programacion', label: 'Programación', visibility: 'visible', group: 'default', widthClass: 'w-[72px] max-w-[72px]', grupo: PROCESO },
  { key: 'gestion', label: 'Gestión', visibility: 'visible', group: 'default', widthClass: 'w-[72px] max-w-[72px]', grupo: PROCESO },
  { key: 'evaluacion', label: 'Evaluación', visibility: 'visible', group: 'default', widthClass: 'w-[72px] max-w-[72px]', grupo: PROCESO },
  { key: 'fechaDesde', label: 'Fecha desde', visibility: 'visible', group: 'default', widthClass: 'w-[120px]', grupo: VIGENCIA },
  { key: 'fechaHasta', label: 'Fecha hasta', visibility: 'visible', group: 'default', widthClass: 'w-[120px]', grupo: VIGENCIA },
  { key: 'estado', label: 'Estado del registro', visibility: 'visible', group: 'default', widthClass: 'w-[120px]', kind: 'record-status', encabezadoDoble: true },
];

const fieldsMenuOptions: DocumentsRecordsMenuOption[] = [
  { label: 'Número solicitud' },
  { label: 'Tipo de acción' },
  { label: 'Estado' },
  { label: 'Fecha de registro' },
  { label: 'Unidad ejecutora' },
  { label: 'Ente rector' },
];

const filterCampoOptions: DocumentsRecordsFilterOption[] = [
  { label: 'Número solicitud', value: 'number' },
  { label: 'Tipo de acción', value: 'actionType' },
  { label: 'Estado', value: 'status' },
  { label: 'Unidad ejecutora', value: 'entity' },
  { label: 'Ente rector', value: 'enteRector' },
];

const filterValorOptions: DocumentsRecordsFilterOption[] = [{ label: 'Aprobado', value: 'Aprobado' }];

// Solicitudes aprobadas de ejemplo: cada fila abre la suya (`solicitudId`).
const documentRows: DocumentsRecordsRow[] = NUMEROS_DE_DOCUMENTOS_APROBADOS.map((numero) => ({
  solicitudId: idDeDocumentoAprobado(numero),
  document: NOMBRE_DOCUMENTO,
  number: numero,
  actionType: 'Creación',
  status: 'Aprobado',
  date: '15/06/2026',
  entity: 'Ministerio de Relaciones Exteriores',
  // Solo la 0002 tiene ente rector; el guion indica que no hay dato.
  enteRector: numero === '0002' ? 'DGPP' : '-',
}));

type TipoProducto = 'PRODUCTO' | 'PROYECTO' | '-';
type TipoActividad = 'ACTIVIDAD' | 'ACCIÓN INVERSIÓN' | 'OBRA';

// Registros de ejemplo del diseño (nodo de Figma 3326:462158): estructura programática, clasificador funcional y vigencia.
const registroEjemplo = (
  categoria: string,
  [programa, producto, actividad]: [string, string, string],
  [funcion, division, grupoFuncional]: [string, string, string],
  indice: number,
  [tipoProducto, tipoActividad]: [TipoProducto, TipoActividad],
): DocumentsRecordsRow => ({
  tipoProducto,
  tipoActividad,
  recordId: `reg-${indice + 1}`,
  categoria,
  programa,
  producto,
  actividad,
  finalidad: '-',
  funcion,
  division,
  grupoFuncional,
  codigo: String(indice + 1).padStart(6, '0'),
  programacion: 'SI',
  gestion: 'SI',
  evaluacion: 'SI',
  fechaDesde: '15/06/2026',
  fechaHasta: '-',
  estado: 'Activo',
  numeroDocumento: '0001',
  descripcionDocumento: 'Solicitud de clasificador programático',
});

const recordRows: DocumentsRecordsRow[] = [
  registroEjemplo('PP', ['0062', '3000144', '5004339'], ['02', '002', '0002'], 0, ['PRODUCTO', 'ACTIVIDAD']),
  registroEjemplo('PP', ['0062', '3000260', '5002719'], ['02', '002', '0002'], 1, ['PRODUCTO', 'ACTIVIDAD']),
  registroEjemplo('PP', ['0133', '2732524', '0000420'], ['02', '002', '0002'], 2, ['PROYECTO', 'ACCIÓN INVERSIÓN']),
  registroEjemplo('PP', ['0133', '2732524', '0000426'], ['02', '002', '0002'], 3, ['PROYECTO', 'OBRA']),
  registroEjemplo('AC', ['-', '-', '5000001'], ['02', '002', '0002'], 4, ['-', 'ACTIVIDAD']),
  registroEjemplo('AC', ['-', '-', '5000002'], ['02', '002', '0002'], 5, ['-', 'ACTIVIDAD']),
  registroEjemplo('AC', ['-', '2355382', '0000420'], ['03', '006', '0010'], 6, ['PROYECTO', 'ACCIÓN INVERSIÓN']),
  registroEjemplo('AC', ['-', '2355382', '0000424'], ['03', '006', '0010'], 7, ['PROYECTO', 'OBRA']),
  registroEjemplo('APNOP', ['-', '-', '5000643'], ['02', '002', '0002'], 8, ['-', 'ACTIVIDAD']),
  registroEjemplo('APNOP', ['-', '2355896', '0000158'], ['17', '054', '0123'], 9, ['PROYECTO', 'ACCIÓN INVERSIÓN']),
];

/**
 * «Ver clasificador programático» (panel de la solicitud, nodo de Figma 2579:116032): los mismos registros de la pestaña
 * Registros, con la columna «Estado» (vigente: «Sí») en Vigencia, el bloque «Vigencia en proceso» (Si en los tres) y sin la columna de historial.
 */
const PROCESOS_VER = 'Vigencia en procesos';
export const VER_CLASIFICADOR_COLUMNAS: DocumentsRecordsColumn[] = [
  { key: 'categoria', label: 'Cat. pres.', visibility: 'visible', group: 'default', widthClass: 'w-[72px] max-w-[72px]', grupo: ESTRUCTURA },
  { key: 'programa', label: 'Programa', visibility: 'visible', group: 'default', widthClass: 'w-[110px]', grupo: ESTRUCTURA },
  { key: 'tipoProducto', label: 'Tipo Prod / Proy', visibility: 'visible', group: 'default', widthClass: 'w-[120px]', grupo: ESTRUCTURA },
  { key: 'producto', label: 'Prod / Proy', visibility: 'visible', group: 'default', widthClass: 'w-[110px]', grupo: ESTRUCTURA },
  { key: 'tipoActividad', label: 'Tipo Act / AI / Obr', visibility: 'visible', group: 'default', widthClass: 'w-[120px]', grupo: ESTRUCTURA },
  { key: 'actividad', label: 'Act / AI / Obr', visibility: 'visible', group: 'default', widthClass: 'w-[110px]', grupo: ESTRUCTURA },
  { key: 'finalidad', label: 'Finalidad', visibility: 'visible', group: 'default', widthClass: 'w-[110px]', grupo: ESTRUCTURA },
  { key: 'funcion', label: 'Func', visibility: 'visible', group: 'default', widthClass: 'w-[60px]', grupo: FUNCIONAL },
  { key: 'division', label: 'Div_F', visibility: 'visible', group: 'default', widthClass: 'w-[60px]', grupo: FUNCIONAL },
  { key: 'grupoFuncional', label: 'Grp_F', visibility: 'visible', group: 'default', widthClass: 'w-[68px]', grupo: FUNCIONAL },
  { key: 'vigenciaProgramacion', label: 'Programación', visibility: 'visible', group: 'default', widthClass: 'w-[72px] max-w-[72px]', grupo: PROCESOS_VER },
  { key: 'vigenciaGestion', label: 'Gestión', visibility: 'visible', group: 'default', widthClass: 'w-[72px] max-w-[72px]', grupo: PROCESOS_VER },
  { key: 'vigenciaEvaluacion', label: 'Evaluación', visibility: 'visible', group: 'default', widthClass: 'w-[72px] max-w-[72px]', grupo: PROCESOS_VER },
  { key: 'vigente', label: 'Estado', visibility: 'visible', group: 'default', widthClass: 'w-[90px]', grupo: VIGENCIA },
  { key: 'fechaDesde', label: 'Fecha desde', visibility: 'visible', group: 'default', widthClass: 'w-[130px]', grupo: VIGENCIA },
  { key: 'fechaHasta', label: 'Fecha hasta', visibility: 'visible', group: 'default', widthClass: 'w-[130px]', grupo: VIGENCIA },
];
export const VER_CLASIFICADOR_FILAS: DocumentsRecordsRow[] = recordRows.map((fila) => ({ ...fila, vigente: 'Sí', vigenciaProgramacion: 'Si', vigenciaGestion: 'Si', vigenciaEvaluacion: 'Si' }));

/** Registros que la DGPP puede modificar para una entidad (datos ficticios, como los del diseño). */
const registroDgpp = (indice: number, ...[categoria, estructura, funcional, tipos]: [string, [string, string, string], [string, string, string], [TipoProducto, TipoActividad]]): DocumentsRecordsRow => ({
  ...registroEjemplo(categoria, estructura, funcional, indice, tipos),
  recordId: `dgpp-${indice + 1}`,
  vigente: 'Sí',
  vigenciaProgramacion: 'Si',
  vigenciaGestion: 'Si',
  vigenciaEvaluacion: 'Si',
});

export const FILAS_MODIFICACION_DGPP: DocumentsRecordsRow[] = [
  { ...registroDgpp(0, 'APNOP', ['-', '3000144', '5000991'], ['24', '052', '0116'], ['-', 'ACTIVIDAD']), vigenciaProgramacion: 'No' },
  registroDgpp(1, 'PP', ['0062', '3000260', '5002719'], ['02', '002', '0002'], ['PRODUCTO', 'ACTIVIDAD']),
  registroDgpp(2, 'PP', ['0133', '2732524', '0000420'], ['02', '002', '0002'], ['PROYECTO', 'ACCIÓN INVERSIÓN']),
  registroDgpp(3, 'PP', ['0133', '2732524', '0000426'], ['02', '002', '0002'], ['PROYECTO', 'ACCIÓN INVERSIÓN']),
  registroDgpp(4, 'AC', ['-', '-', '5000001'], ['02', '006', '0005'], ['-', 'ACTIVIDAD']),
  registroDgpp(5, 'AC', ['-', '-', '5000002'], ['02', '006', '0007'], ['-', 'ACTIVIDAD']),
  registroDgpp(6, 'AC', ['-', '2355382', '0000420'], ['03', '006', '0010'], ['PROYECTO', 'ACCIÓN INVERSIÓN']),
];

const recordFilterCampoOptions: DocumentsRecordsFilterOption[] = [
  { label: 'Tipo', value: 'categoria' },
  { label: 'Estado del registro', value: 'estado' },
];

const recordFilterValorOptions: DocumentsRecordsFilterOption[] = ['PP', 'AC', 'APNOP', 'Activo'].map((valor) => ({ label: valor, value: valor }));

const createDocumentOptions: DocumentsRecordsCreateProcessOption[] = [
  {
    id: 'clasificador-programatico',
    label: 'Clasificador programático',
    route: REQUEST_ROUTE,
    documents: [NOMBRE_DOCUMENTO],
    documentOptions: [{ label: NOMBRE_DOCUMENTO, route: REQUEST_ROUTE, actionTypes: TIPOS_ACCION_CREAR }],
    actionTypes: TIPOS_ACCION_CREAR,
  },
];

export const CLASIFICADOR_PROGRAMATICO_DOCUMENTS_CONFIG: DocumentsRecordsConfig = {
  title: 'Clasificador programático',
  processId: PROCESS_ID,
  defaultRequestRoute: REQUEST_ROUTE,
  createDocumentOptions,
  modoConsulta: true,
  breadcrumbs: buildProcessBreadcrumbs(PROCESS_ID, PROCESS_ROUTE),
  documentRows,
  documentosCompactos: true,
  registrosCompactos: true,
  abrirDetalleDeRegistro: true,
  recordRows,
  recordSelectable: true,
  recordGroupLabel: '111110008001 UE Secretaría General',
  recordRowsPerPage: 25,
  contenidoEnMayusculas: true,
  recordsNotice: {
    title: 'Consolidado de registros del clasificador',
    description: 'Se actualiza con cada nuevo registro de creación o de modificación.',
  },
  recordFilter1Label: 'Tipo',
  recordFilter1Key: 'categoria',
  recordFilter1Options: ['PP', 'AC', 'APNOP'],
  recordFilter2Label: 'Estado del registro',
  recordFilter2Key: 'estado',
  recordFilter2Options: ['Activo'],
  recordFilterCampoOptions,
  recordFilterValorOptions,
  documentColumns,
  recordColumns,
  documentTableMinWidthClass: 'min-w-[1250px]',
  recordTableMinWidthClass: 'min-w-[1950px]',
  recordTrackKey: 'recordId',
  recordHistoryDocumentLabel: NOMBRE_DOCUMENTO,
  recordHistoryKind: 'documento',
  buildRecordHistory: historialDelRegistro,
  documentFilter2: { label: 'Fecha de registro', key: 'date', options: ['15/06/2026'] },
  buildDocumentHistory: historialDelDocumento,
  statusFilterOptions: ['Aprobado'],
  actionTypeFilterOptions: TIPOS_ACCION,
  filterCampoOptions,
  filterValorOptions,
  fieldsMenuOptions,
};
