import { CLASIFICADOR_PROGRAMATICO_DOCUMENTS_CONFIG } from './clasificador-programatico-documents.config';
import { historialDelRegistro } from './clasificador-programatico-historial';

describe('historialDelRegistro', () => {
  const filas = CLASIFICADOR_PROGRAMATICO_DOCUMENTS_CONFIG.recordRows;

  it('el primer registro tiene Modificación (0003) y Creación (0001), del más reciente al más antiguo', () => {
    const { entries } = historialDelRegistro(filas[0]);
    expect(entries.map((e) => [e.documentNumber, e.recordType])).toEqual([['0003', 'Modificación'], ['0001', 'Creación']]);
  });

  it('los demás registros solo tienen su Creación', () => {
    expect(historialDelRegistro(filas[1]).entries.map((e) => e.recordType)).toEqual(['Creación']);
  });

  it('arma la estructura con «código nombre» en mayúsculas y la vigencia sin fechas', () => {
    const [{ sections }] = historialDelRegistro(filas[0]).entries.slice(-1);
    const estructura = sections.find((s) => s.title === 'Estructura programática')!.fields;
    expect(estructura[0]).toEqual({ label: 'Categoría presupuestaria', value: 'PP - PROGRAMAS PRESUPUESTALES' });
    expect(estructura.map((f) => f.label)).toEqual(['Categoría presupuestaria', 'Programa presupuestal', 'Producto', 'Actividad']);
    expect(estructura[1].value).toMatch(/^0062 [A-ZÁÉÍÓÚÑ]/);
    const vigencia = sections.find((s) => s.title === 'Vigencia')!.fields;
    expect(vigencia.map((f) => f.value)).toEqual(['SI', '--/--/----', '--/--/----']);
  });

  it('un registro sin programa no muestra ese campo', () => {
    const ac = filas.find((f) => f['categoria'] === 'AC')!;
    const labels = historialDelRegistro(ac).entries[0].sections[0].fields.map((f) => f.label);
    expect(labels).not.toContain('Programa presupuestal');
  });

  it('la config lo declara para la pestaña Registros', () => {
    expect(CLASIFICADOR_PROGRAMATICO_DOCUMENTS_CONFIG.buildRecordHistory).toBe(historialDelRegistro);
  });
});
