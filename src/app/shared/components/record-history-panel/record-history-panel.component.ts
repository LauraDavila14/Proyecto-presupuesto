import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, computed, signal } from '@angular/core';

import type { RecordHistory, RecordHistoryEntry, RecordHistoryField, RecordHistorySection } from '../../types/documents-records.types';
import { ActionTrackerComponent } from '../../ui/action-tracker/action-tracker.component';
import { FocoDirective } from '../../ui/foco/foco.directive';
import { IconComponent } from '../../ui/icon/icon.component';
import { RecordStatusTagComponent } from '../../ui/record-status-tag/record-status-tag.component';
import { SidePanelAnimacion } from '../../ui/side-panel-animacion';
import { StepItem, StepsComponent } from '../../ui/steps/steps.component';
import { TooltipDirective } from '../../ui/tooltip/tooltip.directive';

/**
 * Panel «Historial del registro» (Figma 3267:458260): los movimientos de un registro (su creación y sus
 * modificaciones) y el detalle del que se elija. A la izquierda, una tarjeta por movimiento (N° de documento, tipo de
 * registro y fecha) unidas por una línea de tiempo; a la derecha, el documento (nombre, número, tipo de acción y
 * estado del registro), el detalle del registro en solo lectura por secciones y, al pie, quién elaboró, verificó y
 * aprobó el documento. Los datos no los pide a ninguna API: los arma la configuración de la pantalla
 * (`buildRecordHistory` de `DocumentsRecordsConfig`) y llegan en `history`.
 *
 * Abre con el movimiento más antiguo (la creación). Elegir otra tarjeta cambia el detalle y no cierra el panel.
 *
 * @usar
 * - Con `siaf-documents-records-page`, cuando el historial de un registro es su propia línea de movimientos y no el de
 *   la solicitud que lo creó (`buildRecordHistory` en la config).
 * - Para revisar en solo lectura cómo quedó un registro tras cada documento que lo tocó.
 * @evitar
 * - Para el historial de estados de un documento: `siaf-document-history-panel`; para registros del plan de cuentas o
 *   asientos de ajuste: `siaf-account-history-panel` o `siaf-asiento-history-panel`.
 * - Para modificar el registro: el panel es de solo lectura; el cambio va por una solicitud.
 * @teclado
 * - **Tab**: al abrir, el foco entra en la X; recorre las tarjetas de movimientos y da la vuelta sin salir del panel.
 * - **Enter / Espacio** en una tarjeta: la elige y muestra su detalle.
 * - **Enter / Espacio** en la X, o **Escape**: cierran el panel (emite `closed`) y el foco vuelve al botón de historial.
 * @accesibilidad
 * - **4.1.2 Nombre, función y valor (A)**: es `role="dialog"` con `aria-modal="true"` y nombre desde su título; la X
 *   se llama «Cerrar historial del registro».
 * - **1.3.1 Información y relaciones (A)**: títulos `h2` y `h3` por sección; las tarjetas son una lista ordenada de
 *   botones (`siaf-steps`).
 * - **1.4.1 Uso del color (A)**: el estado del registro va en `siaf-record-status-tag`, con ícono y texto.
 * - **2.4.3 Orden del foco (A)**: con `siafFoco`, al abrir lleva el foco a la X y lo retiene en el panel; al cerrar (X,
 *   Escape o clic en el fondo) lo devuelve al botón de historial.
 */
