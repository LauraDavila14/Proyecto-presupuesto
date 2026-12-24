import type { QueryReportColumn, QueryReportParameters, QueryReportRow } from '../../../../shared/types/query-report.types';
import { FILAS_CONSULTA, PARAMETRO_VIGENCIA_EN_PROCESOS, valorDeParametro } from '../config/clasificador-programatico-consultas.config';
import { Reporte, TonoReporte, gruposDe, tramosDe } from './reporte-clasificador.util';

/** dd/mm/aaaa → aaaa-mm-dd, para comparar con lo que entrega el calendario. */
const aIso = (fecha: string): string => fecha.split('/').reverse().join('-');

/**
 * Registros que cumplen los parámetros. En las listas vale cualquiera de los elegidos; las fechas dejan los registros
 * vigentes en algún momento del rango (sin «Fecha hasta», el registro sigue vigente). «Vigencia en procesos» deja los
 * vigentes en alguno de los procesos elegidos.
 */
export function consultarClasificador(parametros: QueryReportParameters, filas: readonly QueryReportRow[] = FILAS_CONSULTA): QueryReportRow[] {
  const { fechaDesde, fechaHasta, [PARAMETRO_VIGENCIA_EN_PROCESOS]: procesos, ...listas } = parametros;
  return filas.filter((fila) => {
    const cumpleListas = Object.entries(listas).every(([clave, valores]) => !valores.length || (valores as string[]).includes(valorDeParametro(fila, clave)));
    const empieza = aIso(fila['fechaDesde']);
    const termina = fila['fechaHasta'] === '-' ? '' : aIso(fila['fechaHasta']);
    // Basta con que esté vigente en uno de los procesos elegidos.
    const cumpleProcesos = !procesos?.length || (procesos as string[]).some((columna) => fila[columna] === 'Si');
    return (
      cumpleListas &&
      cumpleProcesos &&
      (typeof fechaHasta !== 'string' || !fechaHasta || empieza <= fechaHasta) &&
      (typeof fechaDesde !== 'string' || !fechaDesde || !termina || termina >= fechaDesde)
    );
  });
}

function descargar(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(url);
}

type Rgb = [number, number, number];

/** Colores de las cabeceras en los archivos (un documento no usa los tokens de la interfaz). */
const COLORES: Record<TonoReporte, { grupo: Rgb; columna: Rgb }> = {
  azul: { grupo: [180, 198, 231], columna: [221, 235, 247] },
  rosado: { grupo: [226, 184, 213], columna: [242, 220, 235] },
  verde: { grupo: [198, 224, 180], columna: [226, 239, 218] },
};
const argb = (color: Rgb): string => 'FF' + color.map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase();

const nombreDeArchivo = (): string => `clasificador-programatico-${new Date().toISOString().slice(0, 10)}`;

