import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { PermissionService } from '../../../../../core/auth/permission.service';
import { ClasificadorProgramaticoDocumentsComponent } from './clasificador-programatico-documents.component';
import { registroDesdeFila } from './registro-desde-fila';

describe('ClasificadorProgramaticoDocumentsComponent', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [ClasificadorProgramaticoDocumentsComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }),
  );

  it('cada registro distingue producto o proyecto y actividad, acción de inversión u obra', () => {
    const filas = TestBed.createComponent(ClasificadorProgramaticoDocumentsComponent).componentInstance.config.recordRows;
    expect(filas.map((f) => f['tipoProducto'])).toEqual(['PRODUCTO', 'PRODUCTO', 'PROYECTO', 'PROYECTO', '-', '-', 'PROYECTO', 'PROYECTO', '-', 'PROYECTO']);
    expect(filas[3]['tipoActividad']).toBe('OBRA');
    expect(registroDesdeFila(filas[0]).estructura.programa?.['codigo']).toBe('0062');
    expect(registroDesdeFila(filas[2]).estructura.proyecto?.['codigo']).toBe('2732524');
  });

  it('solo quien crea ve «Crear documento»', () => {
    const permisos = TestBed.inject(PermissionService);
    const fixture = TestBed.createComponent(ClasificadorProgramaticoDocumentsComponent);
    const botonCrear = () => (fixture.nativeElement as HTMLElement).textContent!.includes('Crear documento');

    for (const [rol, visible] of [['creator', true], ['reviewer', false], ['evaluator', false], ['approver', false]] as const) {
      permisos.setRole(rol);
      fixture.detectChanges();
      expect(botonCrear()).withContext(rol).toBe(visible);
    }
  });

  it('pulsar un registro muestra su detalle y «Regresar» vuelve a la lista', () => {
    const fixture = TestBed.createComponent(ClasificadorProgramaticoDocumentsComponent);
    const pagina = fixture.componentInstance;
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    pagina.fila.set(pagina.config.recordRows[0]);
    fixture.detectChanges();
    expect(el.querySelector('siaf-registro-detalle')!.textContent).toContain('26/10/2025');
    expect(el.querySelector<HTMLElement>('siaf-documents-records-page')!.hidden).toBeTrue();

    pagina.fila.set(null);
    fixture.detectChanges();
    expect(el.querySelector('siaf-registro-detalle')).toBeNull();
  });
});
