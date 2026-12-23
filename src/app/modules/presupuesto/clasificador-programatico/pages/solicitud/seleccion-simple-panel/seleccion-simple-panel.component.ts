import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';

import { FormTableSearchComponent } from '../../../../../../shared/components/form-table-search/form-table-search.component';
import { PaginationComponent } from '../../../../../../shared/components/pagination/pagination.component';
import { ButtonComponent } from '../../../../../../shared/ui/button/button.component';
import { SidePanelComponent } from '../../../../../../shared/ui/side-panel/side-panel.component';
import { TagComponent } from '../../../../../../shared/ui/tag/tag.component';
import { TextFieldComponent } from '../../../../../../shared/ui/text-field/text-field.component';
import { ItemEstructura } from '../../../models/clasificador-programatico.model';
import { conPuntoTrasCodigo } from '../../../models/clasificador-programatico.model';
import { TooltipDirective } from '../../../../../../shared/ui/tooltip/tooltip.directive';

/** Una columna de la tabla: la propiedad de la fila que muestra y su encabezado. */
export interface ColumnaSeleccion {
  key: string;
  label: string;
}

/**
 * Panel de selección única del «Registrar cadena» de APNOP (Figma 2579:118550, 2579:118649 y 2579:118748: «Seleccionar
 * actividad», «Seleccionar finalidad» y «Seleccionar clasificador funcional»): un `siaf-side-panel` con el buscador, una
 * tabla con un radio por fila y la paginación con «Filas por página». Lo que cambia entre los tres son el título, las
 * columnas y las filas.
 *
 * Con `filtros` el buscador muestra el ícono de filtros: abre a la derecha el panel «Filtros» con un desplegable por
 * cada columna indicada; «Aplicar» filtra la tabla y deja los valores elegidos como chips sobre ella. Sin `filtros`
 * (el clasificador funcional) el buscador va solo. Aceptar se activa con una fila elegida y emite `confirmed` con ella.
 */
