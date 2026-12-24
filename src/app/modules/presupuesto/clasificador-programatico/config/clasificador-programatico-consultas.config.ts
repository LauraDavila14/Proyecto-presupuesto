import type { QueryReportColumn, QueryReportConfig, QueryReportParameterField, QueryReportRow } from '../../../../shared/types/query-report.types';
import { conPuntoTrasCodigo } from '../models/clasificador-programatico.model';
import { etiquetaDe } from '../pages/solicitud/ver-clasificador/etiquetas-registro';
import { VER_CLASIFICADOR_COLUMNAS, VER_CLASIFICADOR_FILAS } from './clasificador-programatico-documents.config';

/** Anchos de la grilla en px: angostos, con los encabezados y datos largos cortados. */
const ANCHOS: Record<string, number> = {
  categoria: 92, programa: 84, tipoProducto: 96, producto: 98, tipoActividad: 96, actividad: 80, finalidad: 80,
  funcion: 52, division: 56, grupoFuncional: 60,
  vigenciaProgramacion: 64, vigenciaGestion: 64, vigenciaEvaluacion: 64,
  vigente: 64, fechaDesde: 96, fechaHasta: 96,
};

/** Columnas de la grilla: las de «Ver clasificador programático», con sus grupos. */
export const COLUMNAS_CONSULTA: QueryReportColumn[] = VER_CLASIFICADOR_COLUMNAS.map((c) => ({
  key: c.key,
  label: c.label,
  group: c.grupo,
  width: ANCHOS[c.key] ?? 80,
}));

/** Los registros del clasificador tal como se muestran en la grilla. */
export const FILAS_CONSULTA: QueryReportRow[] = VER_CLASIFICADOR_FILAS.map(
  (fila) =>
    ({
      recordId: String(fila['recordId']),
      ...Object.fromEntries(COLUMNAS_CONSULTA.map((c) => [c.key, String(fila[c.key] ?? '-')])),
      vigente: 'Si',
    }) as QueryReportRow,
);

/** Opciones del panel «Columnas visibles»: cada una muestra u oculta una o más columnas de la grilla. */
export const GRUPOS_DE_COLUMNAS: { nombre: string; columnas: { nombre: string; claves: string[] }[] }[] = [
  {
    nombre: 'Estructura programática',
    columnas: [
      { nombre: 'Categoría presupuestaria', claves: ['categoria'] },
      { nombre: 'Programa', claves: ['programa'] },
      { nombre: 'Producto / Proyecto', claves: ['tipoProducto', 'producto'] },
      { nombre: 'Actividad / Acción inversión / Obra', claves: ['tipoActividad', 'actividad'] },
      { nombre: 'Finalidad', claves: ['finalidad'] },
    ],
  },
  {
    nombre: 'Clasificador funcional',
    columnas: [
      { nombre: 'Función', claves: ['funcion'] },
      { nombre: 'División funcional', claves: ['division'] },
      { nombre: 'Grupo funcional', claves: ['grupoFuncional'] },
    ],
  },
  {
    nombre: 'Vigencia en procesos',
    columnas: [
      { nombre: 'Programación', claves: ['vigenciaProgramacion'] },
      { nombre: 'Gestión', claves: ['vigenciaGestion'] },
      { nombre: 'Evaluación', claves: ['vigenciaEvaluacion'] },
    ],
  },
  {
    nombre: 'Vigencia',
    columnas: [
      { nombre: 'Estado', claves: ['vigente'] },
      { nombre: 'Fecha desde', claves: ['fechaDesde'] },
      { nombre: 'Fecha hasta', claves: ['fechaHasta'] },
    ],
  },
];

/** Valor con el que un registro se compara contra lo elegido en un parámetro. */
export const valorDeParametro = (fila: QueryReportRow, clave: string): string =>
  clave === 'categoria' || clave.startsWith('vigen') ? fila[clave] : conPuntoTrasCodigo(etiquetaDe(fila, clave));

const lista = (key: string, label: string, icon: string, appliedLabel?: string): QueryReportParameterField => ({
  key,
  label,
  type: 'select-multiple',
  icon,
  ...(appliedLabel && { appliedLabel }),
  options: ['vigenciaProgramacion', 'vigenciaGestion', 'vigenciaEvaluacion', 'vigente'].includes(key)
    ? ['Si', 'No'].map((v) => ({ value: v, label: v }))
    : [...new Set(FILAS_CONSULTA.map((f) => valorDeParametro(f, key)))].filter((v) => v !== '-').map((v) => ({ value: v, label: v })),
});

