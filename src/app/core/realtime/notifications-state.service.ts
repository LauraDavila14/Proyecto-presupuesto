import { Injectable, computed, inject, signal } from '@angular/core';

import { NotificacionResponse } from '../api/notificaciones-api.service';
import { CurrentUserService } from '../auth/current-user.service';
import { PermissionService } from '../auth/permission.service';
import {
  ClasificadorSolicitudesService,
  ENTIDAD_FLUJO_RREE,
  SolicitudClasificador,
  historialDeSolicitud,
  idDeDocumentoAprobado,
} from '../state/clasificador-solicitudes.service';

/** Clave de `localStorage` con lo que cada persona ya leyó. */
export const CLAVE_NOTIFICACIONES_LEIDAS = 'taller-siaf-rp:notificaciones-leidas';

export const TIPO_CADENA_INCORPORADA = 'CADENA_INCORPORADA';

/** Aviso de ejemplo al creador de Relaciones Exteriores: la DGPP incorporó una cadena al clasificador. */
const CADENA_INCORPORADA: NotificacionResponse = {
  id: 'cadena-incorporada-0002',
  tipo: TIPO_CADENA_INCORPORADA,
  titulo: 'Solicitud de Clasificador Programático',
  detalle: 'Se han incorporado cadenas por DGPP',
  mensaje: 'Aceptado',
  leida: false,
  leidaEn: null,
  createdAt: new Date(2026, 5, 15, 12, 30).toISOString(),
  documento: { id: idDeDocumentoAprobado('0002'), numero: '0002' },
};

/**
 * Notificaciones de quien tiene la sesión: una por cada solicitud del clasificador programático que está en sus
 * Recibidos (le llegó para atenderla o le devolvieron la respuesta). Salen de las propias solicitudes, así que se
 * actualizan solas; aquí solo se guarda cuáles se leyeron. El creador de Relaciones Exteriores recibe además el aviso
 * de ejemplo de las cadenas que incorporó la DGPP.
 */
@Injectable({ providedIn: 'root' })
export class NotificationsStateService {
  private readonly solicitudes = inject(ClasificadorSolicitudesService);
  private readonly permisos = inject(PermissionService);
  private readonly usuario = inject(CurrentUserService);

  private readonly leidas = signal<Record<string, string[]>>(leer());

  /** De la más reciente a la más antigua. */
  readonly notifications = computed<NotificacionResponse[]>(() => {
    const leidas = new Set(this.leidas()[this.persona()] ?? []);
    const rol = this.permisos.currentRole();
    const entidadId = this.usuario.user().entidadId;
    const incorporadas = rol === 'creator' && entidadId === ENTIDAD_FLUJO_RREE ? [CADENA_INCORPORADA] : [];
    return this.solicitudes
      .bandeja(rol, entidadId, 'Recibidos')
      .map((s) => aNotificacion(s))
      .concat(incorporadas)
      .map((n) => ({ ...n, leida: leidas.has(n.id) }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || (b.documento?.numero ?? '').localeCompare(a.documento?.numero ?? ''));
  });

  readonly unreadCount = computed(() => this.notifications().filter((n) => !n.leida).length);
  readonly loading = signal(false).asReadonly();
  readonly hasUnread = computed(() => this.unreadCount() > 0);

  /** Todo vuelve a estar sin leer. */
  reiniciar(): void {
    this.leidas.set({});
    try {
      localStorage.removeItem(CLAVE_NOTIFICACIONES_LEIDAS);
    } catch {
      // Sin almacenamiento disponible: basta con lo que hay en memoria.
    }
  }

  /** Sin conexión que abrir ni cerrar: se conservan porque la sesión los llama. */
  start(): void {}
  stop(): void {}
  async refresh(): Promise<void> {}

  async marcarLeidas(): Promise<void> {
    this.anotar(this.notifications().map((n) => n.id));
  }

  async marcarLeida(id: string): Promise<void> {
    this.anotar([id]);
  }

  /** Marca como leídas las notificaciones de un documento. */
  async marcarLeidaPorDocumento(documentoId: string): Promise<void> {
    this.anotar(this.notifications().filter((n) => n.documento?.id === documentoId).map((n) => n.id));
  }

  private persona(): string {
    return this.usuario.user().nombreCompleto || this.usuario.user().name;
  }

  private anotar(ids: string[]): void {
    const persona = this.persona();
    const previas = this.leidas()[persona] ?? [];
    const nuevas = ids.filter((id) => !previas.includes(id));
    if (!nuevas.length) return;
    const todas = { ...this.leidas(), [persona]: [...previas, ...nuevas] };
    this.leidas.set(todas);
    try {
      localStorage.setItem(CLAVE_NOTIFICACIONES_LEIDAS, JSON.stringify(todas));
    } catch {
      // Sin almacenamiento disponible: lo leído se recuerda solo mientras dure la sesión.
    }
  }
}

/** El aviso cambia con cada paso: si la solicitud vuelve a llegar, cuenta como nuevo. */
function aNotificacion(s: SolicitudClasificador): NotificacionResponse {
  const paso = historialDeSolicitud(s).at(-1);
  const [dia = '', hora = '00:00:00'] = (paso?.fecha ?? s.fecha).split(/\s+/);
  const [d, m, a] = dia.split('/').map(Number);
  const [h, min, seg = 0] = hora.split(':').map(Number);
  return {
    id: `${s.id}:${s.estado}:${paso?.fecha ?? s.fecha}`,
    tipo: `DOCUMENTO_${s.estado.toUpperCase()}`,
    titulo: 'Solicitud de Clasificador Programático',
    mensaje: s.estado,
    leida: false,
    leidaEn: null,
    createdAt: new Date(a, m - 1, d, h, min, seg).toISOString(),
    documento: { id: s.id, numero: s.numero },
  };
}

function leer(): Record<string, string[]> {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_NOTIFICACIONES_LEIDAS) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

/** «19/08/25» y «08:00:59», como se muestran en la lista de notificaciones. */
export function fechaYHora(iso: string): { fecha: string; hora: string } {
  const f = new Date(iso);
  return {
    fecha: f.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: '2-digit' }),
    hora: f.toLocaleTimeString('es-PE', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  };
}
