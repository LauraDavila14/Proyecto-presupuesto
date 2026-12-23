import { TestBed } from '@angular/core/testing';

import { CurrentUserService } from '../auth/current-user.service';
import { PermissionService } from '../auth/permission.service';
import { ClasificadorSolicitudesService, SolicitudClasificador } from '../state/clasificador-solicitudes.service';
import { CLAVE_NOTIFICACIONES_LEIDAS, NotificationsStateService } from './notifications-state.service';

describe('NotificationsStateService', () => {
  const solicitud = (id: string, estado: SolicitudClasificador['estado'], hora: string): SolicitudClasificador => ({
    id,
    numero: id,
    tipoDocumento: 'Solicitud de clasificador programático',
    tipoAccion: 'Creación',
    estado,
    fecha: '15/06/2026',
    entidadCodigo: '0008',
    entidad: 'Ministerio de Relaciones Exteriores',
    flujo: 'rree',
    acciones: [{ rol: 'creator', estado, por: 'Rosa Quispe Huamán', fecha: `15/06/2026   ${hora}` }],
  });

  beforeEach(() => localStorage.removeItem(CLAVE_NOTIFICACIONES_LEIDAS));
  afterAll(() => localStorage.removeItem(CLAVE_NOTIFICACIONES_LEIDAS));

  it('avisa lo que está en los Recibidos del rol, de lo más reciente a lo más antiguo', async () => {
    const solicitudes = TestBed.inject(ClasificadorSolicitudesService);
    solicitudes.cargarDeMuestra([solicitud('0001', 'Verificado', '09:00:00'), solicitud('0002', 'Verificado', '10:00:00'), solicitud('0003', 'Revisado', '11:00:00')]);
    TestBed.inject(CurrentUserService).setUser({ name: 'Jorge Salas Vega', office: 'RREE', entidadId: 'ent-rree' });
    TestBed.inject(PermissionService).setRole('reviewer');
    const estado = TestBed.inject(NotificationsStateService);

    expect(estado.notifications().map((n) => n.documento!.numero)).toEqual(['0002', '0001']);
    expect(estado.unreadCount()).toBe(2);

    await estado.marcarLeidaPorDocumento('0002');
    expect(estado.unreadCount()).toBe(1);
    expect(estado.notifications()[0].leida).toBeTrue();

    TestBed.inject(PermissionService).setRole('evaluator');
    expect(estado.notifications().map((n) => n.mensaje)).toEqual(['Revisado']);
  });

  it('al creador de Relaciones Exteriores le avisa además las cadenas que incorporó la DGPP', async () => {
    TestBed.inject(ClasificadorSolicitudesService).cargarDeMuestra([]);
    TestBed.inject(CurrentUserService).setUser({ name: 'Rosa Quispe Huamán', office: 'RREE', entidadId: 'ent-rree' });
    TestBed.inject(PermissionService).setRole('creator');
    const estado = TestBed.inject(NotificationsStateService);

    expect(estado.notifications().map((n) => n.detalle)).toEqual(['Se han incorporado cadenas por DGPP']);
    await estado.marcarLeida(estado.notifications()[0].id);
    expect(estado.unreadCount()).toBe(0);
  });
});
