import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';

import { FormTableSearchComponent } from '../../../../../../shared/components/form-table-search/form-table-search.component';
import { PaginationComponent } from '../../../../../../shared/components/pagination/pagination.component';
import { ButtonComponent } from '../../../../../../shared/ui/button/button.component';
import { CheckboxComponent } from '../../../../../../shared/ui/checkbox/checkbox.component';
import { SidePanelComponent } from '../../../../../../shared/ui/side-panel/side-panel.component';
import { TagComponent } from '../../../../../../shared/ui/tag/tag.component';
import { TextFieldComponent } from '../../../../../../shared/ui/text-field/text-field.component';
import { TooltipDirective } from '../../../../../../shared/ui/tooltip/tooltip.directive';
import { ENTIDADES_CLASIFICADAS, EntidadClasificada } from '../../../models/entidades.mock';

type ClaveFiltro = 'subgrupo' | 'area' | 'pliego' | 'unidad';
type Filtros = Partial<Record<ClaveFiltro, string[]>>;

const COLUMNAS: { clave: keyof EntidadClasificada; etiqueta: string }[] = [
  { clave: 'codigo', etiqueta: 'Cod. clasificador' },
  { clave: 'clasificador', etiqueta: 'Clasificador' },
  { clave: 'subgrupo', etiqueta: 'Subgrupo' },
  { clave: 'area', etiqueta: 'Área' },
  { clave: 'pliego', etiqueta: 'Entidad / Pliego' },
  { clave: 'unidad', etiqueta: 'Unidad ejecutora' },
];

const CAMPOS_FILTRO: { clave: ClaveFiltro; etiqueta: string }[] = [
  { clave: 'subgrupo', etiqueta: 'Subgrupo' },
  { clave: 'area', etiqueta: 'Área' },
  { clave: 'pliego', etiqueta: 'Entidad / Pliego' },
  { clave: 'unidad', etiqueta: 'Unidad ejecutora' },
];

/**
 * Panel «Seleccionar entidad» del registro de clasificador de la DGPP: un `siaf-side-panel` con buscador, tabla del
 * clasificador institucional y paginación. Se elige una entidad (o varias con `multiple`); al pulsar una fila se abre a la derecha su
 * detalle. El ícono de filtros abre el panel «Filtros» y lo aplicado se ve sobre la tabla, junto al filtro fijo
 * «Clasificador institucional». Emite `confirmed` con las entidades elegidas.
 */