const PARAMETROS: QueryReportParameterField[] = [
  lista('categoria', 'Categoría presupuestaria', 'dashboard_customize', 'Cat. presupuestaria'),
  lista('programa', 'Programa', 'account_tree'),
  lista('producto', 'Producto / Proyecto', 'inventory_2'),
  lista('actividad', 'Actividad / Acción inversión / Obra', 'construction'),
  lista('finalidad', 'Finalidad', 'flag'),
  lista('funcion', 'Función', 'category'),
  lista('division', 'División funcional', 'call_split'),
  lista('grupoFuncional', 'Grupo funcional', 'workspaces'),
  lista('vigenciaProgramacion', 'Programación', 'event_note'),
  lista('vigenciaGestion', 'Gestión', 'manage_accounts'),
  lista('vigenciaEvaluacion', 'Evaluación', 'fact_check'),
  lista('vigente', 'Estado', 'toggle_on'),
  { key: 'fechaDesde', label: 'Fecha desde', type: 'date', icon: 'calendar_today', appliedLabel: 'Fecha', rangeTo: 'fechaHasta' },
  { key: 'fechaHasta', label: 'Fecha hasta', type: 'date', icon: 'calendar_today' },
];

/** Parámetro «Vigencia en procesos»: sus opciones son las columnas de vigencia de cada proceso. */
export const PARAMETRO_VIGENCIA_EN_PROCESOS = 'vigenciaProcesos';

const campo = (key: string): QueryReportParameterField => PARAMETROS.find((p) => p.key === key)!;

/** Parámetros de los roles de Relaciones Exteriores (Figma, «Parámetros de consulta»). */
const PARAMETROS_RREE: QueryReportParameterField[] = [
  campo('categoria'),
  campo('programa'),
  lista('tipoProducto', 'Tipo Producto / Proyecto', 'label'),
  campo('producto'),
  lista('tipoActividad', 'Tipo Actividad / Acción inversión / Obra', 'sell'),
  campo('actividad'),
  campo('finalidad'),
  campo('funcion'),
  campo('division'),
  campo('grupoFuncional'),
  {
    key: PARAMETRO_VIGENCIA_EN_PROCESOS,
    label: 'Vigencia en procesos',
    type: 'select-multiple',
    icon: 'event_note',
    options: [
      { value: 'vigenciaProgramacion', label: 'Programación' },
      { value: 'vigenciaGestion', label: 'Gestión' },
      { value: 'vigenciaEvaluacion', label: 'Evaluación' },
    ],
  },
  { ...campo('vigente'), label: 'Estado de vigencia' },
  campo('fechaDesde'),
  campo('fechaHasta'),
];

/**
 * Configuración de «Consultas y reportes» del clasificador programático, sin las columnas que se hayan ocultado. `rree`
 * cambia los parámetros por los de Relaciones Exteriores.
 */
export function configDeConsulta(ocultas: readonly string[], rree = false): QueryReportConfig {
  return {
    title: 'Consultas y reportes del clasificador programático',
    breadcrumbs: [{ label: 'Inicio', href: '/panel' }, { label: 'Clasificadores y catálogos', href: '/panel' }, { label: 'Clasificador programático' }],
    parameterFields: rree ? PARAMETROS_RREE : PARAMETROS,
    columns: COLUMNAS_CONSULTA.filter((c) => !ocultas.includes(c.key)),
    rowKey: 'recordId',
    excelLayouts: true,
    compact: true,
    charts: {
      kpis: [{ title: 'Total registros', aggregate: 'count', icon: 'app_registration' }],
      charts: [
        { title: 'Registros por categoría presupuestaria', type: 'donut', groupBy: 'categoria', aggregate: 'count', seriesName: 'Registros', categoryLabel: 'Categoría' },
        { title: 'Registros por función', type: 'bar', groupBy: 'funcion', aggregate: 'count', seriesName: 'Registros', categoryLabel: 'Función' },
      ],
    },
  };
}
