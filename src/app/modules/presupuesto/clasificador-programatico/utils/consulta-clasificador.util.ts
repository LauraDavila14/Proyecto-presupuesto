import type { QueryReportColumn, QueryReportExcelLayout, QueryReportExportFormat, QueryReportParameters, QueryReportRow } from '../../../../shared/types/query-report.types';
import { FILAS_CONSULTA, valorDeParametro } from '../config/clasificador-programatico-consultas.config';
import { NOMBRE_CATEGORIA } from '../models/cadenas-programaticas.mock';

/** dd/mm/aaaa → aaaa-mm-dd, para comparar con lo que entrega el calendario. */
const aIso = (fecha: string): string => fecha.split('/').reverse().join('-');

/**
 * Registros que cumplen los parámetros. En las listas vale cualquiera de los elegidos; las fechas dejan los registros
 * vigentes en algún momento del rango (sin «Fecha hasta», el registro sigue vigente).
 */
export function consultarClasificador(parametros: QueryReportParameters): QueryReportRow[] {
  const { fechaDesde, fechaHasta, ...listas } = parametros;
  return FILAS_CONSULTA.filter((fila) => {
    const cumpleListas = Object.entries(listas).every(([clave, valores]) => !valores.length || (valores as string[]).includes(valorDeParametro(fila, clave)));
    const empieza = aIso(fila['fechaDesde']);
    const termina = fila['fechaHasta'] === '-' ? '' : aIso(fila['fechaHasta']);
    return (
      cumpleListas &&
      (typeof fechaHasta !== 'string' || !fechaHasta || empieza <= fechaHasta) &&
      (typeof fechaDesde !== 'string' || !fechaDesde || !termina || termina >= fechaDesde)
    );
  });
}

/** Columnas cuyo valor es un código con nombre: en el Excel lineal van en dos columnas. */
const CON_NOMBRE = ['categoria', 'programa', 'producto', 'actividad', 'funcion', 'division', 'grupoFuncional'];

/** Una fila por registro, con una sola cabecera y el código separado del nombre. */
export function tablaLineal(columnas: readonly QueryReportColumn[], filas: readonly QueryReportRow[]): { encabezados: string[]; valores: string[][] } {
  const encabezados = columnas.flatMap((c) => (CON_NOMBRE.includes(c.key) ? [`${c.label} código`, `${c.label} nombre`] : [c.label]));
  const valores = filas.map((fila) =>
    columnas.flatMap((c) => {
      const valor = fila[c.key] ?? '-';
      if (!CON_NOMBRE.includes(c.key)) return [valor];
      const texto = valorDeParametro(fila, c.key);
      const completo = c.key === 'categoria' ? `${valor} ${NOMBRE_CATEGORIA[valor] ?? ''}`.trim() : texto;
      const nombre = completo.startsWith(valor) ? completo.slice(valor.length).replace(/^[.\s-]+/, '') : '';
      return [valor, nombre || '-'];
    }),
  );
  return { encabezados, valores };
}

/** Grupos contiguos de la cabecera: nombre, primera columna (desde 1) y última. */
export function gruposDeCabecera(columnas: readonly QueryReportColumn[]): { nombre: string; desde: number; hasta: number }[] {
  return columnas.reduce<{ nombre: string; desde: number; hasta: number }[]>((grupos, c, i) => {
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.nombre === (c.group ?? '')) ultimo.hasta = i + 1;
    else grupos.push({ nombre: c.group ?? '', desde: i + 1, hasta: i + 1 });
    return grupos;
  }, []);
}

function descargar(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(url);
}

/** Genera el archivo de «Exportar» con las filas y columnas que muestra la tabla. Las librerías se cargan al exportar. */
export async function exportarClasificador(
  formato: QueryReportExportFormat,
  columnas: readonly QueryReportColumn[],
  filas: readonly QueryReportRow[],
  diseno: QueryReportExcelLayout = 'natural',
): Promise<void> {
  const nombre = `clasificador-programatico-${new Date().toISOString().slice(0, 10)}`;
  const encabezados = columnas.map((c) => c.label);
  const valores = filas.map((fila) => columnas.map((c) => fila[c.key] ?? ''));

  if (formato === 'csv') {
    const escapar = (valor: string) => (/[",\n;]/.test(valor) ? `"${valor.replace(/"/g, '""')}"` : valor);
    const contenido = [encabezados, ...valores].map((linea) => linea.map(escapar).join(',')).join('\n');
    // BOM para que Excel abra bien las tildes.
    descargar(new Blob(['\ufeff' + contenido], { type: 'text/csv;charset=utf-8' }), `${nombre}.csv`);
    return;
  }

  if (formato === 'excel') {
    const { Workbook } = await import('exceljs');
    const libro = new Workbook();
    const hoja = libro.addWorksheet('Clasificador programático');
    if (diseno === 'lineal') {
      const lineal = tablaLineal(columnas, filas);
      hoja.addRow(lineal.encabezados).font = { bold: true };
      lineal.valores.forEach((fila) => hoja.addRow(fila));
      hoja.columns.forEach((c) => (c.width = 22));
    } else {
      const grupos = gruposDeCabecera(columnas);
      hoja.addRow(columnas.map((c) => c.group ?? '')).font = { bold: true };
      hoja.addRow(encabezados).font = { bold: true };
      grupos.filter((g) => g.hasta > g.desde).forEach((g) => hoja.mergeCells(1, g.desde, 1, g.hasta));
      hoja.getRow(1).alignment = { horizontal: 'center' };
      valores.forEach((fila) => hoja.addRow(fila));
      hoja.columns.forEach((c) => (c.width = 16));
    }
    const buffer = await libro.xlsx.writeBuffer();
    descargar(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${nombre}-${diseno}.xlsx`);
    return;
  }

  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const pdf = new jsPDF({ orientation: 'landscape' });
  pdf.setFontSize(14);
  pdf.text('Consulta del clasificador programático', 14, 16);
  const grupos = gruposDeCabecera(columnas).map((g) => ({ content: g.nombre, colSpan: g.hasta - g.desde + 1 }));
  autoTable(pdf, { head: [grupos, encabezados], body: valores, startY: 22, styles: { fontSize: 7 } });
  pdf.save(`${nombre}.pdf`);
}
