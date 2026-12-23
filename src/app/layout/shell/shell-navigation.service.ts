import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

/**
 * Canal de eventos para que cualquier página le pida al shell abrir uno de sus paneles flotantes.
 *
 * Expone tres `Subject` sin estado (menú de procesos, crear documento y bandeja) a los que `AppShellComponent` se
 * suscribe; evita que las páginas tengan que inyectar el shell o duplicar su lógica de apertura.
 */
@Injectable({ providedIn: 'root' })
export class ShellNavigationService {
  private readonly processMenuRequestedSubject = new Subject<void>();
  private readonly createDocumentRequestedSubject = new Subject<void>();

  private readonly trayRequestedSubject = new Subject<string>();

  readonly trayRequested$ = this.trayRequestedSubject.asObservable();
  readonly processMenuRequested$ = this.processMenuRequestedSubject.asObservable();
  readonly createDocumentRequested$ = this.createDocumentRequestedSubject.asObservable();

  /** Abre una sección de la Bandeja («Recibidos», «Notificaciones»…). */
  openTray(seccion: string): void {
    this.trayRequestedSubject.next(seccion);
  }

  openProcessMenu(): void {
    this.processMenuRequestedSubject.next();
  }

  openCreateDocument(): void {
    this.createDocumentRequestedSubject.next();
  }
}
