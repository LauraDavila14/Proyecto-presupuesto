import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { COLUMNAS_CONSULTA, configDeConsulta } from '../../config/clasificador-programatico-consultas.config';
import { consultarClasificador, gruposDeCabecera, tablaLineal } from '../../utils/consulta-clasificador.util';
import { ClasificadorProgramaticoConsultasComponent } from './clasificador-programatico-consultas.component';

describe('Consultas del clasificador programático', () => {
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
});
