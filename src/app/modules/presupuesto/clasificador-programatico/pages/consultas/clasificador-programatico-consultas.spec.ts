import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { COLUMNAS_CONSULTA, configDeConsulta } from '../../config/clasificador-programatico-consultas.config';
import { CLAVE_FAVORITOS } from '../../utils/favoritos-consulta.util';
import { consultarClasificador, gruposDeCabecera, tablaLineal } from '../../utils/consulta-clasificador.util';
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

  it('el Excel lineal separa el código del nombre y el natural agrupa la cabecera', () => {
    const lineal = tablaLineal(COLUMNAS_CONSULTA, consultarClasificador({ categoria: ['PP'] }));
    expect(lineal.encabezados.slice(0, 2)).toEqual(['Cat. pres. código', 'Cat. pres. nombre']);
    expect(lineal.valores[0].slice(0, 2)).toEqual(['PP', 'Programas presupuestales']);
    expect(lineal.valores.every((f) => f.length === lineal.encabezados.length)).toBeTrue();
    expect(gruposDeCabecera(COLUMNAS_CONSULTA).map((g) => g.hasta - g.desde + 1)).toEqual([7, 3, 3, 3]);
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
