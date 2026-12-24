import type { QueryReportColumn, QueryReportExcelLayout, QueryReportParameters, QueryReportRow } from '../../../../shared/types/query-report.types';
import { etiquetaDe } from '../pages/solicitud/ver-clasificador/etiquetas-registro';

/** Color de la cabecera de un grupo: el mismo en la vista previa, el PDF y el Excel. */
export type TonoReporte = 'azul' | 'rosado' | 'verde';

export interface ColumnaReporte {
  titulo: string;
  grupo: string;
  tono: TonoReporte;
  /** Parte de la tabla en la que va: las columnas no entran en una sola hoja. */
  tramo: 1 | 2 | 3 | 4;
  /** Ancho relativo dentro de su tramo. */
  ancho: number;
  /** Código del nombre que le sigue: en la vista lineal van juntos en una columna. */
  esCodigo?: boolean;
  valor: (fila: QueryReportRow) => string;
}

export interface Reporte {
  diseno: QueryReportExcelLayout;
  titulo: string;
  subtitulo: string;
  /** Entidad, resumen de lo consultado y fecha de emisión. */
  cabecera: string[];
  columnas: ColumnaReporte[];
  filas: string[][];
}

export const ENTIDAD = ['111110008000 - M. DE RELACIONES EXTERIORES', '111110008001 - M. DE RELACIONES EXTERIORES - SECRETARÍA GENERAL'];
const CODIGO_UNIDAD = '111110008001';

const CATEGORIAS: Record<string, [string, string]> = {
  PP: ['01', 'PROGRAMA PRESUPUESTAL'],
  AC: ['02', 'ACCIONES CENTRALES'],
  APNOP: ['03', 'ASIGNACIONES PRESUPUESTARIAS QUE NO RESULTAN EN PRODUCTOS'],
};

/** Nombre del concepto, sin el código que lo antecede. */
function nombreDe(fila: QueryReportRow, clave: string): string {
  const codigo = fila[clave] ?? '-';
  const etiqueta = etiquetaDe(fila, clave);
  return codigo !== '-' && etiqueta.startsWith(codigo) ? etiqueta.slice(codigo.length).replace(/^[.\s-]+/, '').toUpperCase() : '';
}

/** Par «código» y «nombre» de un nivel; sin dato (o si el registro es de otro tipo) va 0 y el texto «SIN …». */
function par(
  base: Pick<ColumnaReporte, 'grupo' | 'tono' | 'tramo'>,
  [tituloCodigo, titulo]: [string, string],
  clave: string,
  sin: string,
  aplica: (fila: QueryReportRow) => boolean = () => true,
): ColumnaReporte[] {
  const tiene = (fila: QueryReportRow) => aplica(fila) && (fila[clave] ?? '-') !== '-';
  return [
    { ...base, titulo: tituloCodigo, ancho: 1, esCodigo: true, valor: (f) => (tiene(f) ? f[clave] : '0') },
    { ...base, titulo, ancho: 2.4, valor: (f) => (tiene(f) ? nombreDe(f, clave) || '—' : sin) },
  ];
}

const simple = (base: Pick<ColumnaReporte, 'grupo' | 'tono' | 'tramo'>, titulo: string, ancho: number, valor: ColumnaReporte['valor']): ColumnaReporte => ({
  ...base,
  titulo,
  ancho,
  valor,
});

const estructura = (tramo: 1 | 2) => ({ grupo: 'Estructura programática', tono: 'azul' as const, tramo });
const funcional = (tramo: 2 | 3) => ({ grupo: 'Clasificador funcional', tono: 'azul' as const, tramo });
const PROCESOS = { grupo: 'Vigencia en procesos', tono: 'rosado' as const, tramo: 3 as const };
const VIGENCIA = { grupo: 'Vigencia', tono: 'rosado' as const, tramo: 3 as const };
const INVERSION = { grupo: 'Datos de la inversión (consulta – DGPMI)', tono: 'verde' as const, tramo: 4 as const };

