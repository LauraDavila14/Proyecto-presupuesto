import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';

import { FormTableSearchComponent } from '../../../../../../shared/components/form-table-search/form-table-search.component';
import { PaginationComponent } from '../../../../../../shared/components/pagination/pagination.component';
import { ButtonComponent } from '../../../../../../shared/ui/button/button.component';
import { CheckboxComponent } from '../../../../../../shared/ui/checkbox/checkbox.component';
import { SidePanelComponent } from '../../../../../../shared/ui/side-panel/side-panel.component';
import { TextFieldComponent } from '../../../../../../shared/ui/text-field/text-field.component';
import { TooltipDirective } from '../../../../../../shared/ui/tooltip/tooltip.directive';
import { VER_CLASIFICADOR_FILAS } from '../../../config/clasificador-programatico-documents.config';
import { conPuntoTrasCodigo } from '../../../models/clasificador-programatico.model';
import { etiquetaDe } from '../ver-clasificador/etiquetas-registro';
import {
  CAMPOS_FILTRO_MODIFICACION,
  COLUMNAS_MODIFICACION,
  FiltrosModificacion,
  GRUPOS_MODIFICACION,
  filtrarFilas,
  opcionesDeFiltro,
} from './modificacion.util';

/**
 * Panel «Seleccionar registro» de la modificación: los registros aprobados del clasificador, con casillas, buscador y
 * filtros de selección múltiple por campo. Al pulsar una fila se ve su detalle al costado. Emite `confirmed` con los
 * ids marcados.
 */