/** CSV: las filas y columnas que muestra la tabla, sin formato. */
export function exportarCsv(columnas: readonly QueryReportColumn[], filas: readonly QueryReportRow[]): void {
  const escapar = (valor: string) => (/[",\n;]/.test(valor) ? `"${valor.replace(/"/g, '""')}"` : valor);
  const lineas = [columnas.map((c) => c.label), ...filas.map((fila) => columnas.map((c) => fila[c.key] ?? ''))];
  const contenido = lineas.map((linea) => linea.map(escapar).join(',')).join('\n');
  // BOM para que Excel abra bien las tildes.
  descargar(new Blob(['\ufeff' + contenido], { type: 'text/csv;charset=utf-8' }), `${nombreDeArchivo()}.csv`);
}

/** Excel con el contenido y los colores de la vista previa. Las librerías se cargan al exportar. */
export async function descargarExcel(reporte: Reporte): Promise<void> {
  const { Workbook } = await import('exceljs');
  const libro = new Workbook();
  const hoja = libro.addWorksheet('Clasificador programático');
  hoja.addRow([reporte.titulo.toUpperCase()]).font = { bold: true, size: 14 };
  hoja.addRow([reporte.subtitulo]);
  hoja.addRow([]);
  reporte.cabecera.forEach((linea) => hoja.addRow(['', linea]));
  hoja.addRow([]);

  const pintar = (celda: import('exceljs').Cell, color: Rgb) => {
    celda.font = { bold: true };
    celda.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(color) } };
  };
  const filaDeGrupos = hoja.addRow([]);
  for (const grupo of gruposDe(reporte.columnas)) {
    const celda = filaDeGrupos.getCell(grupo.desde + 1);
    celda.value = grupo.nombre.toUpperCase();
    pintar(celda, COLORES[grupo.tono].grupo);
    if (grupo.total > 1) hoja.mergeCells(filaDeGrupos.number, grupo.desde + 1, filaDeGrupos.number, grupo.desde + grupo.total);
  }
  const encabezado = hoja.addRow(reporte.columnas.map((c) => c.titulo.toUpperCase()));
  reporte.columnas.forEach((c, i) => pintar(encabezado.getCell(i + 1), COLORES[c.tono].columna));
  reporte.filas.forEach((fila) => (hoja.addRow(fila).alignment = { vertical: 'middle', wrapText: true }));
  reporte.columnas.forEach((c, i) => (hoja.getColumn(i + 1).width = Math.round(c.ancho * 14)));

  const buffer = await libro.xlsx.writeBuffer();
  descargar(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${nombreDeArchivo()}-${reporte.diseno}.xlsx`);
}

/** PDF apaisado: la cabecera y, debajo, cada tramo de columnas. */
export async function crearPdf(reporte: Reporte) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const pdf = new jsPDF({ orientation: 'landscape' });
  pdf.setFontSize(13);
  pdf.text(reporte.titulo.toUpperCase(), 14, 16);
  pdf.setFontSize(8);
  pdf.text(reporte.subtitulo, 14, 21);
  reporte.cabecera.forEach((linea, i) => pdf.text(linea, 40, 29 + i * 4.5));

  let y = 29 + reporte.cabecera.length * 4.5 + 2;
  for (const tramo of tramosDe(reporte)) {
    const encabezados = tramo.columnas.map((c) => ({ content: c.titulo.toUpperCase(), styles: { fillColor: COLORES[c.tono].columna } }));
    const grupos = gruposDe(tramo.columnas).map((g) => ({ content: g.nombre.toUpperCase(), colSpan: g.total, styles: { fillColor: COLORES[g.tono].grupo } }));
    const total = tramo.columnas.reduce((suma, c) => suma + c.ancho, 0);
    autoTable(pdf, {
      head: [grupos, encabezados],
      body: reporte.filas.map((fila) => tramo.indices.map((i) => fila[i])),
      startY: y,
      theme: 'grid',
      styles: { fontSize: 5.5, cellPadding: 1, valign: 'middle' },
      headStyles: { textColor: [30, 50, 90], halign: 'center', lineWidth: 0.1 },
      columnStyles: Object.fromEntries(tramo.columnas.map((c, i) => [i, { cellWidth: (269 * c.ancho) / total }])),
    });
    y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  }
  return pdf;
}

export async function descargarPdf(reporte: Reporte): Promise<void> {
  (await crearPdf(reporte)).save(`${nombreDeArchivo()}-${reporte.diseno}.pdf`);
}

/** Imprime el PDF del reporte desde un marco oculto, sin tocar la pantalla. */
export async function imprimirReporte(reporte: Reporte): Promise<void> {
  const url = URL.createObjectURL((await crearPdf(reporte)).output('blob'));
  document.querySelector('iframe[data-impresion]')?.remove();
  const marco = document.createElement('iframe');
  marco.setAttribute('data-impresion', '');
  marco.style.cssText = 'position:fixed;width:0;height:0;border:0';
  marco.onload = () => marco.contentWindow?.print();
  marco.src = url;
  document.body.appendChild(marco);
}