/** Columnas del reporte que dependen de cada columna de la grilla: al ocultarla, tampoco salen. */
const POR_COLUMNA: Record<string, ColumnaReporte[]> = {
  categoria: [
    { ...simple(estructura(1), 'Código categoría presupuestaria', 1, (f) => CATEGORIAS[f['categoria']]?.[0] ?? '—'), esCodigo: true },
    simple(estructura(1), 'Categoría presupuestaria', 1.6, (f) => CATEGORIAS[f['categoria']]?.[1] ?? f['categoria']),
  ],
  programa: par(estructura(1), ['Código programa presupuestal', 'Programa presupuestal'], 'programa', 'SIN PROGRAMA'),
  producto: [
    ...par(estructura(1), ['Código producto', 'Producto'], 'producto', 'SIN PRODUCTO', (f) => f['tipoProducto'] === 'PRODUCTO'),
    ...par(estructura(1), ['Código proyecto (CUI)', 'Proyecto (CUI)'], 'producto', 'SIN PROYECTO', (f) => f['tipoProducto'] === 'PROYECTO'),
  ],
  actividad: [
    ...par(estructura(2), ['Código actividad', 'Actividad'], 'actividad', 'SIN ACTIVIDAD', (f) => f['tipoActividad'] === 'ACTIVIDAD'),
    ...par(estructura(2), ['Código acción de inversión', 'Acción de inversión'], 'actividad', 'SIN ACCIÓN DE INVERSIÓN', (f) => f['tipoActividad'] === 'ACCIÓN INVERSIÓN'),
    ...par(estructura(2), ['Código obra', 'Obra'], 'actividad', 'SIN OBRA', (f) => f['tipoActividad'] === 'OBRA'),
  ],
  finalidad: par(estructura(2), ['Código finalidad', 'Finalidad'], 'finalidad', 'SIN FINALIDAD'),
  funcion: [
    { ...simple(funcional(2), 'Código función', 1, (f) => f['funcion']), esCodigo: true },
    simple(funcional(3), 'Función', 2.4, (f) => nombreDe(f, 'funcion') || '—'),
  ],
  division: par(funcional(3), ['Código división funcional', 'División funcional'], 'division', '—'),
  grupoFuncional: par(funcional(3), ['Código grupo funcional', 'Grupo funcional'], 'grupoFuncional', '—'),
  vigenciaProgramacion: [simple(PROCESOS, 'P', 0.5, (f) => f['vigenciaProgramacion'].toUpperCase())],
  vigenciaGestion: [simple(PROCESOS, 'G', 0.5, (f) => f['vigenciaGestion'].toUpperCase())],
  vigenciaEvaluacion: [simple(PROCESOS, 'E', 0.5, (f) => f['vigenciaEvaluacion'].toUpperCase())],
  vigente: [simple(VIGENCIA, 'Estado de vigencia', 1, (f) => f['vigente'].toUpperCase())],
  fechaDesde: [simple(VIGENCIA, 'Fecha de vigencia desde', 1.2, (f) => (f['fechaDesde'] === '-' ? '' : f['fechaDesde']))],
  fechaHasta: [simple(VIGENCIA, 'Fecha de vigencia hasta', 1.2, (f) => (f['fechaHasta'] === '-' ? '' : f['fechaHasta']))],
};

const DATOS_DE_INVERSION = [
  'Fase del ciclo de inversión',
  'Código tipo de inversión',
  'Tipo de inversión',
  'Código tipo de efecto',
  'Tipo de efecto',
  'Código modalidad de ejecución',
  'Modalidad de ejecución',
  'Código tipo de factor productivo',
  'Tipo de factor productivo',
  'Código unidad productora',
  'Unidad productora',
  'Activo estratégico',
  'Código margesí de bienes',
];

/** Los registros no traen datos de inversión: uno de ejemplo los muestra completos y el resto va sin datos. */
const INVERSION_DE_EJEMPLO: Record<string, string[]> = {
  'reg-3': ['FUNCIONAMIENTO', '', '—', '', '—', '', '—', '2', 'INFRAESTRUCTURA', 'UP-P02', 'EMBAJADA DEL PERÚ EN PANAMÁ', 'INMUEBLE (EDIFICACIÓN) DE LA EMBAJADA – CUI DE ORIGEN 2732524', 'CUS 104532 (ilustrativo)'],
};
const SIN_INVERSION = ['No aplica', '', '—', '', '—', '', '—', '', '—', '', '—', '—', '—'];

const COLUMNAS_DE_INVERSION: ColumnaReporte[] = DATOS_DE_INVERSION.map((titulo, i) => ({
  ...simple(INVERSION, titulo, titulo.startsWith('Código') ? 0.8 : 1.5, (f) => (INVERSION_DE_EJEMPLO[f['recordId']] ?? SIN_INVERSION)[i]),
  // El margesí es un dato propio, no el código de la columna que sigue.
  esCodigo: titulo.startsWith('Código') && titulo !== 'Código margesí de bienes',
}));

/** Vista lineal: cada código se junta con su nombre («0062 - …») y las columnas se reparten en tres tramos. */
function aLineal(columnas: readonly ColumnaReporte[]): ColumnaReporte[] {
  const juntas = columnas.flatMap((columna, i) => {
    if (columna.esCodigo) return [];
    const codigo = columnas[i - 1]?.esCodigo ? columnas[i - 1] : null;
    if (!codigo) return [columna];
    const valor = (fila: QueryReportRow) => [codigo.valor(fila), columna.valor(fila)].filter(Boolean).join(' - ');
    return [{ ...columna, valor }];
  });
  return juntas.map((c): ColumnaReporte => {
    if (c.tono !== 'azul') return { ...c, tramo: 3 };
    return { ...c, tramo: c.tramo === 1 || c.titulo === 'Actividad' ? 1 : 2 };
  });
}

const fecha = (iso: string): string => iso.split('-').reverse().join('/');

