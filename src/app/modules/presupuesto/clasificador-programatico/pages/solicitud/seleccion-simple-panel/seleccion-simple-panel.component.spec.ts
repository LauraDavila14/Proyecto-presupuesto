import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ItemEstructura } from '../../../models/clasificador-programatico.model';
import { SeleccionSimplePanelComponent } from './seleccion-simple-panel.component';

const FILAS: ItemEstructura[] = [
  { id: 'a', codigo: '0001', nombre: 'Atención integral' },
  { id: 'b', codigo: '0002', nombre: 'Control de epidemias' },
  { id: 'c', codigo: '0003', nombre: 'Conducción superior' },
];

describe('SeleccionSimplePanelComponent', () => {
  let fixture: ComponentFixture<SeleccionSimplePanelComponent>;
  let panel: SeleccionSimplePanelComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SeleccionSimplePanelComponent] });
    fixture = TestBed.createComponent(SeleccionSimplePanelComponent);
    panel = fixture.componentInstance;
    fixture.componentRef.setInput('titulo', 'Seleccionar finalidad');
    fixture.componentRef.setInput('columnas', [
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
    ]);
    fixture.componentRef.setInput('filas', FILAS);
    fixture.componentRef.setInput('filtros', [{ key: 'codigo', label: 'Código' }]);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
  });

  it('lista todas las filas, sin ninguna elegida, y confirma la elegida', () => {
    expect(panel.totalFilas()).toBe(3);
    expect(panel.elegidaId()).toBeNull();
    const confirmadas: ItemEstructura[] = [];
    panel.confirmed.subscribe((i) => confirmadas.push(i));
    panel.aceptar();
    expect(confirmadas).toEqual([]);

    panel.elegir('b');
    panel.aceptar();
    expect(confirmadas).toEqual([FILAS[1]]);
  });

  it('el buscador filtra por cualquier columna', () => {
    panel.buscar('epidemias');
    expect(panel.filasPagina().map((f) => f.id)).toEqual(['b']);
  });

  it('Aplicar filtra por el desplegable y «Borrar filtros» los quita', () => {
    panel.abrirFiltros();
    expect(panel.borradorCambiado()).toBe(false);
    panel.cambiarValor('codigo', '0003');
    expect(panel.borradorCambiado()).toBe(true);
    panel.aplicarFiltros();
    expect(panel.filasPagina().map((f) => f.id)).toEqual(['c']);
    expect(panel.chips()).toEqual(['0003']);

    panel.borrarFiltros();
    expect(panel.totalFilas()).toBe(3);
    expect(panel.chips()).toEqual([]);
  });

  it('al reabrirse parte de cero y marca la fila elegida antes', () => {
    panel.elegir('c');
    panel.buscar('x');
    fixture.componentRef.setInput('seleccionadaId', 'a');
    fixture.componentRef.setInput('open', false);
    fixture.componentRef.setInput('open', true);
    expect(panel.busqueda()).toBe('');
    expect(panel.elegidaId()).toBe('a');
  });
});
