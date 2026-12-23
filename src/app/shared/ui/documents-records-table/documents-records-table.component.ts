import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { NotificationsStateService } from '../../../core/realtime/notifications-state.service';
import type { DocumentsRecordsColumn, DocumentsRecordsRow, DocumentsRecordsTab } from '../../types/documents-records.types';
import { FlowStatus, FlowStatusTagComponent } from '../flow-status-tag/flow-status-tag.component';
import { IconComponent } from '../icon/icon.component';
import { RecordStatus, RecordStatusTagComponent } from '../record-status-tag/record-status-tag.component';
import { TooltipDirective } from '../tooltip/tooltip.directive';

export type DocumentsRecordsSelectionChange = {
  row: DocumentsRecordsRow;
  selected: boolean;
};

/**
 * Tabla de las pestañas Documentos / Registros: columnas configurables, celdas por tipo
 * (enlace al documento, tag de flujo, tag de registro), checkbox de selección y botón de historial.
 *
 * Es la tabla interna de `siaf-documents-records-page`; para una grilla nueva compón la grilla
 * estándar (`siaf-table-controls` arriba + `siaf-pagination Bottom` abajo) alrededor de ella.
 *
 * Una fila con `aviso` muestra, junto a su casilla, un ícono de información con ese texto como tooltip.
 *
 * @usar
 * - En las pestañas Documentos / Registros de `siaf-documents-records-page` (plan de cuentas, asiento de ajuste,
 *   catálogo de ajuste, catálogos de eventos, apertura contable y contabilización).
 * - Cuando las columnas vienen de configuración (`DocumentsRecordsColumn` con `kind`, `align` y `widthClass`) y el
 *   panel de columnas decide cuáles se ven.
 * - Con `selectionDisabled` para dejar marcables solo los documentos de la acción masiva: Elaborados para el creador
 *   (Verificar) y Verificados para el aprobador (Aprobar).
 * @evitar
 * - Para un listado de solo lectura con texto plano: `siaf-table`.
 * - Usarla sola, sin barra ni paginado: va dentro de la grilla estándar (`siaf-table-controls` arriba, con el
 *   seleccionar todo, y `siaf-pagination` con `position="Bottom"` y `rowPage` abajo).
 * - Mientras llegan las filas: `siaf-table-skeleton` con las mismas columnas y `minWidthClass`, no la tabla vacía.
 * - Copiar su marcado en otra pantalla: `siaf-tray-documents-view` todavía tiene una tabla parecida hecha a mano.
 * @teclado
 * - **Tab**: recorre, fila por fila, el checkbox (solo en Documentos), el enlace al documento y el botón de historial;
 *   un checkbox deshabilitado queda fuera.
 * - **Espacio**: marca o desmarca el checkbox de la fila (emite `selectionChanged`).
 * - **Enter**: en el enlace, abre el documento (`routerLink`).
 * - **Enter / Espacio**: en el botón de historial, emiten `historyOpened`.
 * @accesibilidad
 * - **1.3.1 Información y relaciones (A)**: `<table>` con `<thead>` y un `<th>` por columna (sin `scope`, que con una
 *   sola fila de cabecera no hace falta); las columnas del checkbox y del historial tienen el `<th>` vacío. No ordena
 *   columnas, así que no aplica `aria-sort`.
 * - **Pendiente · 4.1.2 Nombre, función y valor (A)**: el checkbox de cada fila no tiene nombre (ni `aria-label` ni
 *   `<label>`). El botón de historial sí lleva `aria-label`, pero en Registros dice siempre «Ver historial de cuenta
 *   contable», también en los asientos de ajuste.
 * - **Pendiente · 2.1.1 Teclado (A)**: la fila no es clicable y sus acciones son nativas, pero el texto completo de
 *   las cabeceras y celdas cortadas solo sale con `siafTooltip` al pasar el mouse: esas celdas no reciben foco (el
 *   enlace sí lo muestra al enfocarlo).
 * - **1.4.13 Contenido en hover o foco (AA)**: ese tooltip se cierra con Escape y se puede recorrer con el puntero.
 * - **Pendiente · 1.4.3 Contraste mínimo (AA)**: el enlace va en `text-neutral-high` (16.29:1 / 16.53:1) y «Nuevo» en
 *   blanco sobre `bg-brand-primary` (8.79:1 / 6.67:1), pero la etiqueta Observado de `siaf-flow-status-tag` (también
 *   Pendiente y Fallido) da 3.39:1 en claro, y el enlace en hover (`text-brand-primary`) pinta en oscuro con
 *   `bg-brand-primary` (2.66:1 sobre la superficie).
 * - **1.4.1 Uso del color (A)**: los estados llevan su nombre en la etiqueta y «Nuevo» es texto.
 * - **2.4.7 Foco visible (AA)**: sin estilo propio: enlace, checkbox y botón muestran el anillo nativo del navegador.
 * - **2.5.8 Tamaño del objetivo (AA)**: botón de historial de 32 px; el checkbox mide 16 px, pero cumple por
 *   espaciado (celda de 40 × 58 px).
 */
