import { veSeccionDeBandeja } from './clasificador-solicitudes.service';
import { TestBed } from '@angular/core/testing';

import { CLAVE_SOLICITUDES_CLASIFICADOR, ENTIDAD_FLUJO_DGPP, ClasificadorSolicitudesService, SOLICITUDES_CLASIFICADOR_DE_EJEMPLO, historialDeSolicitud, SolicitudClasificador } from './clasificador-solicitudes.service';

const solicitud = (id: string, numero: string): SolicitudClasificador => ({
  id,
  numero,
  tipoDocumento: 'Solicitud de clasificador programático',
  tipoAccion: 'Creación',
  estado: 'Elaborado',
  fecha: '15/06/2026',
  entidadCodigo: '0001',
  entidad: 'Ministerio de Economía y Finanzas',
});

describe('ClasificadorSolicitudesService', () => {
  let servicio: ClasificadorSolicitudesService;

  beforeEach(() => {
    localStorage.setItem(CLAVE_SOLICITUDES_CLASIFICADOR, '[]');
    servicio = TestBed.inject(ClasificadorSolicitudesService);
  });

  it('sin nada guardado arranca con solicitudes de ejemplo en las bandejas', () => {
    localStorage.removeItem(CLAVE_SOLICITUDES_CLASIFICADOR);
    TestBed.resetTestingModule();
    const conEjemplos = TestBed.inject(ClasificadorSolicitudesService);
    expect(conEjemplos.solicitudes().slice(0, SOLICITUDES_CLASIFICADOR_DE_EJEMPLO.length)).toEqual(SOLICITUDES_CLASIFICADOR_DE_EJEMPLO);
    for (const rol of ['reviewer', 'evaluator', 'approver'] as const) {
      const tipos = conEjemplos.bandeja(rol, 'ent-rree', 'Recibidos').map((s) => s.tipoAccion);
      expect(tipos).withContext(rol).toContain('Creación');
      expect(tipos).withContext(rol).toContain('Modificación');
    }
    expect([conEjemplos.borradoresCount(), conEjemplos.verificadasCount(), conEjemplos.respuestasCount(), conEjemplos.papeleraCount()]).toEqual([4, 3, 11, 4]);
    expect(conEjemplos.siguienteNumero()).toBe('0015');
    for (const seccion of ['Recibidos', 'Enviados', 'Borradores', 'Papelera']) {
      expect(conEjemplos.bandeja('creator', 'ent-rree', seccion).length).withContext(seccion).toBe(({ Recibidos: 6, Enviados: 3 } as Record<string, number>)[seccion] ?? 1);
    }
  });

  it('el Evaluador recibe las revisadas y solo sigue en «Enviados» las validadas, rechazadas u observadas', () => {
    localStorage.removeItem(CLAVE_SOLICITUDES_CLASIFICADOR);
    TestBed.resetTestingModule();
    const conEjemplos = TestBed.inject(ClasificadorSolicitudesService);
    const bandeja = (seccion: string) => conEjemplos.bandeja('evaluator', 'ent-rree', seccion);

    expect(bandeja('Recibidos').map((s) => s.estado)).toEqual(['Revisado', 'Revisado']);
    expect(bandeja('Enviados').map((s) => s.estado)).toEqual(['Validado']);

    for (const [estado, sigue] of [['Observado', true], ['Rechazado', true], ['Aprobado', false]] as const) {
      conEjemplos.cambiarEstado('clf-ejemplo-validado', estado);
      expect(bandeja('Enviados').some((s) => s.id === 'clf-ejemplo-validado')).withContext(estado).toBe(sigue);
    }
  });

  it('quien atiende nunca se queda sin sus bandejas de ejemplo', () => {
    localStorage.removeItem(CLAVE_SOLICITUDES_CLASIFICADOR);
    TestBed.resetTestingModule();
    const conEjemplos = TestBed.inject(ClasificadorSolicitudesService);
    const bandejas = [['reviewer', 'Recibidos'], ['reviewer', 'Enviados'], ['evaluator', 'Recibidos'], ['evaluator', 'Enviados'], ['approver', 'Recibidos']] as const;

    for (let vuelta = 0; vuelta < 3; vuelta++) {
      for (const [rol, seccion] of bandejas) {
        for (const s of conEjemplos.bandeja(rol, 'ent-rree', seccion)) conEjemplos.cambiarEstado(s.id, 'Aprobado');
        for (const [r, b] of bandejas) expect(conEjemplos.bandeja(r, 'ent-rree', b).length).withContext(`${r} ${b}`).toBeGreaterThan(0);
      }
    }
    const numeros = conEjemplos.solicitudes().filter((s) => s.flujo === 'rree' && !s.id.startsWith('clf-documento-')).map((s) => s.numero);
    expect(new Set(numeros).size).withContext('sin correlativos repetidos').toBe(numeros.length);
  });

  it('empieza vacío y el primer correlativo es 0001', () => {
    expect(servicio.solicitudes()).toEqual([]);
    expect(servicio.siguienteNumero()).toBe('0001');
  });

  it('guardar inserta y, con el mismo id, actualiza sin duplicar', () => {
    servicio.guardar(solicitud('a', '0001'));
    servicio.guardar({ ...solicitud('a', '0001'), fecha: '16/06/2026' });
    expect(servicio.solicitudes().length).toBe(1);
    expect(servicio.solicitudes()[0].fecha).toBe('16/06/2026');
    expect(servicio.siguienteNumero()).toBe('0002');
  });

  it('cambiar el estado mueve los contadores de las bandejas', () => {
    servicio.guardar(solicitud('a', '0001'));
    expect(servicio.borradoresCount()).toBe(1);
    servicio.cambiarEstado('a', 'Verificado');
    expect(servicio.borradoresCount()).toBe(0);
    expect(servicio.verificadasCount()).toBe(1);
    servicio.cambiarEstado('a', 'Eliminado');
    expect(servicio.papeleraCount()).toBe(1);
  });

  it('lo guardado como «Evaluado» se lee como «Validado»', () => {
    localStorage.setItem(
      CLAVE_SOLICITUDES_CLASIFICADOR,
      JSON.stringify([{ ...solicitud('a', '0001'), estado: 'Evaluado', acciones: [{ rol: 'evaluator', estado: 'Evaluado', por: 'X', fecha: '15/06/2026' }] }]),
    );
    TestBed.resetTestingModule();
    const leida = TestBed.inject(ClasificadorSolicitudesService).buscar('a')!;
    expect([leida.estado, leida.acciones![0].estado]).toEqual(['Validado', 'Validado']);
  });

  it('el historial conserva las vueltas anteriores al volver a enviar', () => {
    const paso = (estado: 'Verificado' | 'Observado') => ({ rol: 'creator' as const, estado, por: 'X', fecha: '15/06/2026' });
    servicio.guardar(solicitud('a', '0001'));
    servicio.registrarAccion('a', paso('Verificado'));
    servicio.registrarAccion('a', paso('Observado'));
    servicio.registrarAccion('a', paso('Verificado'));
    servicio.cambiarEstado('a', 'Eliminado', { rol: 'creator', por: 'X', fecha: '16/06/2026' });
    expect(historialDeSolicitud(servicio.buscar('a')!).map((p) => p.estado)).toEqual(['Elaborado', 'Verificado', 'Observado', 'Verificado', 'Eliminado']);
  });

  it('el correlativo no se reutiliza aunque la solicitud esté en la Papelera', () => {
    servicio.guardar(solicitud('a', '0003'));
    servicio.cambiarEstado('a', 'Eliminado');
    expect(servicio.siguienteNumero()).toBe('0004');
  });

  it('se guarda en el navegador y una instancia nueva lo recupera, junto con los ejemplos de Relaciones Exteriores y de la DGPP', () => {
    servicio.guardar(solicitud('a', '0005'));
    TestBed.resetTestingModule();
    const recuperadas = TestBed.inject(ClasificadorSolicitudesService).solicitudes();
    expect(recuperadas[0].id).toBe('a');
    expect(recuperadas.length).toBe(23);
    for (const numero of ['0001', '0002', '0003', '0004', '0005']) {
      expect(recuperadas.find((s) => s.id === `clf-documento-${numero}`)?.numero).toBe(numero);
    }
  });
});