/** «Categoría: TODAS · Estado de Vigencia: TODOS · …», según los parámetros de la consulta. */
export function resumenDeConsulta(parametros: QueryReportParameters): string {
  const lista = (clave: string): string[] => {
    const valor = parametros[clave];
    return Array.isArray(valor) ? valor : [];
  };
  const categorias = lista('categoria');
  const procesos = [
    ['vigenciaProgramacion', 'P'],
    ['vigenciaGestion', 'G'],
    ['vigenciaEvaluacion', 'E'],
  ].flatMap(([clave, sigla]) => {
    // O se eligió Si / No en el proceso, o el proceso en «Vigencia en procesos».
    if (lista(clave).length) return [`${sigla} ${lista(clave).join('/').toUpperCase()}`];
    return lista('vigenciaProcesos').includes(clave) ? [sigla] : [];
  });
  const { fechaDesde, fechaHasta } = parametros;
  const desde = typeof fechaDesde === 'string' && fechaDesde ? fecha(fechaDesde) : '';
  const hasta = typeof fechaHasta === 'string' && fechaHasta ? fecha(fechaHasta) : '';
  return [
    `Categoría: ${categorias.length && categorias.length < 3 ? categorias.join(', ') : 'TODAS'}`,
    `Estado de Vigencia: ${lista('vigente').join(', ').toUpperCase() || 'TODOS'}`,
    `Vigencia en Procesos: ${procesos.join(', ') || 'TODOS'}`,
    ...(lista('ambito').length ? [`Ámbito: ${lista('ambito').join(', ')}`] : []),
    ...(lista('entidad').length ? [`Entidades: ${lista('entidad').length}`] : []),
    `Rango de fechas: ${desde || hasta ? `${desde || '—'} al ${hasta || '—'}` : '—'}`,
  ].join(' · ');
}

/** Arma el reporte con las filas y las columnas que muestra la grilla. */
export function armarReporte(
  diseno: QueryReportExcelLayout,
  visibles: readonly QueryReportColumn[],
  filas: readonly QueryReportRow[],
  parametros: QueryReportParameters,
  emitido = new Date(),
): Reporte {
  // Con varias entidades (la consulta de la DGPP), cada fila lleva la suya.
  const porEntidad = visibles.some((c) => c.key === 'unidad');
  const base = { grupo: 'Institucional', tono: 'azul' as const, tramo: 1 as const };
  const institucional = porEntidad
    ? [
        simple(base, 'Código entidad / pliego, UE y mancomunidades', 1.4, (f) => f['codigo']),
        simple(base, 'Entidad / Pliego', 2.4, (f) => f['pliego']),
        simple(base, 'Unidad ejecutora', 2, (f) => f['unidad']),
      ]
    : [simple(base, 'Código entidad / pliego, UE y mancomunidades', 1.4, () => CODIGO_UNIDAD)];
  const columnas = [...institucional, ...visibles.flatMap((c) => POR_COLUMNA[c.key] ?? []), ...COLUMNAS_DE_INVERSION];
  columnas.sort((a, b) => a.tramo - b.tramo);
  const finales = diseno === 'lineal' ? aLineal(columnas) : columnas;
  const vista = diseno === 'natural' ? 'Natural' : 'Lineal';
  return {
    diseno,
    titulo: `Reporte del clasificador programático – Vista ${vista}`,
    subtitulo:
      diseno === 'natural'
        ? 'Código y nombre de cada componente en columnas separadas (formato Excel, PDF y CSV).'
        : 'Código y nombre de cada componente en una sola columna «código - nombre» (formato Excel, PDF y CSV).',
    cabecera: [...(porEntidad ? ['DIRECCIÓN GENERAL DE PRESUPUESTO PÚBLICO'] : ENTIDAD), resumenDeConsulta(parametros), emitido.toLocaleString('es-PE', { hour12: false }).replace(',', '')],
    columnas: finales,
    filas: filas.map((fila) => finales.map((c) => c.valor(fila))),
  };
}

/** Columnas contiguas del mismo grupo, con la posición de la primera (desde 0). */
export function gruposDe(columnas: readonly ColumnaReporte[]): { nombre: string; tono: TonoReporte; desde: number; total: number }[] {
  return columnas.reduce<{ nombre: string; tono: TonoReporte; desde: number; total: number }[]>((grupos, c, i) => {
    const ultimo = grupos.at(-1);
    if (ultimo?.nombre === c.grupo) ultimo.total++;
    else grupos.push({ nombre: c.grupo, tono: c.tono, desde: i, total: 1 });
    return grupos;
  }, []);
}

/** Las columnas de cada tramo, con su posición en las filas; los tramos sin columnas no salen. */
export function tramosDe(reporte: Reporte): { columnas: ColumnaReporte[]; indices: number[] }[] {
  return [1, 2, 3, 4]
    .map((tramo) => {
      const indices = reporte.columnas.flatMap((c, i) => (c.tramo === tramo ? [i] : []));
      return { indices, columnas: indices.map((i) => reporte.columnas[i]) };
    })
    .filter((t) => t.indices.length);
}

export const FILAS_POR_PAGINA = 7;