@Component({
  selector: 'siaf-documents-records-table',
  standalone: true,
  imports: [FlowStatusTagComponent, IconComponent, NgClass, RecordStatusTagComponent, RouterLink, TooltipDirective],
  template: `
    <div class="siaf-table-scroll min-w-0">
      <table class="w-full border-collapse text-left text-sm" [ngClass]="minWidthClass">
        <thead>
          @if (grupos.length > 0) {
            <tr class="bg-surface-high text-[10px] font-bold uppercase text-text">
              @if (conCasillas) {
                <th class="rounded-tl-siaf-sm px-siaf-sm py-siaf-sm" [class.w-10]="!conAvisos" [class.w-20]="conAvisos" rowspan="2"></th>
              }
              @for (grupo of grupos; track $index; let primero = $first) {
                <th class="border-b border-[var(--sys-color-divider-strong)] py-siaf-sm text-center" [class.px-siaf-md]="!compacta" [class.px-siaf-xs]="compacta" [class.border-l]="!primero" [attr.colspan]="grupo.columnas" [attr.rowspan]="grupo.doble ? 2 : null">{{ grupo.etiqueta }}</th>
              }
              @if (historial) {
                <th class="sticky right-0 w-14 border-l border-[var(--sys-color-divider-strong)] bg-surface-high px-siaf-sm py-siaf-sm" rowspan="2"></th>
              }
            </tr>
          }
          <tr class="bg-surface-high text-[10px] font-bold uppercase text-text">
            @if (conCasillas && grupos.length === 0) {
              <th class="rounded-l-siaf-sm px-siaf-sm py-siaf-sm" [class.w-10]="!conAvisos" [class.w-20]="conAvisos"></th>
            }
            @for (column of columns; track column.key; let i = $index) {
              @if (!column.encabezadoDoble) {
              <!-- MFD RF-01: al superponer el mouse se muestra el texto completo de la columna -->
              <th class="truncate py-siaf-sm" [class.px-siaf-md]="!compacta" [class.px-siaf-xs]="compacta" siafTooltip [class.border-l]="iniciaGrupo(i)" [class.border-[var(--sys-color-divider-strong)]]="iniciaGrupo(i)" [ngClass]="[column.widthClass || 'w-[180px]', column.align === 'right' ? 'text-right' : column.align === 'center' ? 'text-center' : 'text-left']">{{ column.label }}</th>
              }
            }
            @if (grupos.length === 0 && compacta) {
              <th class="w-full" aria-hidden="true"></th>
            }
            @if (grupos.length === 0 && historial) {
              <th class="sticky right-0 w-14 rounded-r-siaf-sm border-l border-[var(--sys-color-divider-strong)] bg-surface-high px-siaf-sm py-siaf-sm"></th>
            }
          </tr>
        </thead>
        <tbody class="[&_siaf-flow-status-tag]:normal-case [&_siaf-record-status-tag]:normal-case" [class.uppercase]="mayusculas">
          @if (grupoFilas) {
            <tr class="border-b border-[var(--sys-color-divider-default)] bg-surface" [class.h-12]="!compacta" [class.h-10]="compacta">
              @if (conCasillas) {
                <td class="px-siaf-sm py-siaf-xs">
                  <button class="inline-flex size-8 items-center justify-center rounded-siaf-md transition hover:bg-surface-muted" type="button" [attr.aria-expanded]="grupoAbierto" [attr.aria-label]="(grupoAbierto ? 'Contraer ' : 'Expandir ') + grupoFilas" (click)="grupoAbierto = !grupoAbierto">
                    <siaf-icon [name]="grupoAbierto ? 'keyboard_arrow_down' : 'keyboard_arrow_right'" [size]="24" />
                  </button>
                </td>
              }
              <td class="px-siaf-md py-siaf-sm text-sm font-bold text-text" [attr.colspan]="columns.length + (historial ? 1 : 0)">
                @if (!conCasillas) {
                  <button class="mr-siaf-xs inline-flex size-8 items-center justify-center rounded-siaf-md align-middle transition hover:bg-surface-muted" type="button" [attr.aria-expanded]="grupoAbierto" [attr.aria-label]="(grupoAbierto ? 'Contraer ' : 'Expandir ') + grupoFilas" (click)="grupoAbierto = !grupoAbierto">
                    <siaf-icon [name]="grupoAbierto ? 'keyboard_arrow_down' : 'keyboard_arrow_right'" [size]="24" />
                  </button>
                }
                {{ grupoFilas }}
              </td>
            </tr>
          }
          @for (row of grupoFilas && !grupoAbierto ? [] : rows; track rowTrackValue(row, $index)) {
            <tr class="border-b border-[var(--sys-color-divider-default)] bg-surface hover:bg-[var(--sys-color-bg-states-light-hover)]" [class.h-12]="activeTab === 'records' && !compacta" [class.h-10]="compacta && activeTab !== 'records'" [class.h-8]="filasBajas" [class.cursor-pointer]="seAbre(row)" (click)="abrirDesdeFila($event, row)" [attr.tabindex]="seAbre(row) ? 0 : null" (keydown.enter)="abrirDesdeFila($event, row)">
              @if (conCasillas) {
                <td class="px-siaf-sm" [class.py-siaf-xs]="!filasBajas" [class.py-0.5]="filasBajas" [class.h-[58px]]="activeTab === 'documents' && !compacta" [class.h-10]="compacta && activeTab !== 'records'">
                  <span class="flex items-center gap-siaf-sm">
                    <input
                      class="size-4 disabled:cursor-not-allowed"
                      type="checkbox"
                      [checked]="row.selected"
                      [disabled]="selectionDisabled(row)"
                      (change)="onSelectionChange(row, $event)"
                    />
                    @if (row['aviso']; as aviso) {
                      <button class="inline-flex size-6 shrink-0 items-center justify-center rounded-full focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-[var(--sys-color-border-states-focus)]" type="button" [attr.aria-label]="aviso" [siafTooltip]="$any(aviso)" tooltipMode="always" data-aviso>
                        <siaf-icon name="info" [size]="20" />
                      </button>
                    }
                  </span>
                </td>
              }
              @for (column of columns; track column.key; let i = $index) {
                <td [class.px-siaf-md]="!compacta" [class.px-siaf-xs]="compacta" [class.py-siaf-sm]="!compacta" [class.py-siaf-xxs]="compacta && activeTab !== 'records'" [class.py-0.5]="filasBajas" [class.border-l]="iniciaGrupo(i)" [class.border-[var(--sys-color-divider-default)]]="iniciaGrupo(i)" [ngClass]="[column.align === 'right' ? 'text-right' : column.align === 'center' ? 'text-center' : 'text-left', column.kind === 'document-link' ? 'max-w-[440px]' : '']">
                  @if (column.kind === 'document-link') {
                    <span class="flex min-w-0 items-center gap-siaf-xs">
                      <a class="min-w-0 flex-1 truncate text-sm leading-normal text-text hover:text-brand-primary" siafTooltip [routerLink]="documentRoute(row)" (click)="onDocumentClick(row)">{{ row[column.key] }}</a>
                      @if (row['isNew']) {
                        <span class="inline-flex shrink-0 items-center rounded-full bg-brand-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Nuevo</span>
                      }
                    </span>
                  } @else if (column.kind === 'flow-status') {
                    <siaf-flow-status-tag [status]="flowStatus(row[column.key])" size="small" />
                  } @else if (column.kind === 'record-status') {
                    <siaf-record-status-tag [status]="recordStatus(row[column.key])" [size]="activeTab === 'records' ? 'small' : 'standard'" />
                  } @else if (column.key === 'number' && seAbre(row)) {
                    <!-- Solo informativo: pulsar el número no abre la solicitud. -->
                    <span class="block truncate" data-solo-informativo>{{ row[column.key] }}</span>
                  } @else {
                    <span class="block truncate" siafTooltip>{{ row[column.key] }}</span>
                  }
                </td>
              }
@if (compacta && grupos.length === 0) {
              <td aria-hidden="true"></td>
              }
@if (historial) {
              <td class="sticky right-0 border-l border-[var(--sys-color-divider-strong)] bg-surface px-siaf-sm" [class.py-siaf-xs]="!compacta" [class.py-siaf-xxs]="compacta && activeTab !== 'records'" [class.py-0]="filasBajas">
                <button class="inline-flex items-center justify-center rounded-siaf-md transition hover:bg-surface-muted active:bg-[var(--sys-color-bg-states-dark-pressed)]" [class.size-8]="!filasBajas" [class.size-7]="filasBajas" type="button" [attr.aria-label]="activeTab === 'records' ? 'Historial de registro' : 'Historial de documento'" [siafTooltip]="activeTab === 'records' ? 'Historial de registro' : 'Historial de documento'" (click)="historyOpened.emit(row)">
                  <siaf-icon name="history" [size]="20" />
                </button>
              </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocumentsRecordsTableComponent {
  private readonly notificationsState = inject(NotificationsStateService);

  @Input() activeTab: DocumentsRecordsTab = 'documents';
  @Input() columns: DocumentsRecordsColumn[] = [];
  /** Casillas de selección en Registros (en Documentos siempre están). */
  @Input() selectable = false;
  /** Columna fija con el botón «Historial» al final de cada fila. Apagarla en las consultas sin historial. */
  @Input() historial = true;
  /** Muestra en MAYÚSCULAS el contenido de las filas (solo al mostrar: los datos no cambian); las etiquetas de estado conservan su estilo. */
  @Input() mayusculas = false;
  /** Filas más bajas y columnas ajustadas a su contenido; el espacio que sobra queda al final. */
  @Input() compacta = false;
  /** En Registros, la tabla compacta reduce además el alto de cada fila. */
  get filasBajas(): boolean {
    return this.compacta && this.activeTab === 'records';
  }
  /** Las filas de Registros también emiten `rowOpened`. */
  @Input() abrirRegistros = false;
  /** Fila de grupo desplegable sobre las filas (con chevron); vacío = lista plana. */
  @Input() grupoFilas = '';
  grupoAbierto = true;
  @Input() rows: DocumentsRecordsRow[] = [];
  @Input() minWidthClass = '';
  @Input() recordTrackKey = '';
  @Input() documentRoute: (row: DocumentsRecordsRow) => string = () => '';
  @Input() selectionDisabled: (row: DocumentsRecordsRow) => boolean = () => false;

  @Output() selectionChanged = new EventEmitter<DocumentsRecordsSelectionChange>();
  @Output() historyOpened = new EventEmitter<DocumentsRecordsRow>();
  /** Clic (o Enter) en una fila de Documentos con `solicitudId` (su número es solo informativo) o, con `abrirRegistros`, de Registros. */
  @Output() rowOpened = new EventEmitter<DocumentsRecordsRow>();

  seAbre(row: DocumentsRecordsRow): boolean {
    return this.activeTab === 'documents' ? typeof row['solicitudId'] === 'string' : this.abrirRegistros;
  }

  /** La casilla, los botones y los enlaces de la fila hacen lo suyo. */
  abrirDesdeFila(event: Event, row: DocumentsRecordsRow): void {
    if (!this.seAbre(row) || (event.target as HTMLElement).closest('button, a, input, label, [data-solo-informativo]')) return;
    this.rowOpened.emit(row);
  }

  /** Alguna fila trae `aviso`: la columna de la casilla se ensancha para su ícono de información. */
  get conAvisos(): boolean {
    return this.rows.some((row) => !!row['aviso']);
  }

  get conCasillas(): boolean {
    return this.activeTab === 'documents' || this.selectable;
  }

  /** Bloques de la cabecera agrupada: columnas seguidas con el mismo `grupo`; vacío si ninguna lo declara. */
  get grupos(): { etiqueta: string; columnas: number; doble?: boolean }[] {
    if (!this.columns.some((c) => c.grupo)) return [];
    const bloques: { etiqueta: string; columnas: number; doble?: boolean }[] = [];
    for (const column of this.columns) {
      if (column.encabezadoDoble) {
        bloques.push({ etiqueta: column.label, columnas: 1, doble: true });
        continue;
      }
      const etiqueta = column.grupo ?? '';
      const ultimo = bloques[bloques.length - 1];
      if (ultimo && !ultimo.doble && ultimo.etiqueta === etiqueta) ultimo.columnas++;
      else bloques.push({ etiqueta, columnas: 1 });
    }
    return bloques;
  }

  /** Primera columna de un bloque que no es el primero: lleva el divisor vertical. */
  iniciaGrupo(indice: number): boolean {
    const columna = this.columns[indice];
    if (indice === 0 || (!columna.grupo && !columna.encabezadoDoble)) return false;
    const anterior = this.columns[indice - 1];
    return columna.encabezadoDoble || anterior.encabezadoDoble || columna.grupo !== anterior.grupo;
  }

  rowTrackValue(row: DocumentsRecordsRow, index: number): string | number {
    const key = this.activeTab === 'documents' ? 'number' : this.recordTrackKey;
    const value = row[key];
    // Si el valor está vacío o es placeholder ("—", "-"), usar index para evitar colisiones
    if (!value || value === '—' || value === '-') {
      return `idx-${index}`;
    }
    return String(value);
  }

  onDocumentClick(row: DocumentsRecordsRow): void {
    const documentId = row['documentId'];
    if (typeof documentId === 'string' && documentId) {
      void this.notificationsState.marcarLeidaPorDocumento(documentId);
    }
  }

  onSelectionChange(row: DocumentsRecordsRow, event: Event): void {
    this.selectionChanged.emit({
      row,
      selected: (event.target as HTMLInputElement).checked
    });
  }

  recordStatus(value: unknown): RecordStatus {
    const statuses: RecordStatus[] = ['Activo', 'Inactivo', 'Anulado', 'En Proceso', 'Validado', 'Eliminado', 'Abierto', 'Cerrado', 'Procesado'];
    return statuses.includes(value as RecordStatus) ? (value as RecordStatus) : 'Activo';
  }

  flowStatus(value: unknown): FlowStatus {
    const statuses: FlowStatus[] = [
      'Elaborado',
      'Registrado',
      'Verificado',
      'Validado',
      'Revisado',
      'Generado',
      'En proceso',
      'Autorizado',
      'Firmado',
      'Aprobado',
      'Aceptado',
      'Publicado',
      'Procesado',
      'Observado',
      'Pendiente',
      'Fallido',
      'Eliminado',
      'Rechazado',
      'Anulado'
    ];

    return statuses.includes(value as FlowStatus) ? (value as FlowStatus) : 'Elaborado';
  }
}

