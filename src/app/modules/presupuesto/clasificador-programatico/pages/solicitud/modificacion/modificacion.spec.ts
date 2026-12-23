import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { CurrentUserService } from '../../../../../../core/auth/current-user.service';
import { PermissionService } from '../../../../../../core/auth/permission.service';
import { CLAVE_SOLICITUDES_CLASIFICADOR, ClasificadorSolicitudesService, PENDIENTE_DE } from '../../../../../../core/state/clasificador-solicitudes.service';
import { ClasificadorProgramaticoRequestComponent } from '../clasificador-programatico-request.component';
import { ModificacionClasificadorComponent } from './modificacion-clasificador.component';
import { fueEditado } from './modificacion.util';

describe('Modificación del clasificador', () => {
  beforeEach(() => localStorage.setItem(CLAVE_SOLICITUDES_CLASIFICADOR, '[]'));
  afterEach(() => localStorage.removeItem(CLAVE_SOLICITUDES_CLASIFICADOR));

  function abrir(query: Record<string, string>) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [ClasificadorProgramaticoRequestComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query) } } },
      ],
    });
    TestBed.inject(PermissionService).setRole('creator');
    const fixture = TestBed.createComponent(ClasificadorProgramaticoRequestComponent);
    fixture.detectChanges();
    return { fixture, pagina: fixture.componentInstance, texto: () => (fixture.nativeElement as HTMLElement).textContent! };
  }

  it('empieza vacía, sin poder grabar', () => {
    const { pagina, texto } = abrir({ actionType: 'modificacion' });
    expect(texto()).toContain('Modificación del clasificador');
    expect(texto()).toContain('No se ha seleccionado ningún tipo');
    expect(texto()).not.toContain('Registro de clasificador');
    expect(pagina.saveDisabled()).toBeTrue();
  });

  it('al cambiar un valor marca el registro como editado y avisa; al devolverlo, deja de estarlo', () => {
    const { fixture, pagina, texto } = abrir({ actionType: 'modificacion' });
    const grilla = fixture.debugElement.query((e) => e.componentInstance instanceof ModificacionClasificadorComponent)
      .componentInstance as ModificacionClasificadorComponent;

    grilla.seleccionar(['reg-1', 'reg-2']);
    fixture.detectChanges();
    expect(pagina.saveDisabled()).toBeFalse();

    grilla.cambiar('reg-1', 'programacion', 'No');
    fixture.detectChanges();
    expect(fueEditado(pagina.registros()[0])).toBeTrue();
    expect(fueEditado(pagina.registros()[1])).toBeFalse();
    expect(texto()).toContain('¡Los cambios se han realizado con éxito!');

    grilla.seleccionar(['reg-1', 'reg-2', 'reg-3']);
    expect(pagina.registros()[0].modificacion?.programacion).withContext('conserva lo editado').toBe('No');

    grilla.cambiar('reg-1', 'programacion', 'Si');
    expect(fueEditado(pagina.registros()[0])).toBeFalse();
  });

  it('grabada queda como modificación y se reabre así desde la Bandeja', () => {
    const { fixture, pagina } = abrir({ actionType: 'modificacion' });
    const grilla = fixture.debugElement.query((e) => e.componentInstance instanceof ModificacionClasificadorComponent)
      .componentInstance as ModificacionClasificadorComponent;
    grilla.seleccionar(['reg-1']);
    pagina.onConfirmarGrabar();
    const guardada = TestBed.inject(ClasificadorSolicitudesService).solicitudes()[0];
    expect(guardada.tipoAccion).toBe('Modificación');

    const reabierta = abrir({ id: guardada.id });
    expect(reabierta.pagina.esCreacion).toBeFalse();
    expect(reabierta.texto()).toContain('Modificación del clasificador');
  });

  it('grabada se muestra sin casillas, y el detalle de la fila resalta solo lo modificado', () => {
    const { fixture, pagina, texto } = abrir({ actionType: 'modificacion' });
    const grilla = fixture.debugElement.query((e) => e.componentInstance instanceof ModificacionClasificadorComponent)
      .componentInstance as ModificacionClasificadorComponent;
    grilla.seleccionar(['reg-1']);
    grilla.cambiar('reg-1', 'programacion', 'No');
    pagina.onConfirmarGrabar();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    expect(elemento.querySelector('siaf-modificacion-clasificador tbody siaf-checkbox')).toBeNull();
    expect(elemento.querySelector('siaf-modificacion-clasificador tbody siaf-input')).toBeNull();

    pagina.abrirDetalleRegistro('reg-1');
    fixture.detectChanges();
    expect(texto()).toContain('Detalle de modificación del clasificador');
    const resaltados = elemento.querySelectorAll('[data-modificado]');
    expect(resaltados.length).toBe(1);
    expect(resaltados[0].textContent).toContain('No');
  });

  it('quien atiende puede marcar y observar registros de la modificación, sin editarla', () => {
    localStorage.removeItem(CLAVE_SOLICITUDES_CLASIFICADOR);
    for (const rol of ['reviewer', 'evaluator', 'approver'] as const) {
      TestBed.resetTestingModule();
      const ejemplo = TestBed.inject(ClasificadorSolicitudesService).solicitudes().find((s) => s.tipoAccion === 'Modificación' && s.id.startsWith('clf-ejemplo-bandeja-') && s.estado === PENDIENTE_DE[rol])!;
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [ClasificadorProgramaticoRequestComponent],
        providers: [
          provideRouter([]),
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ id: ejemplo.id }) } } },
        ],
      });
      TestBed.inject(PermissionService).setRole(rol);
      TestBed.inject(CurrentUserService).setUser({ name: rol, office: '', entidadId: rol === 'evaluator' ? 'ent-mef' : 'ent-rree' });
      const fixture = TestBed.createComponent(ClasificadorProgramaticoRequestComponent);
      fixture.detectChanges();
      const elemento = fixture.nativeElement as HTMLElement;
      expect(elemento.querySelectorAll('siaf-modificacion-clasificador tbody tr').length).withContext(rol).toBe(3);
      expect(elemento.querySelectorAll('siaf-modificacion-clasificador tbody siaf-checkbox').length).withContext(rol).toBe(3);

      const pagina = fixture.componentInstance;
      pagina.observarMarcados(['reg-2']);
      pagina.textoObservacion.set('Revisar la vigencia');
      pagina.guardarObservacion();
      fixture.detectChanges();
      expect(elemento.querySelectorAll('siaf-modificacion-clasificador [aria-label="Ver observación"]').length).withContext(rol).toBeGreaterThan(0);
      expect(pagina.bloqueadaPorObservaciones()).withContext(rol).toBeTrue();
    }
  });
});
