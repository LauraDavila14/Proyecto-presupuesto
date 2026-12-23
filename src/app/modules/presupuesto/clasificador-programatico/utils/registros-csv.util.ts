/** Arma el CSV de los registros del clasificador (con BOM, para que Excel abra bien las tildes) y lo descarga. */
export function descargarRegistrosCsv(nombre: string, encabezados: string[], filas: string[][]): void {
  const escapar = (valor: string) => (/[",\n;]/.test(valor) ? `"${valor.replace(/"/g, '""')}"` : valor);
  const contenido = [encabezados, ...filas].map((linea) => linea.map(escapar).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + contenido], { type: 'text/csv;charset=utf-8' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `${nombre}.csv`;
  enlace.click();
  URL.revokeObjectURL(url);
}