@Component({
  selector: 'siaf-entidad-search-panel',
  standalone: true,
  imports: [TooltipDirective, ButtonComponent, CheckboxComponent, FormTableSearchComponent, PaginationComponent, SidePanelComponent, TagComponent, TextFieldComponent],
  template: `
    <siaf-side-panel
      [open]="open"
      title="Seleccionar entidad"
      [showFooter]="!detalle()"
      [confirmDisabled]="elegidas().length === 0"
      [showNav]="filtrosAbiertos()"
      navTitle="Filtros"
      navConfirmLabel="Aplicar"
      [navConfirmDisabled]="!borradorCambiado()"
      (navConfirmed)="aplicarFiltros()"
      (navCanceled)="cerrarFiltros()"
      (closed)="closed.emit()"
      (canceled)="closed.emit()"
      (confirmed)="aceptar()"
    >
      <div class="flex min-h-full">
        <div class="flex min-w-0 flex-1 flex-col gap-siaf-md" [class.pr-siaf-md]="!!detalle()">
          <siaf-form-table-search [value]="busqueda()" [showFilter]="true" [showMore]="false" [filterActive]="filtrosAbiertos()" (valueChange)="buscar($event)" (filter)="abrirFiltros()" />

          @if (chips().length > 0) {
            <div class="flex items-center gap-siaf-sm">
              <span class="shrink-0 text-xs font-bold uppercase tracking-wide text-text">Filtros por</span>
              <div class="flex min-w-0 flex-1 flex-wrap items-center gap-siaf-sm">
                <siaf-tag variant="input">Clasificador institucional</siaf-tag>
                @for (chip of chips(); track chip.clave + chip.valor) {
                  <siaf-tag variant="input" [removable]="true" [removeLabel]="'Quitar filtro ' + chip.valor" (removed)="quitarFiltro(chip.clave, chip.valor)">{{ chip.valor }}</siaf-tag>
                }
              </div>
              <siaf-button variant="outline" size="sm" icon="delete" (click)="borrarFiltros()">Borrar filtros</siaf-button>
            </div>
          }

          <div class="overflow-x-auto">
            <table class="w-full min-w-[900px] border-collapse text-left text-sm">
              <thead>
                <tr class="h-10 bg-[var(--sys-color-bg-surfaces-surface-high)] text-xs font-bold uppercase text-text">
                  <th class="w-12 px-siaf-sm"></th>
                  @for (col of columnas; track col.clave) {
                    <th class="truncate px-siaf-xs py-siaf-xs" siafTooltip>{{ col.etiqueta }}</th>
                  }
                </tr>
              </thead>
              <tbody class="uppercase">
                @for (fila of filasPagina(); track fila.id) {
                  <tr
                    class="cursor-pointer border-b border-[var(--sys-color-divider-default)] text-[var(--sys-color-text-neutral-medium)] hover:bg-surface-muted"
                    [class.bg-[var(--sys-color-bg-states-light-selected)]]="elegidas().includes(fila.id) || detalleId() === fila.id"
                    (click)="abrirDetalle(fila.id)"
                  >
                    <td class="px-siaf-sm py-siaf-xxs" (click)="$event.stopPropagation()">
                      @if (multiple) {
                        <siaf-checkbox [checked]="elegidas().includes(fila.id)" (checkedChange)="marcar(fila.id, $event)" />
                      } @else {
                        <input
                          class="size-4 accent-brand-primary"
                          type="radio"
                          name="entidad-radio"
                          [attr.aria-label]="'Seleccionar ' + fila.unidad"
                          [checked]="elegidas().includes(fila.id)"
                          (change)="elegidas.set([fila.id])"
                        />
                      }
                    </td>
                    @for (col of columnas; track col.clave) {
                      <td class="px-siaf-xs py-siaf-xs" [class.whitespace-nowrap]="col.clave === 'codigo'"><span class="block max-w-[320px] truncate" siafTooltip>{{ fila[col.clave] }}</span></td>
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
            (previous)="cambiarPagina(-1)"
            (next)="cambiarPagina(1)"
            (rowsPerPageChange)="cambiarFilasPorPagina($event)"
          />
        </div>

        @if (detalle(); as entidad) {
          <aside class="flex w-[320px] shrink-0 flex-col gap-siaf-md border-l border-[var(--sys-color-divider-default)] pl-siaf-md" aria-label="Detalle de la entidad">
            <header class="flex items-center gap-siaf-xs">
              <siaf-button variant="text" icon="arrow_back" [iconOnly]="true" ariaLabel="Volver a la lista" (click)="detalleId.set(null)" />
              <h3 class="m-0 text-sm font-bold uppercase text-text">Detalle</h3>
            </header>
            <dl class="m-0 flex flex-col gap-siaf-md">
              @for (col of columnas; track col.clave) {
                <div class="flex flex-col gap-1">
                  <dt class="text-xs text-[var(--sys-color-text-neutral-low)]">{{ col.etiqueta }}</dt>
                  <dd class="m-0 text-sm uppercase text-text">{{ entidad[col.clave] }}</dd>
                </div>
              }
            </dl>
          </aside>
        }
      </div>

      <div sidePanelNav class="flex flex-col gap-siaf-md p-siaf-md">
        @for (campo of camposFiltro; track campo.clave) {
          <siaf-input
            type="select-multiple"
            [label]="campo.etiqueta"
            [options]="opciones[campo.clave]"
            [value]="borrador()[campo.clave] ?? []"
            (valueChange)="cambiarValor(campo.clave, $any($event))"
          />
        }
      </div>
    </siaf-side-panel>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntidadSearchPanelComponent {
  private abierto = false;

  @Input() set open(valor: boolean) {
    // Cada vez que se abre, empieza de cero.
    if (valor && !this.abierto) this.reiniciar();
    this.abierto = valor;
  }
  get open(): boolean {
    return this.abierto;
  }

  /** Se pueden marcar varias entidades («Identificar más entidades»). */
  @Input() multiple = false;

  private readonly excluidasSig = signal<string[]>([]);
  /** Ids de entidades que no se ofrecen. */
  @Input() set excluidas(ids: string[]) {
    this.excluidasSig.set(ids);
  }

  @Output() closed = new EventEmitter<void>();
  @Output() confirmed = new EventEmitter<EntidadClasificada[]>();

  readonly columnas = COLUMNAS;
  readonly camposFiltro = CAMPOS_FILTRO;
  readonly opciones = Object.fromEntries(
    CAMPOS_FILTRO.map(({ clave }) => [
      clave,
      [...new Set(ENTIDADES_CLASIFICADAS.map((e) => e[clave]))].sort((a, b) => a.localeCompare(b)).map((v) => ({ value: v, label: v })),
    ]),
  ) as Record<ClaveFiltro, { value: string; label: string }[]>;

  readonly busqueda = signal('');
  readonly pagina = signal(1);
  readonly filasPorPagina = signal(25);
  readonly elegidas = signal<string[]>([]);
  readonly detalleId = signal<string | null>(null);
  readonly filtrosAbiertos = signal(false);
  /** Lo aplicado a la tabla y el borrador que se edita en «Filtros» hasta pulsar Aplicar. */
  readonly aplicados = signal<Filtros>({});
  readonly borrador = signal<Filtros>({});

  readonly chips = computed(() => CAMPOS_FILTRO.flatMap(({ clave }) => (this.aplicados()[clave] ?? []).map((valor) => ({ clave, valor }))));
  readonly borradorCambiado = computed(() => {
    const limpio = (f: Filtros) => JSON.stringify(CAMPOS_FILTRO.map(({ clave }) => f[clave] ?? []));
    return limpio(this.borrador()) !== limpio(this.aplicados());
  });

  readonly filtradas = computed(() => {
    const filtros = this.aplicados();
    const buscado = this.busqueda().trim().toLowerCase();
    return ENTIDADES_CLASIFICADAS.filter(
      (e) =>
        !this.excluidasSig().includes(e.id) &&
        CAMPOS_FILTRO.every(({ clave }) => !filtros[clave]?.length || filtros[clave]!.includes(e[clave])) &&
        (!buscado || COLUMNAS.some(({ clave }) => e[clave].toLowerCase().includes(buscado))),
    );
  });
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtradas().length / this.filasPorPagina())));
  readonly filasPagina = computed(() => {
    const desde = (this.pagina() - 1) * this.filasPorPagina();
    return this.filtradas().slice(desde, desde + this.filasPorPagina());
  });
  readonly detalle = computed(() => ENTIDADES_CLASIFICADAS.find((e) => e.id === this.detalleId()) ?? null);

  marcar(id: string, marcada: boolean): void {
    this.elegidas.update((actuales) => (marcada ? [...actuales.filter((m) => m !== id), id] : actuales.filter((m) => m !== id)));
  }

  buscar(texto: string): void {
    this.busqueda.set(texto);
    this.pagina.set(1);
  }

  cambiarPagina(delta: number): void {
    this.pagina.update((p) => Math.min(this.totalPaginas(), Math.max(1, p + delta)));
  }

  cambiarFilasPorPagina(filas: number): void {
    this.filasPorPagina.set(filas);
    this.pagina.set(1);
  }

  /** El detalle y los filtros comparten el lado derecho. */
  abrirDetalle(id: string): void {
    this.filtrosAbiertos.set(false);
    this.detalleId.set(id);
  }

  abrirFiltros(): void {
    this.detalleId.set(null);
    this.borrador.set(this.aplicados());
    this.filtrosAbiertos.set(true);
  }

  cerrarFiltros(): void {
    this.filtrosAbiertos.set(false);
  }

  cambiarValor(clave: ClaveFiltro, valores: string[]): void {
    this.borrador.update((actual) => ({ ...actual, [clave]: valores }));
  }

  aplicarFiltros(): void {
    this.aplicados.set(this.borrador());
    this.filtrosAbiertos.set(false);
    this.pagina.set(1);
  }

  quitarFiltro(clave: ClaveFiltro, valor: string): void {
    this.aplicados.update((actual) => ({ ...actual, [clave]: (actual[clave] ?? []).filter((v) => v !== valor) }));
    this.borrador.set(this.aplicados());
    this.pagina.set(1);
  }

  borrarFiltros(): void {
    this.aplicados.set({});
    this.borrador.set({});
    this.pagina.set(1);
  }

  aceptar(): void {
    const elegidas = ENTIDADES_CLASIFICADAS.filter((e) => this.elegidas().includes(e.id));
    if (elegidas.length > 0) this.confirmed.emit(elegidas);
  }

  private reiniciar(): void {
    this.busqueda.set('');
    this.pagina.set(1);
    this.elegidas.set([]);
    this.detalleId.set(null);
    this.filtrosAbiertos.set(false);
    this.aplicados.set({});
    this.borrador.set({});
  }
}