@Component({
  selector: 'siaf-seleccion-registro-panel',
  standalone: true,
  imports: [ButtonComponent, CheckboxComponent, FormTableSearchComponent, PaginationComponent, SidePanelComponent, TextFieldComponent, TooltipDirective],
  template: `
    <siaf-side-panel
      [open]="open"
      title="Seleccionar registro"
      [showFooter]="!detalle()"
      [confirmDisabled]="marcadas().length === 0"
      [showNav]="filtrosAbiertos()"
      navTitle="Filtros"
      navConfirmLabel="Aplicar"
      (navConfirmed)="aplicarFiltros()"
      (navCanceled)="filtrosAbiertos.set(false)"
      (closed)="closed.emit()"
      (confirmed)="confirmed.emit(marcadas())"
    >
      <div class="flex min-h-full">
        <div class="flex min-w-0 flex-1 flex-col gap-siaf-md" [class.pr-siaf-md]="!!detalle()">
          <siaf-form-table-search [value]="busqueda()" [showFilter]="true" [showMore]="false" [filterActive]="filtrosAbiertos()" (valueChange)="buscar($event)" (filter)="abrirFiltros()" />

          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left text-sm">
              <thead>
                <tr class="bg-[var(--sys-color-bg-surfaces-surface-high)] text-center">
                  <th rowspan="2" class="w-12 border-b border-[var(--sys-color-divider-strong)] px-siaf-sm"></th>
                  @for (grupo of grupos; track grupo.nombre) {
                    <th [attr.colspan]="grupo.columnas" class="truncate border-b border-l border-[var(--sys-color-divider-strong)] px-siaf-xs py-siaf-xs text-xs font-bold uppercase text-text" siafTooltip>{{ grupo.nombre }}</th>
                  }
                </tr>
                <tr class="bg-[var(--sys-color-bg-surfaces-surface-high)] text-left">
                  @for (col of columnas; track col.key) {
                    <th class="max-w-[96px] truncate border-b border-[var(--sys-color-divider-strong)] px-siaf-xs py-siaf-xs text-xs font-bold uppercase text-text" siafTooltip>{{ col.label }}</th>
                  }
                </tr>
              </thead>
              <tbody class="uppercase">
                @for (fila of filasPagina(); track fila['recordId']) {
                  <tr class="cursor-pointer border-b border-[var(--sys-color-divider-default)] text-[var(--sys-color-text-neutral-medium)] hover:bg-surface-muted" (click)="detalleId.set($any(fila['recordId']))">
                    <td class="px-siaf-sm py-siaf-xxs" (click)="$event.stopPropagation()">
                      @if (unica) {
                        <input class="size-4 accent-brand-primary" type="radio" name="registro-unico" [attr.aria-label]="'Seleccionar registro ' + fila['actividad']" [checked]="marcadas().includes($any(fila['recordId']))" (change)="marcadas.set([$any(fila['recordId'])])" />
                      } @else {
                        <siaf-checkbox [checked]="marcadas().includes($any(fila['recordId']))" (checkedChange)="marcar($any(fila['recordId']), $event)" />
                      }
                    </td>
                    @for (col of columnas; track col.key) {
                      <td class="whitespace-nowrap px-siaf-xs py-siaf-xxs">{{ fila[col.key] }}</td>
                    }
                  </tr>
                } @empty {
                  <tr>
                    <td [attr.colspan]="columnas.length + 1" class="px-siaf-md py-siaf-lg text-center text-text-muted">No se encontraron resultados.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <siaf-pagination
            navigation="Activate"
            position="Bottom"
            [rowPage]="true"
            [page]="pagina()"
            [pageSize]="filasPorPagina()"
            [totalItems]="filtradas().length"
            [totalPages]="totalPaginas()"
            [rowsPerPage]="filasPorPagina()"
            (previous)="pagina.set(pagina() - 1)"
            (next)="pagina.set(pagina() + 1)"
            (rowsPerPageChange)="cambiarFilasPorPagina($event)"
          />
        </div>

        @if (detalle(); as campos) {
          <aside class="flex w-[320px] shrink-0 flex-col gap-siaf-md border-l border-[var(--sys-color-divider-default)] pl-siaf-md" aria-label="Detalle del registro">
            <header class="flex items-center gap-siaf-xs">
              <siaf-button variant="text" icon="arrow_back" [iconOnly]="true" ariaLabel="Volver a la lista" (click)="detalleId.set('')" />
              <h3 class="m-0 text-sm font-bold uppercase text-text">Detalle</h3>
            </header>
            <dl class="m-0 flex flex-col gap-siaf-md">
              @for (campo of campos; track campo.etiqueta) {
                <div class="flex flex-col gap-1">
                  <dt class="text-xs text-[var(--sys-color-text-neutral-low)]">{{ campo.etiqueta }}</dt>
                  <dd class="m-0 text-sm uppercase text-text">{{ campo.valor }}</dd>
                </div>
              }
            </dl>
          </aside>
        }
      </div>

      <div sidePanelNav class="flex flex-col gap-siaf-md p-siaf-md">
        @for (campo of camposFiltro; track campo.clave) {
          <siaf-input type="select-multiple" [label]="campo.etiqueta" [options]="opciones()[campo.clave]" [value]="borrador()[campo.clave] ?? []" (valueChange)="cambiarFiltro(campo.clave, $any($event))" />
        }
      </div>
    </siaf-side-panel>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeleccionRegistroPanelComponent {
  readonly columnas = COLUMNAS_MODIFICACION;
  readonly grupos = GRUPOS_MODIFICACION;
  readonly camposFiltro = CAMPOS_FILTRO_MODIFICACION;
  private readonly filasSig = signal(VER_CLASIFICADOR_FILAS);
  readonly opciones = computed(() => opcionesDeFiltro(this.filasSig()));

  /** Los registros entre los que se elige; por defecto, todo el clasificador aprobado. */
  @Input() set filas(valor: typeof VER_CLASIFICADOR_FILAS) {
    this.filasSig.set(valor);
  }

  /** Se elige un solo registro, con radios. */
  @Input() unica = false;

  private abierto = false;

  /** Enlazar antes que `open`: los registros que ya están en la solicitud llegan marcados. */
  @Input() seleccionados: string[] = [];

  @Input() set open(valor: boolean) {
    if (valor && !this.abierto) this.reiniciar();
    this.abierto = valor;
  }
  get open(): boolean {
    return this.abierto;
  }

  @Output() closed = new EventEmitter<void>();
  @Output() confirmed = new EventEmitter<string[]>();

  readonly busqueda = signal('');
  readonly pagina = signal(1);
  readonly filasPorPagina = signal(25);
  readonly marcadas = signal<string[]>([]);
  readonly detalleId = signal('');
  readonly filtrosAbiertos = signal(false);
  readonly aplicados = signal<FiltrosModificacion>({});
  readonly borrador = signal<FiltrosModificacion>({});

  readonly filtradas = computed(() => filtrarFilas(this.filasSig(), this.busqueda(), this.aplicados()));
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtradas().length / this.filasPorPagina())));
  readonly filasPagina = computed(() => this.filtradas().slice((this.pagina() - 1) * this.filasPorPagina(), this.pagina() * this.filasPorPagina()));

  readonly detalle = computed(() => {
    const fila = this.filasSig().find((f) => f['recordId'] === this.detalleId());
    return fila ? COLUMNAS_MODIFICACION.map((c) => ({ etiqueta: c.label, valor: conPuntoTrasCodigo(etiquetaDe(fila, c.key)) })) : null;
  });

  marcar(id: string, marcada: boolean): void {
    this.marcadas.update((ids) => (marcada ? [...ids.filter((x) => x !== id), id] : ids.filter((x) => x !== id)));
  }

  buscar(texto: string): void {
    this.busqueda.set(texto);
    this.pagina.set(1);
  }

  abrirFiltros(): void {
    this.detalleId.set('');
    this.borrador.set(this.aplicados());
    this.filtrosAbiertos.set(true);
  }

  cambiarFiltro(clave: string, valores: string[]): void {
    this.borrador.update((b) => ({ ...b, [clave]: valores }));
  }

  aplicarFiltros(): void {
    this.aplicados.set(this.borrador());
    this.pagina.set(1);
    this.filtrosAbiertos.set(false);
  }

  cambiarFilasPorPagina(filas: number): void {
    this.filasPorPagina.set(filas);
    this.pagina.set(1);
  }

  private reiniciar(): void {
    this.marcadas.set([...this.seleccionados]);
    this.busqueda.set('');
    this.pagina.set(1);
    this.detalleId.set('');
    this.filtrosAbiertos.set(false);
    this.aplicados.set({});
    this.borrador.set({});
  }
}
