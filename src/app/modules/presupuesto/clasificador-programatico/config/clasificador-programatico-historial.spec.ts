import { tipoDeActividad, tipoDeProducto } from '../models/clasificador-programatico.model';
import { CLASIFICADOR_PROGRAMATICO_DOCUMENTS_CONFIG } from './clasificador-programatico-documents.config';
import { historialDelDocumento, historialDelRegistro } from './clasificador-programatico-historial';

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
    expect(estructura[1].value).toMatch(/^0062\. [A-ZÁÉÍÓÚÑ]/);
    const vigencia = sections.find((s) => s.title === 'Vigencia')!.fields;
    expect(vigencia.map((f) => f.value)).toEqual(['SI', '26/08/2025', '--/--/----']);
    expect(vigencia.some((f) => f.note)).toBe(false);
  });

  it('la Modificación se titula «Modificación del clasificador» y suma la sección Procesos con lo que cambió resaltado', () => {
    const [modificacion, creacion] = historialDelRegistro(filas[0]).entries;
    expect(modificacion.detailTitle).toBe('Modificación del clasificador');
    expect(creacion.detailTitle).toBe('Registro de clasificador');
    expect(creacion.sections.some((s) => s.title === 'Procesos')).toBe(false);
    expect(modificacion.sections.map((s) => s.title)).toEqual(['Estructura programática', 'Clasificador funcional', 'Procesos', 'Vigencia']);
    const procesos = modificacion.sections.find((s) => s.title === 'Procesos')!.fields;
    expect(procesos.map((f) => f.value)).toEqual(['PROGRAMACIÓN', 'NO', 'GESTIÓN', 'SI', 'EVALUACIÓN', 'SI']);
    expect(procesos.filter((f) => f.highlight).map((f) => f.value)).toEqual(['NO', 'SI']);
  });

  it('un registro sin programa no muestra ese campo', () => {
    const ac = filas.find((f) => f['categoria'] === 'AC')!;
    const labels = historialDelRegistro(ac).entries[0].sections[0].fields.map((f) => f.label);
    expect(labels).not.toContain('Programa presupuestal');
  });

  it('la config lo declara para la pestaña Registros', () => {
    expect(CLASIFICADOR_PROGRAMATICO_DOCUMENTS_CONFIG.buildRecordHistory).toBe(historialDelRegistro);
  });

  it('el historial del documento muestra los pasos de Relaciones Exteriores, del más reciente al más antiguo', () => {
    const fila = CLASIFICADOR_PROGRAMATICO_DOCUMENTS_CONFIG.documentRows[0];
    const historial = historialDelDocumento(fila) as { compacto: boolean; mayusculas: boolean; staticRows: { usuario: string; rol: string; estado: string }[] };
    expect([historial.compacto, historial.mayusculas]).toEqual([true, true]);
    expect(historial.staticRows.map((f) => [f.estado, f.usuario])).toEqual([
      ['APROBADO', 'Mario Cárdenas León'],
      ['VALIDADO', 'Elena Paredes Campos'],
      ['REVISADO', 'Jorge Salas Vega'],
      ['VERIFICADO', 'Rosa Quispe Huamán'],
      ['ELABORADO', 'Rosa Quispe Huamán'],
    ]);
    expect(historial.staticRows[1].rol).toBe('DGPP');
  });

  it('la pestaña Documentos no muestra Documento ni Sistema, filtra por Fecha de registro, y sus filas están Aprobadas', () => {
    const cfg = CLASIFICADOR_PROGRAMATICO_DOCUMENTS_CONFIG;
    expect(cfg.documentColumns.map((c) => c.label)).toEqual(['Número solicitud', 'Tipo de acción', 'Estado', 'Fecha de registro', 'Unidad ejecutora', 'Ente rector']);
    expect(cfg.documentRows.map((f) => f['enteRector'])).toEqual(['-', '-', '-', 'DGPP', '-']);
    expect(cfg.documentRows.every((f) => f['entity'] === 'Ministerio de Relaciones Exteriores' && !!f['solicitudId'])).toBe(true);
    expect(cfg.documentFilter2?.label).toBe('Fecha de registro');
    expect(cfg.documentRows.every((f) => f['status'] === 'Aprobado')).toBe(true);
    expect(cfg.contenidoEnMayusculas).toBe(true);
    expect(cfg.buildDocumentHistory).toBe(historialDelDocumento);
  });
});

describe('tipos de producto y de actividad en las grillas de la solicitud', () => {
  it('distingue producto o proyecto, y actividad, acción de inversión u obra', () => {
    expect(tipoDeProducto(true, false)).toBe('PRODUCTO');
    expect(tipoDeProducto(true, true)).toBe('PROYECTO');
    expect(tipoDeProducto(false, false)).toBe('-');
    expect(tipoDeActividad(false, 'Atención de trámites')).toBe('ACTIVIDAD');
    expect(tipoDeActividad(true, 'Expediente técnico')).toBe('ACCIÓN INVERSIÓN');
    expect(tipoDeActividad(true, 'Supervisión de obra')).toBe('ACCIÓN INVERSIÓN');
    expect(tipoDeActividad(true, 'Construcción de infraestructura')).toBe('OBRA');
    expect(tipoDeActividad(true, 'Terreno', 'Obra')).toBe('OBRA');
  });
});
