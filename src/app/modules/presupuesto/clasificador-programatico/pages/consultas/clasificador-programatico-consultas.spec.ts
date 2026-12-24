import { FILAS_CONSULTA_DGPP } from '../../config/clasificador-programatico-consultas.config';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { COLUMNAS_CONSULTA, configDeConsulta } from '../../config/clasificador-programatico-consultas.config';
import { CLAVE_FAVORITOS } from '../../utils/favoritos-consulta.util';
import { consultarClasificador } from '../../utils/consulta-clasificador.util';
import { armarReporte, gruposDe, tramosDe } from '../../utils/reporte-clasificador.util';
import { ClasificadorProgramaticoConsultasComponent } from './clasificador-programatico-consultas.component';

describe('Consultas del clasificador programático', () => {
  beforeEach(() => localStorage.removeItem(CLAVE_FAVORITOS));
  afterAll(() => localStorage.removeItem(CLAVE_FAVORITOS));

  const ejemplo = { categoria: ['PP', 'AC', 'APNOP'], fechaDesde: '2026-06-15', fechaHasta: '2026-06-18' };

  it('tiene los 14 parámetros del diseño', () => {
    expect(configDeConsulta([]).parameterFields.length).toBe(14);
  });

  it('filtra por cualquiera de los elegidos y por vigencia en el rango de fechas', () => {
    expect(consultarClasificador(ejemplo).length).toBe(10);
    expect(consultarClasificador({ categoria: ['AC'] }).length).toBe(4);
    expect(consultarClasificador({ fechaDesde: '2020-01-01', fechaHasta: '2020-12-31' }).length).toBe(0);
  });

  it('el reporte separa código y nombre, agrupa la cabecera y no incluye las columnas ocultas', () => {
    const filas = consultarClasificador({ categoria: ['PP'] });
    const reporte = armarReporte('natural', COLUMNAS_CONSULTA, filas, { categoria: ['PP'] });
    expect(reporte.columnas.slice(1, 5).map((c) => c.titulo)).toEqual(['Código categoría presupuestaria', 'Categoría presupuestaria', 'Código programa presupuestal', 'Programa presupuestal']);
    expect(reporte.filas[0].slice(0, 4)).toEqual(['111110008001', '01', 'PROGRAMA PRESUPUESTAL', '0062']);
    expect(reporte.filas.every((f) => f.length === reporte.columnas.length)).toBeTrue();
    expect(gruposDe(reporte.columnas).map((g) => g.nombre)).toContain('Datos de la inversión (consulta – DGPMI)');
    expect(tramosDe(reporte).length).toBe(4);
    expect(reporte.cabecera[2]).toContain('Categoría: PP · Estado de Vigencia: TODOS');

    const sinPrograma = armarReporte('lineal', COLUMNAS_CONSULTA.filter((c) => c.key !== 'programa'), filas, {});
    expect(sinPrograma.titulo).toContain('Vista Lineal');
    expect(sinPrograma.columnas.map((c) => c.titulo)).not.toContain('Programa presupuestal');

    const lineal = armarReporte('lineal', COLUMNAS_CONSULTA, filas, {});
    expect(lineal.filas[0].slice(1, 3)).toEqual(['01 - PROGRAMA PRESUPUESTAL', lineal.filas[0][2]]);
    expect(lineal.filas[0][2]).toContain('0062 - OPTIMIZACIÓN');
    expect(tramosDe(lineal).map((t) => [t.columnas[0].titulo, t.columnas.at(-1)!.titulo])).toEqual([
      ['Código entidad / pliego, UE y mancomunidades', 'Actividad'],
      ['Acción de inversión', 'Grupo funcional'],
      ['P', 'Código margesí de bienes'],
    ]);
    expect(lineal.columnas.filter((c) => c.tono === 'verde').length).toBe(8);
    expect(gruposDe(lineal.columnas).map((g) => g.nombre)).toContain('Estructura programática');
  });

  it('PDF y Excel abren la vista previa paginada, que se cierra con la X', () => {
    TestBed.configureTestingModule({ imports: [ClasificadorProgramaticoConsultasComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ClasificadorProgramaticoConsultasComponent);
    const el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    fixture.componentInstance.exportar({ format: 'excel', layout: 'lineal', parameters: ejemplo, rows: consultarClasificador(ejemplo) });
    fixture.detectChanges();
    expect(el.textContent).toContain('Reporte lineal del clasificador programático');
    expect(el.querySelector('[data-pagina]')!.textContent).toContain('1');
    expect(el.querySelector('[data-pagina]')!.textContent).toContain('de 2');

    (el.querySelector('[aria-label="Cerrar vista previa"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('siaf-vista-previa-reporte')).toBeNull();
  });

  it('muestra parámetros aplicados con el rango en una tarjeta, oculta columnas y ofrece los dos Excel', () => {
    TestBed.configureTestingModule({ imports: [ClasificadorProgramaticoConsultasComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ClasificadorProgramaticoConsultasComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Aún no se encontraron resultados');

    const pagina = fixture.debugElement.children[0].componentInstance;
    pagina.aplicar(ejemplo);
    fixture.detectChanges();
    expect(el.textContent).toContain('PP, AC, APNOP');
    expect(el.textContent).toContain('15/06/2026 - 18/06/2026');
    expect(el.querySelectorAll('tbody tr').length).toBe(10);
    expect(pagina.menuExportacion()[0].children.map((o: { label: string }) => o.label)).toEqual(['Natural', 'Lineal']);

    fixture.componentInstance.aplicarColumnas(['finalidad']);
    fixture.detectChanges();
    expect(el.querySelectorAll('tbody tr:first-child td').length).toBe(COLUMNAS_CONSULTA.length - 1);
  });

  it('guarda un favorito, lo marca y aplica el predeterminado al volver a entrar', async () => {
    TestBed.configureTestingModule({ imports: [ClasificadorProgramaticoConsultasComponent], providers: [provideRouter([])] });
    const primera = TestBed.createComponent(ClasificadorProgramaticoConsultasComponent);
    primera.detectChanges();
    primera.debugElement.children[0].componentInstance.aplicar(ejemplo);
    primera.componentInstance.abrirFavoritos();
    expect(primera.componentInstance.resumen()?.campos).toBe(3);
    expect(primera.componentInstance.resumen()?.parametros.map((p) => p.label)).toEqual(['Categoría presupuestaria', 'Fecha']);
    primera.componentInstance.guardarFavorito({ descripcion: 'Consulta', predeterminado: true });
    primera.detectChanges();
    expect((primera.nativeElement as HTMLElement).querySelector('[data-favorito-activo]')?.textContent).toContain('Consulta');
    primera.destroy();

    const segunda = TestBed.createComponent(ClasificadorProgramaticoConsultasComponent);
    segunda.detectChanges();
    await segunda.whenStable();
    segunda.detectChanges();
    const el = segunda.nativeElement as HTMLElement;
    expect(el.querySelectorAll('tbody tr').length).toBe(10);
    expect(el.querySelector('[data-favorito-activo]')).not.toBeNull();

    segunda.componentInstance.eliminarFavorito(segunda.componentInstance.favoritos()[0].id);
    segunda.detectChanges();
    expect(el.querySelector('[data-favorito-activo]')).toBeNull();
  });

  it('filtra con las condiciones, actualiza el total y las guarda en el favorito', () => {
    TestBed.configureTestingModule({ imports: [ClasificadorProgramaticoConsultasComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ClasificadorProgramaticoConsultasComponent);
    const pantalla = fixture.componentInstance;
    fixture.detectChanges();
    fixture.debugElement.children[0].componentInstance.aplicar(ejemplo);

    pantalla.aplicarFiltros([{ campo: 'anio', operador: 'igual', valor: '2026' }]);
    expect(pantalla.resultado()?.rows.length).toBe(10);
    pantalla.aplicarFiltros([{ campo: 'categoria', operador: 'igual', valor: 'ac' }, { campo: 'tipoActividad', operador: 'contiene', valor: 'inversion' }]);
    expect(pantalla.resultado()?.rows.length).toBe(1);
    expect(pantalla.resultado()?.summary?.description).toBe('1');

    pantalla.guardarFavorito({ descripcion: 'Filtrada', predeterminado: false });
    pantalla.aplicarFiltros([]);
    expect(pantalla.resultado()?.rows.length).toBe(10);
    pantalla.aplicarFavorito(pantalla.favoritos()[0]);
    expect(pantalla.resultado()?.rows.length).toBe(1);
  });

  it('muestra una etiqueta por filtro y su × quita solo ese filtro', () => {
    TestBed.configureTestingModule({ imports: [ClasificadorProgramaticoConsultasComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ClasificadorProgramaticoConsultasComponent);
    const el = fixture.nativeElement as HTMLElement;
    const etiquetas = () => Array.from(el.querySelectorAll('[data-filtro-activo]')).map((t) => t.textContent!.replace('filter_list', '').replace('close', '').trim());
    fixture.detectChanges();
    fixture.debugElement.children[0].componentInstance.aplicar(ejemplo);
    fixture.componentInstance.aplicarFiltros([{ campo: 'anio', operador: 'igual', valor: '2026' }, { campo: 'categoria', operador: 'distinto', valor: 'AC' }]);
    fixture.detectChanges();
    expect(etiquetas()).toEqual(['Año: 2026', 'Cat. pres. ≠ AC']);
    expect(el.querySelectorAll('tbody tr').length).toBe(6);

    (el.querySelectorAll('[data-filtro-activo] [data-tag-quitar]')[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(etiquetas()).toEqual(['Año: 2026']);
    expect(el.querySelectorAll('tbody tr').length).toBe(10);
  });
});

describe('Parámetros de consulta de Relaciones Exteriores', () => {
  it('suman los tipos y juntan la vigencia en procesos', () => {
    expect(configDeConsulta([], 'rree').parameterFields.map((c) => c.label)).toEqual([
      'Categoría presupuestaria', 'Programa', 'Tipo Producto / Proyecto', 'Producto / Proyecto', 'Tipo Actividad / Acción inversión / Obra',
      'Actividad / Acción inversión / Obra', 'Finalidad', 'Función', 'División funcional', 'Grupo funcional', 'Vigencia en procesos',
      'Estado de vigencia', 'Fecha desde', 'Fecha hasta',
    ]);
    expect(configDeConsulta([]).parameterFields.map((c) => c.label)).toContain('Programación');
  });

  it('filtran por tipo y por vigencia en alguno de los procesos', () => {
    const obras = consultarClasificador({ tipoActividad: ['OBRA'], vigenciaProcesos: ['vigenciaGestion'] });
    expect(obras.length).toBeGreaterThan(0);
    expect(obras.every((f) => f['tipoActividad'] === 'OBRA')).toBeTrue();
  });
});

describe('Parámetros de consulta de quien crea en la DGPP', () => {
  it('son proceso, categoría, ámbito y entidades, y la grilla muestra la entidad', () => {
    const config = configDeConsulta([], 'dgpp');
    expect(config.parameterFields.map((c) => c.label)).toEqual(['Proceso', 'Categoría presupuestaria', 'Ámbito de aplicación institucional', 'Entidades']);
    expect(config.columns.slice(0, 2).map((c) => c.key)).toEqual(['pliego', 'unidad']);
  });

  it('filtran por ámbito y por entidad', () => {
    const locales = consultarClasificador({ ambito: ['GL'] }, FILAS_CONSULTA_DGPP);
    expect(locales.length).toBe(3);
    expect(consultarClasificador({ entidad: [locales[0]['entidad']] }, FILAS_CONSULTA_DGPP).length).toBe(1);
  });
});

