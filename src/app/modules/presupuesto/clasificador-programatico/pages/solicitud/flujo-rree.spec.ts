import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { CurrentUserService } from '../../../../../core/auth/current-user.service';
import { PermissionService } from '../../../../../core/auth/permission.service';
import { UserRole } from '../../../../../core/auth/role.model';
import { NotificationsStateService } from '../../../../../core/realtime/notifications-state.service';
import { CLAVE_SOLICITUDES_CLASIFICADOR, ClasificadorSolicitudesService } from '../../../../../core/state/clasificador-solicitudes.service';
import { EstadoNotificacionesDeMuestra } from '../../../../../features/ui-kit/ejemplos/datos-de-muestra';
import { CADENAS_PP } from '../../models/cadenas-programaticas.mock';
import { ClasificadorProgramaticoRequestComponent } from './clasificador-programatico-request.component';

describe('Clasificador programático · recorrido de Relaciones Exteriores', () => {
  const parametros: Record<string, string> = {};

  beforeEach(() => {
    delete parametros['id'];
    localStorage.setItem(CLAVE_SOLICITUDES_CLASIFICADOR, '[]');
    TestBed.configureTestingModule({
      imports: [ClasificadorProgramaticoRequestComponent],
      providers: [
        provideRouter([]),
        { provide: NotificationsStateService, useClass: EstadoNotificacionesDeMuestra },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              get queryParamMap() {
                return convertToParamMap(parametros);
              },
            },
          },
        },
      ],
    });
  });

  /** Entra con un perfil y abre la pantalla (con la solicitud `id`, si se indica). */
  function entrar(rol: UserRole, nombre: string, id?: string, entidadId = rol === 'evaluator' ? 'ent-mef' : 'ent-rree') {
    TestBed.inject(PermissionService).setRole(rol);
    TestBed.inject(CurrentUserService).setUser({ name: nombre, office: '', entidadId });
    if (id) parametros['id'] = id;
    const fixture = TestBed.createComponent(ClasificadorProgramaticoRequestComponent);
    fixture.detectChanges();
    return { fixture, pagina: fixture.componentInstance, texto: () => (fixture.nativeElement as HTMLElement).textContent ?? '' };
  }

  function enviarComoCreador(): string {
    const { pagina } = entrar('creator', 'Creador');
    pagina.abrirPanel();
    pagina.marcarProceso('P', true);
    pagina.cambiarCategoria('PP');
    pagina.elegirCadenas(CADENAS_PP.slice(0, 1));
    pagina.confirmarRegistro();
    pagina.onConfirmarGrabar();
    pagina.onConfirmarVerificar();
    return TestBed.inject(ClasificadorSolicitudesService).solicitudes()[0].id;
  }

  const estado = () => TestBed.inject(ClasificadorSolicitudesService).solicitudes()[0].estado;

  it('pasa por Revisor, Evaluador y Aprobador, y cada uno la recibe solo en su turno', () => {
    const id = enviarComoCreador();
    const servicio = TestBed.inject(ClasificadorSolicitudesService);
    const recibidas = (rol: UserRole, entidad = 'ent-rree') => servicio.bandeja(rol, entidad, 'Recibidos').length;

    expect([recibidas('reviewer'), recibidas('evaluator', 'ent-mef'), recibidas('approver')]).toEqual([1, 0, 0]);
    expect(recibidas('approver', 'ent-mef')).withContext('el aprobador del MEF no la ve').toBe(0);

    const revisor = entrar('reviewer', 'Revisor', id);
    expect(revisor.pagina.registros().length).toBe(1);
    expect(revisor.pagina.headerState()).toBe('pending');
    expect(revisor.texto()).toContain('Revisar');
    expect(revisor.texto()).toContain('Observar');
    expect(revisor.texto()).toContain('Rechazar');
    revisor.pagina.onConfirmarAccion();
    revisor.fixture.detectChanges();
    expect(estado()).toBe('Revisado');
    expect(revisor.texto()).withContext('aviso').toContain('revisado');
    expect(revisor.pagina.headerState()).toBe('processed');

    const evaluador = entrar('evaluator', 'Evaluador', id);
    expect(evaluador.texto()).toContain('Validar');
    evaluador.pagina.onConfirmarAccion();
    evaluador.fixture.detectChanges();
    expect(estado()).toBe('Validado');
    expect(evaluador.texto()).withContext('aviso').toContain('validado');

    const aprobador = entrar('approver', 'Aprobador', id);
    expect(aprobador.texto()).toContain('Rechazar');
    aprobador.pagina.onConfirmarAccion();
    aprobador.fixture.detectChanges();
    expect(estado()).toBe('Aprobado');
    for (const titulo of ['Verificado por', 'Revisado por', 'Validado por', 'Aprobado por']) expect(aprobador.texto()).toContain(titulo);
    expect(servicio.bandeja('reviewer', 'ent-rree', 'Enviados').length).withContext('aprobada: ya no está en los enviados del Revisor').toBe(0);
  });

  it('una observación vuelve al creador, que la corrige y el recorrido empieza otra vez por el Revisor', () => {
    const id = enviarComoCreador();
    const revisor = entrar('reviewer', 'Revisor', id);
    revisor.pagina.onConfirmarObservar();
    expect(estado()).withContext('sin texto no se observa').toBe('Verificado');
    revisor.pagina.comentario.set('Falta la finalidad');
    revisor.pagina.onConfirmarObservar();
    expect(estado()).toBe('Observado');
    revisor.fixture.detectChanges();
    expect(revisor.texto()).withContext('sin recuadro ni trazabilidad para el Revisor').not.toContain('Observado por');
    expect(revisor.texto()).toContain('Comentario de observación');
    expect(revisor.texto()).toContain('Falta la finalidad');
    expect(revisor.texto()).toContain('plazo de programación');

    const creador = entrar('creator', 'Creador', id);
    expect(creador.pagina.headerState()).toBe('observed');
    expect(creador.texto()).toContain('Falta la finalidad');
    expect(creador.texto()).toContain('Observado por');
    creador.pagina.editar();
    creador.pagina.onConfirmarGrabar();
    creador.pagina.onConfirmarVerificar();
    expect(estado()).toBe('Verificado');
    expect(creador.pagina.acciones().length).toBe(1);
    expect(TestBed.inject(ClasificadorSolicitudesService).bandeja('reviewer', 'ent-rree', 'Recibidos').length).toBe(1);
  });

  it('tras rechazar, el Revisor lee el motivo en «Detalle» y el Creador ve quién rechazó', () => {
    const id = enviarComoCreador();
    const revisor = entrar('reviewer', 'Revisor', id);
    revisor.pagina.comentario.set('Registro de clasificador errado.');
    revisor.pagina.onConfirmarRechazar();
    revisor.fixture.detectChanges();
    expect(estado()).toBe('Rechazado');
    expect(revisor.texto()).toContain('Motivo de rechazo');
    expect(revisor.texto()).toContain('Registro de clasificador errado.');
    expect(revisor.texto()).not.toContain('Rechazado por');
    expect(revisor.pagina.historialDeRespuestas().map((h) => h.proceso)).toEqual(['Rechazar Solicitud']);

    expect(entrar('creator', 'Creador', id).texto()).toContain('Rechazado por');
  });

  it('el Evaluador puede rechazar y solo selecciona los registros «Nuevo»', () => {
    const id = enviarComoCreador();
    entrar('reviewer', 'Revisor', id).pagina.onConfirmarAccion();
    const evaluador = entrar('evaluator', 'Evaluador', id);
    for (const boton of ['Rechazar', 'Observar', 'Validar']) expect(evaluador.texto()).toContain(boton);
    expect(evaluador.texto()).toContain('Ente rector');
    expect(evaluador.pagina.seleccionable({})).toBeFalse();
    expect(evaluador.pagina.seleccionable({ nuevo: 'Nuevo' })).toBeTrue();
    evaluador.pagina.marcarTodas(true);
    const nuevos = evaluador.pagina.filasTablaPagina().filter((f) => f.nuevo).map((f) => f.id);
    expect(evaluador.pagina.filasMarcadas()).toEqual(nuevos);

    evaluador.pagina.comentario.set('No corresponde');
    evaluador.pagina.onConfirmarRechazar();
    expect(estado()).toBe('Rechazado');
  });

  for (const [accion, rotulo] of [
    ['observar', 'Comentario de observación'],
    ['rechazar', 'Descripción del motivo de rechazo'],
    ['validar', 'Comentario de evaluación'],
  ] as const) {
    it(`tras ${accion}, el Evaluador lee «${rotulo}» en «Detalle»`, () => {
      const id = enviarComoCreador();
      entrar('reviewer', 'Revisor', id).pagina.onConfirmarAccion();
      const evaluador = entrar('evaluator', 'Evaluador', id);
      if (accion === 'validar') {
        evaluador.pagina.abrirAccion();
        evaluador.pagina.onConfirmarAccion();
      } else {
        evaluador.pagina.comentario.set('El registro presenta inconsistencias.');
        if (accion === 'observar') evaluador.pagina.onConfirmarObservar();
        else evaluador.pagina.onConfirmarRechazar();
      }
      evaluador.fixture.detectChanges();

      expect(evaluador.texto()).toContain(rotulo);
      expect(evaluador.texto()).toContain('Revisado por');
      expect(evaluador.texto()).not.toContain('Observado por');
      expect(evaluador.texto()).not.toContain('Rechazado por');
      expect(evaluador.pagina.respuesta()).toBeNull();
      expect(evaluador.pagina.historialDeRespuestas().length).toBe(1);
    });
  }

  it('el Aprobador selecciona cualquier registro y, con uno observado, solo puede observar', () => {
    const id = enviarComoCreador();
    entrar('reviewer', 'Revisor', id).pagina.onConfirmarAccion();
    entrar('evaluator', 'Evaluador', id).pagina.onConfirmarAccion();
    const aprobador = entrar('approver', 'Aprobador', id);
    for (const texto of ['Rechazar', 'Observar', 'Aprobar', 'plazo de programación']) expect(aprobador.texto()).toContain(texto);
    expect(aprobador.pagina.conSeleccion()).toBeTrue();
    expect(aprobador.pagina.seleccionable({})).toBeTrue();

    aprobador.pagina.marcarTodas(true);
    aprobador.pagina.observarMarcados();
    aprobador.pagina.textoObservacion.set('Revisar la cadena');
    aprobador.pagina.guardarObservacion();
    expect(aprobador.pagina.bloqueadaPorObservaciones()).toBeTrue();
    aprobador.pagina.onConfirmarAccion();
    expect(estado()).toBe('Validado');

    aprobador.pagina.abrirObservarSolicitud();
    expect(aprobador.pagina.comentario()).toBe('Revisar la cadena');
    aprobador.pagina.onConfirmarObservar();
    expect(estado()).toBe('Observado');
  });

  it('el Aprobador puede rechazar, y un rol fuera de turno no cambia nada', () => {
    const id = enviarComoCreador();
    const aprobador = entrar('approver', 'Aprobador', id);
    expect(aprobador.pagina.headerState()).toBe('processed');
    aprobador.pagina.onConfirmarAccion();
    expect(estado()).toBe('Verificado');

    entrar('reviewer', 'Revisor', id).pagina.onConfirmarAccion();
    entrar('evaluator', 'Evaluador', id).pagina.onConfirmarAccion();
    const enTurno = entrar('approver', 'Aprobador', id);
    enTurno.pagina.comentario.set('No corresponde');
    enTurno.pagina.onConfirmarRechazar();
    expect(estado()).toBe('Rechazado');
  });
});
