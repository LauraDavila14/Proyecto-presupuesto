import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';

import { FormTableSearchComponent } from '../../../../../../shared/components/form-table-search/form-table-search.component';
import { PaginationComponent } from '../../../../../../shared/components/pagination/pagination.component';
import { TableControlsComponent } from '../../../../../../shared/components/table-controls/table-controls.component';
import { CheckboxComponent } from '../../../../../../shared/ui/checkbox/checkbox.component';
import { TooltipDirective } from '../../../../../../shared/ui/tooltip/tooltip.directive';
import { CadenaProgramatica, codigoNombre } from '../../../models/cadenas-programaticas.mock';
import type { EntidadClasificada } from '../../../models/entidades.mock';

const TH = 'truncate border-b border-[var(--sys-color-divider-strong)] px-siaf-xs py-siaf-xs text-xs font-bold uppercase text-text';

/**
 * «Identificar más entidades» (DGPP): las entidades a las que se asigna la misma cadena programática, con buscador,
 * casillas, paginación y «Borrar» para las marcadas. Emite `borrar` con los ids marcados.
 */
@Component({
  selector: 'siaf-entidades-elegidas',
  standalone: true,
  imports: [CheckboxComponent, FormTableSearchComponent, PaginationComponent, TableControlsComponent, TooltipDirective],
  template: `
    <div class="flex flex-col gap-siaf-md">
      <siaf-form-table-search [value]="busqueda()" [showFilter]="true" [showMore]="false" (valueChange)="buscar($event)" />

      <siaf-table-controls
        [showSelection]="marcadas().length > 0"
        [checked]="todasMarcadas()"
        [indeterminate]="marcadas().length > 0 && !todasMarcadas()"
        [selectedCount]="marcadas().length"
        [showDeleteAction]="true"
        deleteLabel="Borrar"
        [page]="pagina()"
        [pageSize]="filasPorPagina()"
        [totalItems]="filtradas().length"
        [totalPages]="totalPaginas()"
        (selectionChange)="marcarPagina($event)"
        (delete)="borrarMarcadas()"
        (previous)="cambiarPagina(-1)"
        (next)="cambiarPagina(1)"
      />

      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="bg-[var(--sys-color-bg-surfaces-surface-high)] text-center">
              <th rowspan="2" class="w-12 border-b border-[var(--sys-color-divider-strong)] px-siaf-sm"></th>
              <th colspan="5" class="truncate border-b border-[var(--sys-color-divider-strong)] px-siaf-xs py-siaf-xs text-xs font-bold uppercase text-text" siafTooltip>Institucional</th>
              <th colspan="3" class="truncate border-b border-[var(--sys-color-divider-strong)] px-siaf-xs py-siaf-xs text-xs font-bold uppercase text-text border-l" siafTooltip>Estructura programática</th>
              <th colspan="3" class="truncate border-b border-[var(--sys-color-divider-strong)] px-siaf-xs py-siaf-xs text-xs font-bold uppercase text-text border-l" siafTooltip>Clasificador funcional</th>
            </tr>
            <tr class="bg-[var(--sys-color-bg-surfaces-surface-high)] text-left">
              @for (columna of columnas; track columna) {
                <th class="truncate border-b border-[var(--sys-color-divider-strong)] px-siaf-xs py-siaf-xs text-xs font-bold uppercase text-text" siafTooltip>{{ columna }}</th>
              }
            </tr>
          </thead>
          <tbody class="uppercase">
            @for (fila of filasPagina(); track fila.id) {
              <tr class="border-b border-[var(--sys-color-divider-default)] text-[var(--sys-color-text-neutral-medium)]" [class.bg-[var(--sys-color-bg-states-light-selected)]]="marcadas().includes(fila.id)">
                <td class="px-siaf-sm py-siaf-xxs">
                  <siaf-checkbox [checked]="marcadas().includes(fila.id)" (checkedChange)="marcar(fila.id, $event)" />
                </td>
                @for (valor of fila.valores; track $index) {
                  <td class="whitespace-nowrap px-siaf-xs py-siaf-xs"><span class="block max-w-[260px] truncate" siafTooltip>{{ valor }}</span></td>
                }
              </tr>
            } @empty {
              <tr>
                <td colspan="12" class="px-siaf-md py-siaf-lg text-center text-text-muted">No se encontraron resultados.</td>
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
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntidadesElegidasComponent {
  private readonly entidadesSig = signal<EntidadClasificada[]>([]);
  private readonly cadenaSig = signal<CadenaProgramatica | null>(null);

  @Input() set entidades(valor: EntidadClasificada[]) {
    this.entidadesSig.set(valor);
    this.marcadas.update((ids) => ids.filter((id) => valor.some((e) => e.id === id)));
    this.pagina.update((p) => Math.min(p, this.totalPaginas()));
  }

  /** La cadena que se asigna a todas. */
  @Input() set cadena(valor: CadenaProgramatica) {
    this.cadenaSig.set(valor);
  }

  @Output() borrar = new EventEmitter<string[]>();

  readonly columnas = ['Cod. clasificador', 'Subgrupo', 'Área', 'Entidad / Pliego', 'Unidad ejecutora', 'Cat. pres.', 'Tipo Act / AI / Obr', 'Act / AI / Obr', 'Func', 'Div_F', 'Grp_F'];
  readonly busqueda = signal('');
  readonly pagina = signal(1);
  readonly filasPorPagina = signal(10);
  readonly marcadas = signal<string[]>([]);

  private readonly filas = computed(() => {
    const cadena = this.cadenaSig();
    return this.entidadesSig().map((e) => ({
      id: e.id,
      valores: [
        e.codigo,
        e.subgrupo,
        e.area,
        e.pliego,
        e.unidad,
        ...(cadena ? [cadena.categoria, cadena.tipo === 'inversion' ? 'ACCIÓN INVERSIÓN' : 'ACTIVIDAD', codigoNombre(cadena.actividad).split(' ')[0], cadena.funcion.codigo, cadena.division.codigo, cadena.grupo.codigo] : []),
      ],
    }));
  });
  readonly filtradas = computed(() => {
    const buscado = this.busqueda().trim().toLowerCase();
    return buscado ? this.filas().filter((f) => f.valores.some((v) => v.toLowerCase().includes(buscado))) : this.filas();
  });
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtradas().length / this.filasPorPagina())));
  readonly filasPagina = computed(() => {
    const desde = (this.pagina() - 1) * this.filasPorPagina();
    return this.filtradas().slice(desde, desde + this.filasPorPagina());
  });
  readonly todasMarcadas = computed(() => this.filasPagina().length > 0 && this.filasPagina().every((f) => this.marcadas().includes(f.id)));

  marcar(id: string, marcada: boolean): void {
    this.marcadas.update((actuales) => (marcada ? [...actuales.filter((m) => m !== id), id] : actuales.filter((m) => m !== id)));
  }

  marcarPagina(marcar: boolean): void {
    for (const fila of this.filasPagina()) this.marcar(fila.id, marcar);
  }

  borrarMarcadas(): void {
    const ids = this.marcadas();
    this.marcadas.set([]);
    this.borrar.emit(ids);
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
}
