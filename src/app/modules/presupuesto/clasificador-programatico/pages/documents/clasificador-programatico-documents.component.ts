import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { PermissionService } from '../../../../../core/auth/permission.service';
import { DocumentsRecordsPageComponent } from '../../../../../shared/components/documents-records-page/documents-records-page.component';
import type { DocumentsRecordsRow } from '../../../../../shared/types/documents-records.types';
import { CLASIFICADOR_PROGRAMATICO_DOCUMENTS_CONFIG } from '../../config/clasificador-programatico-documents.config';
import { RegistroDetalleComponent } from '../solicitud/registro-detalle/registro-detalle.component';
import { registroDesdeFila } from './registro-desde-fila';

/**
 * «Documentos y registros» del clasificador programático (nodo de Figma 406:10759): pantalla de ejemplo
 * del taller, sin proceso real detrás. La pantalla entera la arma `siaf-documents-records-page`; acá se
 * le pasa la configuración fija con las filas del diseño y, al pulsar un registro, se muestra su detalle.
 */
@Component({
  selector: 'siaf-clasificador-programatico-documents',
  standalone: true,
  imports: [DocumentsRecordsPageComponent, RegistroDetalleComponent],
  template: `
    @if (registro(); as detalle) {
      <siaf-registro-detalle [breadcrumbs]="config.breadcrumbs" [registro]="detalle" [fechaDesde]="fechaDesde()" (returned)="fila.set(null)" />
    }
    <!-- Se oculta sin destruirse: al volver del detalle sigue en la pestaña y la página en las que estaba. -->
    <siaf-documents-records-page [hidden]="!!fila()" [config]="configDeLaLista()" (recordOpened)="fila.set($event)" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClasificadorProgramaticoDocumentsComponent {
  readonly config = CLASIFICADOR_PROGRAMATICO_DOCUMENTS_CONFIG;
  private readonly permisos = inject(PermissionService);
  /** Revisor, Evaluador y Aprobador solo atienden solicitudes: sin opciones de creación no hay «Crear documento». */
  readonly configDeLaLista = computed(() =>
    ['reviewer', 'evaluator', 'approver'].includes(this.permisos.currentRole()) ? { ...this.config, createDocumentOptions: [] } : this.config,
  );
  readonly fila = signal<DocumentsRecordsRow | null>(null);
  readonly registro = computed(() => {
    const fila = this.fila();
    return fila ? registroDesdeFila(fila) : null;
  });
  readonly fechaDesde = computed(() => String(this.fila()?.['fechaDesde'] ?? ''));
}
