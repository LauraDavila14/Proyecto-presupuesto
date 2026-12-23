import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, inject } from '@angular/core';

import { IconComponent } from '../../shared/ui/icon/icon.component';
import { NotificationsStateService, fechaYHora } from '../../core/realtime/notifications-state.service';
import { Router } from '@angular/router';
import { NotificacionResponse } from '../../core/api/notificaciones-api.service';
import { FocoDirective } from '../../shared/ui/foco/foco.directive';
import { ShellNavigationService } from '../shell/shell-navigation.service';
import { abrirNotificacion } from './abrir-notificacion';

/**
 * Desplegable de notificaciones que abre la campana del navbar: las tres más recientes, con su número, estado, fecha y
 * hora, y «Ver todas las notificaciones».
 *
 * Lee `NotificationsStateService` — la misma fuente del contador de la campana. Al tocar una notificación la marca como
 * leída y abre Bandeja › Recibidos, que es donde está la solicitud (las cadenas incorporadas abren Documentos y
 * registros › Registros).
 *
 * @usar
 * - Solo como desplegable de la campana de `siaf-navbar`, que lo pinta al abrirse y lo quita al recibir `closed`.
 * - Para revisar de un vistazo lo que le llegó a quien tiene la sesión y saltar a su bandeja.
 * @evitar
 * - Para el historial completo, con filtro y paginación: usar `siaf-tray-notifications-view` (Bandeja › Notificaciones).
 * - Para avisar el resultado de una acción del usuario: usar `siaf-snackbar` o `siaf-alert`.
 * - Suelto en una pantalla: `open` no lo oculta (lo decide quien lo pinta) y su posición supone la campana del navbar.
 * @teclado
 * - **Tab**: al abrir, el foco entra en la primera notificación; luego recorre las demás y «Ver todas las
 *   notificaciones», y puede salir del panel (no atrapa el foco: no es modal).
 * - **Escape**: cierra el panel (emite `closed`) y el foco vuelve a la campana.
 * - **Enter / Espacio**: en una notificación, emite `closed` y abre Recibidos; en «Ver todas las notificaciones», abre
 *   el historial.
 * @accesibilidad
 * - **1.3.1 Información y relaciones (A)**: encabezado `h3` y notificaciones en lista `ul`/`li`; cada una es un
 *   `<button>` cuyo nombre reúne título, número, estado, fecha y hora.
 * - **1.4.3 Contraste mínimo (AA)**: título, número, estado y fecha usan `text-text` (16.29:1 / 16.53:1) sobre la
 *   superficie.
 * - **2.4.7 Foco visible (AA)**: cada botón muestra un contorno azul de 2 px con `focus-visible`.
 * - **4.1.2 Nombre, función y valor (A)**: el panel es `role="dialog"` con `aria-label="Notificaciones"`, y la campana
 *   de `siaf-navbar` publica `aria-expanded` y `aria-haspopup="dialog"`.
 */
@Component({
  selector: 'siaf-notifications-panel',
  standalone: true,
  imports: [FocoDirective, IconComponent],
  template: `
    <div
      class="fixed inset-x-2 top-[60px] z-50 overflow-hidden rounded-siaf-md bg-surface p-siaf-md text-text shadow-siaf-elevation-2 sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-[400px] sm:max-w-[calc(100vw-32px)]"
      role="dialog"
      aria-label="Notificaciones"
      [siafFoco]="open"
      [siafFocoAtrapar]="false"
      (siafFocoEscape)="closed.emit()"
      (click)="$event.stopPropagation()"
    >
      <h3 class="m-0 pb-siaf-xs text-xl font-bold leading-7">Notificaciones</h3>

      @if (recientes().length === 0) {
        <div class="flex flex-col items-center gap-siaf-sm py-siaf-xl text-center">
          <siaf-icon class="text-[var(--sys-color-text-neutral-low)]" name="notifications_off" [size]="32" />
          <p class="m-0 text-sm text-[var(--sys-color-text-neutral-medium)]">No tienes notificaciones nuevas.</p>
        </div>
      } @else {
        <ul class="m-0 flex list-none flex-col p-0">
          @for (notif of recientes(); track notif.id) {
            <li class="border-b border-[var(--sys-color-divider-default)]">
              <button
                class="flex w-full flex-col gap-1 px-siaf-sm py-siaf-sm text-left transition hover:bg-surface-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--sys-color-border-states-focus)]"
                type="button"
                (click)="abrir(notif)"
              >
                <strong class="text-sm font-bold leading-5">{{ notif.titulo }}</strong>
                @if (notif.detalle) {
                  <strong class="text-xs font-bold">{{ notif.detalle }}</strong>
                }
                <span class="flex w-full items-end justify-between gap-siaf-md">
                  <span class="flex flex-col gap-1">
                    <strong class="text-xs font-bold">Nº {{ notif.documento?.numero }}</strong>
                    <span class="text-sm">{{ notif.mensaje }}</span>
                  </span>
                  <span class="flex flex-col items-end gap-1 text-xs tabular-nums">
                    <span>{{ fechaYHora(notif.createdAt).fecha }}</span>
                    <span>{{ fechaYHora(notif.createdAt).hora }}</span>
                  </span>
                </span>
              </button>
            </li>
          }
        </ul>
      }

      <button
        class="mt-siaf-sm w-full rounded-siaf-md bg-surface-muted py-siaf-sm text-sm font-bold hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sys-color-border-states-focus)]"
        type="button"
        data-ver-todas
        (click)="verTodas()"
      >
        Ver todas las notificaciones
      </button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationsPanelComponent {
  protected readonly state = inject(NotificationsStateService);
  private readonly shell = inject(ShellNavigationService);
  private readonly router = inject(Router);

  @Input() open = false;
  @Output() closed = new EventEmitter<void>();

  readonly recientes = computed(() => this.state.notifications().slice(0, 3));
  readonly fechaYHora = fechaYHora;

  abrir(notif: NotificacionResponse): void {
    this.closed.emit();
    abrirNotificacion(notif, this.state, this.shell, this.router);
  }

  verTodas(): void {
    this.closed.emit();
    this.shell.openTray('Notificaciones');
  }
}
