import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { RecordHistory } from '../../types/documents-records.types';
import { RecordHistoryPanelComponent } from './record-history-panel.component';

const entrada = (numero: string, tipo: string) => ({
  documentNumber: numero,
  recordType: tipo,
  date: '26/10/25 08:00:59',
  document: 'Solicitud de ejemplo',
  actionType: tipo,
  status: 'Activo' as const,
  sections: [{ title: 'Datos', columns: 2 as const, fields: [{ label: 'Código', value: `COD-${numero}` }] }],
  responsibles: [{ label: 'Elaborado por', actionBy: 'ANA', date: '26/10/2025' }],
});

const HISTORIAL: RecordHistory = { detailTitle: 'Registro de ejemplo', entries: [entrada('0003', 'Modificación'), entrada('0001', 'Creación')] };

describe('RecordHistoryPanelComponent', () => {
  let fixture: ComponentFixture<RecordHistoryPanelComponent>;
  const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [RecordHistoryPanelComponent] }).compileComponents();
    fixture = TestBed.createComponent(RecordHistoryPanelComponent);
    fixture.componentRef.setInput('history', HISTORIAL);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
  });

  it('abre con la creación, el movimiento más antiguo', () => {
    expect(texto()).toContain('Historial del registro');
    expect(texto()).toContain('COD-0001');
    expect(texto()).not.toContain('COD-0003');
    expect(fixture.componentInstance.elegido()).toBe(2);
  });

  it('muestra una tarjeta por movimiento y al elegir otra cambia el detalle', () => {
    const tarjetas = (fixture.nativeElement as HTMLElement).querySelectorAll('siaf-stepper-card button, ol button');
    expect(tarjetas.length).toBe(2);
    fixture.componentInstance.elegido.set(1);
    fixture.detectChanges();
    expect(texto()).toContain('COD-0003');
    expect(texto()).toContain('Elaborado por');
  });

  it('la X emite `closed`', () => {
    let cerrado = 0;
    fixture.componentInstance.closed.subscribe(() => cerrado++);
    ((fixture.nativeElement as HTMLElement).querySelector('button[aria-label="Cerrar historial del registro"]') as HTMLButtonElement).click();
    expect(cerrado).toBe(1);
  });

  it('al reabrir vuelve a la creación', () => {
    fixture.componentInstance.elegido.set(1);
    fixture.componentRef.setInput('open', false);
    fixture.detectChanges();
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    expect(fixture.componentInstance.elegido()).toBe(2);
  });
});