@Component({
  selector: 'siaf-seleccion-simple-panel',
  standalone: true,
  imports: [ButtonComponent, FormTableSearchComponent, PaginationComponent, SidePanelComponent, TagComponent, TextFieldComponent, TooltipDirective],
  template: `
    <siaf-side-panel
      [open]="open"
      [title]="titulo"
      [confirmDisabled]="!elegidaId()"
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
      <div class="flex flex-col gap-siaf-md">
        <siaf-form-table-search
          [value]="busqueda()"
          [showFilter]="filtrosDisponibles().length > 0"
          [showMore]="false"
          [filterActive]="filtrosAbiertos()"
          (valueChange)="buscar($event)"
          (filter)="abrirFiltros()"
        />

        @if (chips().length > 0) {
          <div class="flex items-center gap-siaf-sm">
            <span class="shrink-0 text-xs font-bold uppercase tracking-wide text-text">Filtros por</span>
            <div class="flex min-w-0 flex-1 flex-wrap items-center gap-siaf-sm">
              @for (chip of chips(); track chip) {
                <siaf-tag variant="input">{{ conPunto(chip) }}</siaf-tag>
              }
            </div>
            <siaf-button variant="outline" size="sm" icon="delete" (click)="borrarFiltros()">Borrar filtros</siaf-button>
          </div>
        }

        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left text-sm">
            <thead>
              <tr class="h-10 bg-[var(--sys-color-bg-surfaces-surface-high)] text-xs font-bold uppercase text-text">
                <th class="w-12 rounded-l-siaf-sm px-siaf-sm"></th>
                @for (col of columnasSig(); track col.key; let ultima = $last) {
                  <th class="truncate px-siaf-xs py-siaf-xs" siafTooltip [class.rounded-r-siaf-sm]="ultima">{{ col.label }}</th>
                }
              </tr>
            </thead>
            <tbody class="uppercase">
              @for (fila of filasPagina(); track fila.id) {
                <tr
                  class="cursor-pointer border-b border-[var(--sys-color-divider-default)] text-[var(--sys-color-text-neutral-medium)] hover:bg-surface-muted"
                  [class.bg-[var(--sys-color-bg-states-light-selected)]]="elegidaId() === fila.id"
                  (click)="elegir(fila.id)"
                >
                  <td class="px-siaf-sm py-siaf-xxs" (click)="$event.stopPropagation()">
                    <input
                      class="size-4 accent-brand-primary"
                      type="radio"
                      name="seleccion-simple-radio"
                      aria-label="Seleccionar fila"
                      [checked]="elegidaId() === fila.id"
                      (change)="elegir(fila.id)"
                    />
                  </td>
                  @for (col of columnasSig(); track col.key) {
                    <td
                      class="px-siaf-xs py-siaf-xxs"
                      [class.whitespace-nowrap]="col.key === 'codigo'"
                      [class.w-full]="col.key === 'nombre'"
                      [class.w-1/3]="!tieneNombre() && col.key !== 'codigo'"
                      [class.max-w-0]="col.key === 'nombre' || (!tieneNombre() && col.key !== 'codigo')"
                    >
                      <span class="block truncate" [class.max-w-[240px]]="tieneNombre() && col.key !== 'nombre'" siafTooltip>{{ conPunto(fila[col.key]) }}</span>
                    </td>
                  }
                </tr>
              } @empty {
                <tr>
                  <td [attr.colspan]="columnasSig().length + 1" class="px-siaf-md py-siaf-lg text-center text-text-muted">No se encontraron resultados.</td>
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
          [totalItems]="totalFilas()"
          [totalPages]="totalPaginas()"
          [rowsPerPage]="filasPorPagina()"
          (previous)="cambiarPagina(-1)"
          (next)="cambiarPagina(1)"
          (rowsPerPageChange)="cambiarFilasPorPagina($event)"
        />
      </div>

      <div sidePanelNav class="flex flex-col gap-siaf-md p-siaf-md">
        @for (campo of filtrosDisponibles(); track campo.key) {
          <siaf-input
            type="select"
            [label]="campo.label"
            [options]="opcionesPorCampo()[campo.key]"
            [value]="borrador()[campo.key] || ''"
            (valueChange)="cambiarValor(campo.key, $any($event))"
          />
        }
      </div>
    </siaf-side-panel>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeleccionSimplePanelComponent {
  private abierto = false;
  private readonly filasSig = signal<ItemEstructura[]>([]);
  readonly columnasSig = signal<ColumnaSeleccion[]>([]);
  readonly filtrosDisponibles = signal<ColumnaSeleccion[]>([]);
  private readonly previaId = signal<string | null>(null);

  /** Título del panel, p. ej. «Seleccionar actividad». */
  @Input() titulo = '';

  @Input() set columnas(valor: ColumnaSeleccion[]) {
    this.columnasSig.set(valor);
  }

  /** Filas ofrecidas: cada una con su `id` y los textos de las columnas. */
  @Input() set filas(valor: ItemEstructura[]) {
    this.filasSig.set(valor);
  }

  /** Columnas con desplegable en el panel «Filtros»; vacío = sin ícono de filtros. */
  @Input() set filtros(valor: ColumnaSeleccion[]) {
    this.filtrosDisponibles.set(valor);
  }

  /** Fila que sale marcada al abrir (la elegida antes), si hay. */
  @Input() set seleccionadaId(valor: string | null) {
    this.previaId.set(valor);
  }

  @Input() set open(valor: boolean) {
    // Cada vez que se abre, empieza de cero: sin texto, sin filtros y en la primera página.
    if (valor && !this.abierto) this.reiniciar();
    this.abierto = valor;
  }
  get open(): boolean {
    return this.abierto;
  }

  @Output() closed = new EventEmitter<void>();
  @Output() confirmed = new EventEmitter<ItemEstructura>();

  readonly conPunto = (valor: string | undefined) => conPuntoTrasCodigo(valor ?? '');
  /** Con columna «Nombre», es la que toma el ancho libre; sin ella, las columnas se lo reparten. */
  readonly tieneNombre = computed(() => this.columnasSig().some((c) => c.key === 'nombre'));

  readonly busqueda = signal('');
  readonly pagina = signal(1);
  readonly filasPorPagina = signal(25);
  readonly elegidaId = signal<string | null>(null);

  readonly filtrosAbiertos = signal(false);
  readonly aplicados = signal<Record<string, string>>({});
  readonly borrador = signal<Record<string, string>>({});

  /** Los valores aplicados, en el orden de los desplegables, como chips sobre la tabla. */
  readonly chips = computed(() => this.filtrosDisponibles().map((c) => this.aplicados()[c.key]).filter(Boolean));

  /** Aplicar solo se activa cuando lo elegido difiere de lo ya aplicado (los desplegables vacíos no cuentan). */
  readonly borradorCambiado = computed(() => {
    const limpio = (valores: Record<string, string>) => Object.fromEntries(Object.entries(valores).filter(([, v]) => v));
    return JSON.stringify(limpio(this.borrador())) !== JSON.stringify(limpio(this.aplicados()));
  });

  /** Opciones de cada desplegable: los valores distintos de la columna, ordenados. */
  readonly opcionesPorCampo = computed<Record<string, { value: string; label: string }[]>>(() =>
    Object.fromEntries(
      this.filtrosDisponibles().map((campo) => {
        const valores = [...new Set(this.filasSig().map((f) => f[campo.key]))].sort((a, b) => a.localeCompare(b));
        return [campo.key, valores.map((v) => ({ value: v, label: conPuntoTrasCodigo(v) }))];
      }),
    ),
  );

  private readonly filtradas = computed(() => {
    const buscado = this.busqueda().trim().toLowerCase();
    const aplicados = this.aplicados();
    const claves = this.columnasSig().map((c) => c.key);
    return this.filasSig().filter(
      (fila) =>
        Object.entries(aplicados).every(([clave, valor]) => !valor || fila[clave] === valor) &&
        (!buscado || claves.some((clave) => [fila[clave], conPuntoTrasCodigo(fila[clave] ?? '')].some((v) => v?.toLowerCase().includes(buscado)))),
    );
  });
  readonly totalFilas = computed(() => this.filtradas().length);
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.totalFilas() / this.filasPorPagina())));
  readonly filasPagina = computed(() => {
    const desde = (this.pagina() - 1) * this.filasPorPagina();
    return this.filtradas().slice(desde, desde + this.filasPorPagina());
  });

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

  elegir(id: string): void {
    this.elegidaId.set(id);
  }

  abrirFiltros(): void {
    this.borrador.set({ ...this.aplicados() });
    this.filtrosAbiertos.set(true);
  }

  cerrarFiltros(): void {
    this.filtrosAbiertos.set(false);
  }

  cambiarValor(clave: string, valor: string): void {
    this.borrador.update((b) => ({ ...b, [clave]: valor }));
  }

  aplicarFiltros(): void {
    this.aplicados.set({ ...this.borrador() });
    this.pagina.set(1);
    this.filtrosAbiertos.set(false);
  }

  /** Quita todos los filtros y deja todas las filas. El buscador y la fila elegida no cambian. */
  borrarFiltros(): void {
    this.aplicados.set({});
    this.borrador.set({});
    this.pagina.set(1);
  }

  aceptar(): void {
    const fila = this.filasSig().find((f) => f.id === this.elegidaId());
    if (fila) this.confirmed.emit(fila);
  }

  private reiniciar(): void {
    this.busqueda.set('');
    this.pagina.set(1);
    this.filasPorPagina.set(25);
    this.elegidaId.set(this.previaId());
    this.filtrosAbiertos.set(false);
    this.aplicados.set({});
    this.borrador.set({});
  }
}
