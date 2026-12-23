import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ViewChild, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { CurrentUserService } from '../../../../../core/auth/current-user.service';
import { PermissionService } from '../../../../../core/auth/permission.service';
import { ENTIDAD_FLUJO_DGPP, ENTIDAD_FLUJO_RREE } from '../../../../../core/state/clasificador-solicitudes.service';
import { DocumentsRecordsPageComponent } from '../../../../../shared/components/documents-records-page/documents-records-page.component';
import type { DocumentsRecordsConfig, DocumentsRecordsRow } from '../../../../../shared/types/documents-records.types';
import { CLASIFICADOR_PROGRAMATICO_DOCUMENTS_CONFIG } from '../../config/clasificador-programatico-documents.config';
import { RegistroDetalleComponent } from '../solicitud/registro-detalle/registro-detalle.component';
import { registroDesdeFila } from './registro-desde-fila';

const AVISO_INCORPORADA = 'La cadena ha sido incorporada por DGPP';
const ENTE_RECTOR_DGPP = 'DIRECCIÓN GENERAL DE PRESUPUESTO PÚBLICO';

/**
 * Vista de quien crea en la DGPP: en Documentos, «Unidad ejecutora» pasa a ser «Ente rector» (y sale la columna de
 * ente rector que ya había); en Registros no va la fila de agrupación de la unidad ejecutora.
 */
function vistaDelEnteRector(config: DocumentsRecordsConfig): DocumentsRecordsConfig {
  return {
    ...config,
    documentColumns: config.documentColumns
      .filter((columna) => columna.key !== 'enteRector')
      .map((columna) => (columna.key === 'entity' ? { ...columna, label: 'Ente rector' } : columna)),
    documentRows: config.documentRows.map((fila) => ({ ...fila, entity: ENTE_RECTOR_DGPP })),
    fieldsMenuOptions: config.fieldsMenuOptions?.filter((opcion) => opcion.label !== 'Unidad ejecutora'),
    filterCampoOptions: config.filterCampoOptions
      ?.filter((opcion) => opcion.value !== 'enteRector')
      .map((opcion) => (opcion.value === 'entity' ? { ...opcion, label: 'Ente rector' } : opcion)),
    recordGroupLabel: undefined,
  };
}

/**
 * «Documentos y registros» del clasificador programático (nodo de Figma 406:10759): pantalla de ejemplo
 * del taller, sin proceso real detrás. La pantalla entera la arma `siaf-documents-records-page`; acá se
 * le pasa la configuración fija con las filas del diseño y, al pulsar un registro, se muestra su detalle. Al creador de
 * Relaciones Exteriores le marca la cadena que incorporó la DGPP, y el de la DGPP la ve con su «Ente rector». Con `?pestana=registros` abre esa pestaña.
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
export class ClasificadorProgramaticoDocumentsComponent implements AfterViewInit {
  @ViewChild(DocumentsRecordsPageComponent) private pagina?: DocumentsRecordsPageComponent;
  private readonly usuario = inject(CurrentUserService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly config = CLASIFICADOR_PROGRAMATICO_DOCUMENTS_CONFIG;
  private readonly permisos = inject(PermissionService);
  /** Revisor, Evaluador y Aprobador solo atienden solicitudes: sin opciones de creación no hay «Crear documento». */
  readonly configDeLaLista = computed(() => {
    const rol = this.permisos.currentRole();
    if (['reviewer', 'evaluator', 'approver'].includes(rol)) return { ...this.config, createDocumentOptions: [] };
    if (rol !== 'creator') return this.config;
    const entidadId = this.usuario.user().entidadId;
    if (entidadId === ENTIDAD_FLUJO_DGPP) return vistaDelEnteRector(this.config);
    if (entidadId !== ENTIDAD_FLUJO_RREE) return this.config;
    return { ...this.config, recordRows: this.config.recordRows.map((fila, i) => (i === 0 ? { ...fila, aviso: AVISO_INCORPORADA } : fila)) };
  });
  readonly fila = signal<DocumentsRecordsRow | null>(null);
  readonly registro = computed(() => {
    const fila = this.fila();
    return fila ? registroDesdeFila(fila) : null;
  });
  readonly fechaDesde = computed(() => String(this.fila()?.['fechaDesde'] ?? ''));

  ngAfterViewInit(): void {
    this.ruta.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((parametros) => {
      if (parametros.get('pestana') !== 'registros') return;
      // Fuera del ciclo de detección en curso; después se limpia la URL para que otro aviso vuelva a surtir efecto.
      queueMicrotask(() => {
        this.fila.set(null);
        this.pagina?.abrirPestana('records');
        void this.router.navigate([], { relativeTo: this.ruta, queryParams: {}, replaceUrl: true });
      });
    });
  }
}