@Component({
  selector: 'siaf-record-history-panel',
  standalone: true,
  imports: [ActionTrackerComponent, FocoDirective, IconComponent, NgTemplateOutlet, RecordStatusTagComponent, StepsComponent, TooltipDirective],
  template: `
    @if (anim.visible()) {
      <section class="siaf-sidepanel-overlay fixed inset-y-0 left-0 right-0 z-50 bg-black/55 pl-0 lg:pl-[65px]" [class.cerrando]="anim.cerrando()" aria-modal="true" role="dialog" aria-labelledby="record-history-title" (click)="closed.emit()">
        <aside class="flex h-screen w-full flex-col overflow-hidden bg-surface text-text shadow-siaf-lg lg:rounded-l-siaf-md" [siafFoco]="open" (siafFocoEscape)="closed.emit()" (click)="$event.stopPropagation()">
          <header class="flex h-14 shrink-0 items-center gap-siaf-xs px-siaf-md">
            <h2 id="record-history-title" class="m-0 min-w-0 flex-1 text-base font-bold uppercase leading-normal tracking-[0.02px] text-text">Historial del registro</h2>
            <button class="inline-flex size-10 items-center justify-center rounded-siaf-md text-text transition hover:bg-surface-muted active:bg-[var(--sys-color-bg-states-light-pressed)]" type="button" aria-label="Cerrar historial del registro" (click)="closed.emit()">
              <siaf-icon name="close" [size]="24" />
            </button>
          </header>

          @if (entry(); as e) {
            <div class="min-h-0 flex-1 overflow-y-auto bg-surface">
              <div class="mx-auto grid min-h-full w-full max-w-[1160px] grid-cols-1 gap-[64px] px-siaf-md py-siaf-md sm:px-siaf-xl lg:grid-cols-[210px_minmax(0,890px)] lg:px-0">
                <aside class="hidden lg:block">
                  <siaf-steps class="sticky top-siaf-md block" variant="cards" [steps]="tarjetas()" [activeStep]="elegido()" (activeStepChange)="elegido.set($event)" />
                </aside>

                <section class="flex min-w-0 flex-col gap-siaf-sm">
                  <section class="rounded-siaf-md border border-[var(--sys-color-divider-strong)] bg-surface px-siaf-lg py-siaf-md">
                    <ng-container [ngTemplateOutlet]="campoResumen" [ngTemplateOutletContext]="{ label: 'Documento', value: e.document }" />
                    <div class="mt-siaf-lg grid gap-siaf-md md:grid-cols-3">
                      <ng-container [ngTemplateOutlet]="campoResumen" [ngTemplateOutletContext]="{ label: 'Nro de documento', value: e.documentNumber }" />
                      <ng-container [ngTemplateOutlet]="campoResumen" [ngTemplateOutletContext]="{ label: 'Tipo de acción', value: e.actionType }" />
                      <div class="flex min-w-0 flex-col gap-siaf-xxs">
                        <span class="text-[11px] font-medium uppercase leading-none tracking-[0.66px] text-text-muted">Estado del registro</span>
                        <siaf-record-status-tag [status]="e.status" size="small" />
                      </div>
                    </div>
                  </section>

                  <section class="rounded-siaf-md border border-[var(--sys-color-divider-strong)] bg-surface px-siaf-xl py-siaf-xl">
                    <header class="mb-siaf-xl">
                      <h2 class="m-0 text-base font-bold uppercase leading-normal tracking-[0.02px] text-text">{{ e.detailTitle }}</h2>
                    </header>
                    <div class="flex flex-col gap-siaf-xl">
                      @for (seccion of e.sections; track seccion.title) {
                        <section class="flex flex-col gap-siaf-md">
                          <h3 class="m-0 flex min-h-10 items-center text-sm font-bold uppercase leading-normal tracking-[0.02px] text-text">{{ seccion.title }}</h3>
                          <div class="grid gap-x-siaf-xl gap-y-siaf-md" [class.md:grid-cols-2]="seccion.columns === 2" [class.md:grid-cols-3]="seccion.columns === 3">
                            @for (celda of celdas(seccion); track $index) {
                              @if (celda) {
                                @if (celda.highlight) {
                                  <div class="relative flex min-w-0 flex-col rounded-siaf-md bg-[var(--sys-color-bg-states-light-selected)] px-siaf-sm pb-siaf-xs pt-siaf-sm">
                                    <span class="absolute -top-2 left-siaf-sm bg-surface px-1 text-xs leading-normal text-text-muted">{{ celda.label }}</span>
                                    <span class="text-sm leading-normal text-text">{{ celda.value }}</span>
                                  </div>
                                } @else {
                                  <div class="flex min-w-0 flex-col gap-siaf-xxs px-siaf-sm">
                                    <span class="text-xs leading-normal text-text-muted">{{ celda.label }}</span>
                                    <span class="text-sm leading-normal text-text">{{ celda.value }}</span>
                                    @if (celda.note) {
                                      <span class="text-xs leading-normal text-text-muted">{{ celda.note }}</span>
                                    }
                                  </div>
                                }
                              } @else {
                                <div class="hidden md:block" aria-hidden="true"></div>
                              }
                            }
                          </div>
                        </section>
                      }
                    </div>
                  </section>

                  <section class="rounded-siaf-md border border-[var(--sys-color-divider-strong)] bg-surface">
                    <siaf-action-tracker [summaryItems]="e.responsibles" />
                  </section>
                </section>
              </div>
            </div>
          }

          <ng-template #campoResumen let-label="label" let-value="value">
            <div class="min-w-0">
              <span class="block text-[11px] font-medium uppercase leading-none tracking-[0.66px] text-text-muted">{{ label }}</span>
              <strong class="mt-siaf-xs block text-sm font-normal leading-normal text-text sm:truncate" siafTooltip>{{ value }}</strong>
            </div>
          </ng-template>
        </aside>
      </section>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecordHistoryPanelComponent implements OnChanges {
  @Input() open = false;
  /** Movimientos del registro, del más reciente al más antiguo; `null` o vacío = sin contenido. */
  @Input() history: RecordHistory | null = null;

  @Output() closed = new EventEmitter<void>();

  /** Render animado del panel (entrada/salida por la derecha, 300ms). */
  readonly anim = new SidePanelAnimacion();

  /** Tarjeta elegida, contando desde 1; al abrir vuelve al movimiento más antiguo (la creación). */
  readonly elegido = signal(1);
  private readonly movimientos = signal<RecordHistoryEntry[]>([]);

  readonly entry = computed(() => this.movimientos()[this.elegido() - 1] ?? null);
  readonly tarjetas = computed<StepItem[]>(() =>
    this.movimientos().map((m) => ({
      label: m.recordType,
      fields: [
        { label: 'N° Documento', value: m.documentNumber, weight: 'bold' },
        { label: 'Tipo de registro', value: m.recordType, weight: 'bold' },
        { label: 'Fecha', value: m.date, weight: 'bold' },
      ],
    })),
  );

  /** Datos de una sección en su grilla; con `perRow`, tras cada fila de datos se rellenan las columnas libres. */
  celdas(seccion: RecordHistorySection): (RecordHistoryField | null)[] {
    const porFila = seccion.perRow;
    if (!porFila || porFila >= seccion.columns) return seccion.fields;
    return seccion.fields.flatMap((campo, i) => {
      const relleno = (i + 1) % porFila === 0 ? Array<null>(seccion.columns - porFila).fill(null) : [];
      return [campo, ...relleno];
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) this.anim.actualizar(this.open);
    if (changes['history'] || (changes['open'] && this.open)) {
      this.movimientos.set(this.history?.entries ?? []);
      this.elegido.set(Math.max(1, this.movimientos().length));
    }
  }
}