describe('veSeccionDeBandeja', () => {
  it('revisor, evaluador y aprobador no tienen Borradores ni Papelera; el creador tiene todo', () => {
    for (const rol of ['reviewer', 'evaluator', 'approver'] as const) {
      expect(['Recibidos', 'Enviados', 'Borradores', 'Notificaciones', 'Papelera'].filter((s) => veSeccionDeBandeja(rol, s))).toEqual(['Recibidos', 'Enviados', 'Notificaciones']);
    }
    expect(veSeccionDeBandeja('creator', 'Borradores')).toBeTrue();
  });

  it('quien crea en la DGPP ve solo sus solicitudes, con una de creación y otra de modificación por bandeja', () => {
    const servicio = TestBed.inject(ClasificadorSolicitudesService);
    servicio.cargarDeMuestra(SOLICITUDES_CLASIFICADOR_DE_EJEMPLO);
    const bandeja = (seccion: string) => servicio.bandeja('creator', ENTIDAD_FLUJO_DGPP, seccion);
    const revisar = () => {
      for (const seccion of ['Borradores', 'Enviados', 'Recibidos', 'Papelera']) {
        expect(bandeja(seccion).every((s) => s.flujo === 'dgpp')).withContext(seccion).toBeTrue();
        expect(new Set(bandeja(seccion).map((s) => s.tipoAccion))).withContext(seccion).toEqual(new Set(['Creación', 'Modificación']));
      }
    };
    revisar();
    // En «Enviados» se ven como se enviaron; en «Recibidos», como las dejó el sistema.
    expect(new Set(bandeja('Enviados').map((s) => s.estado))).toEqual(new Set(['Verificado']));
    expect(new Set(bandeja('Recibidos').map((s) => s.estado))).toEqual(new Set(['Aprobado']));
    expect(historialDeSolicitud(bandeja('Recibidos')[0]).at(-1)?.por).toBe('Sistema SIAF-RP');
    expect(servicio.bandeja('approver', 'ent-rree', 'Recibidos').some((s) => s.flujo !== 'rree')).toBeFalse();

    // Al quedarse sin borradores, se reponen (la copia de muestra se restaura después).
    for (const borrador of bandeja('Borradores')) servicio.cambiarEstado(borrador.id, 'Eliminado');
    revisar();
    localStorage.removeItem(CLAVE_SOLICITUDES_CLASIFICADOR);
  });
});
