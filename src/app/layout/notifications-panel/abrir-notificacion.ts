import type { Router } from '@angular/router';

import type { NotificacionResponse } from '../../core/api/notificaciones-api.service';
import { TIPO_CADENA_INCORPORADA, type NotificationsStateService } from '../../core/realtime/notifications-state.service';
import type { ShellNavigationService } from '../shell/shell-navigation.service';

/**
 * Marca la notificación como leída y lleva a donde está lo avisado: las cadenas incorporadas, a Documentos y registros
 * › Registros; el resto, a Bandeja › Recibidos.
 */
export function abrirNotificacion(notif: NotificacionResponse, estado: NotificationsStateService, shell: ShellNavigationService, router: Router): void {
  void estado.marcarLeida(notif.id);
  if (notif.tipo === TIPO_CADENA_INCORPORADA) {
    void router.navigate(['/procesos/clasificador-programatico'], { queryParams: { pestana: 'registros' } });
    return;
  }
  shell.openTray('Recibidos');
}
