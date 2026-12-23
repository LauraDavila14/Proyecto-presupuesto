import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';

import { FormTableSearchComponent } from '../../../../../../shared/components/form-table-search/form-table-search.component';
import { PaginationComponent } from '../../../../../../shared/components/pagination/pagination.component';
import { TableControlsComponent } from '../../../../../../shared/components/table-controls/table-controls.component';
import { CheckboxComponent } from '../../../../../../shared/ui/checkbox/checkbox.component';
import { IconComponent } from '../../../../../../shared/ui/icon/icon.component';
import { TextFieldComponent } from '../../../../../../shared/ui/text-field/text-field.component';
import { TooltipDirective } from '../../../../../../shared/ui/tooltip/tooltip.directive';
import { VER_CLASIFICADOR_COLUMNAS } from '../../../config/clasificador-programatico-documents.config';
import { ModificacionRegistro, RegistroClasificador } from '../../../models/clasificador-programatico.model';
import { filaDelClasificador, fueEditado, valoresOriginales } from '../modificacion/modificacion.util';

export interface CambioDeVigencia {
  id: string;
  campo: keyof ModificacionRegistro;
  valor: 'Si' | 'No';
}

const INSTITUCIONAL = [
  { key: 'codigo', label: 'Cod. clasificador' },
  { key: 'subgrupo', label: 'Subgrupo' },
  { key: 'area', label: 'Área' },
  { key: 'pliego', label: 'Entidad / Pliego' },
  { key: 'unidad', label: 'Unidad ejecutora' },
];

/** Columnas que se editan, con el campo de la modificación que guarda cada una. */
const EDITABLES: Partial<Record<string, keyof ModificacionRegistro>> = {
  vigenciaProgramacion: 'programacion',
  vigenciaGestion: 'gestion',
  vigente: 'vigente',
};

const COLUMNAS = [...INSTITUCIONAL, ...VER_CLASIFICADOR_COLUMNAS.map(({ key, label }) => ({ key, label }))];

const GRUPOS = [
  { nombre: 'Institucional', columnas: INSTITUCIONAL.length },
  ...VER_CLASIFICADOR_COLUMNAS.reduce<{ nombre: string; columnas: number }[]>((grupos, c) => {
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.nombre === c.grupo) ultimo.columnas += 1;
    else grupos.push({ nombre: c.grupo ?? '', columnas: 1 });
    return grupos;
  }, []),
];

/**
 * «Identificar más entidades» en la modificación de la DGPP: una fila por entidad, con Si / No en Programación, Gestión
 * y Estado, el ícono que marca las filas editadas, buscador, paginación y «Borrar» para las marcadas. Sin `editable` es de solo lectura.
 */
@Component({
  selector: 'siaf-entidades-modificacion',
  standalone: true,
  imports: [CheckboxComponent, FormTableSearchComponent, IconComponent, PaginationComponent, TableControlsComponent, TextFieldComponent, TooltipDirective],
  template: `
    <div class="flex flex-col gap-siaf-md">
      <siaf-form-table-search [value]="busqueda()" [showFilter]="false" [showMore]="false" (valueChange)="buscar($event)" />

      <siaf-table-controls
        [showSelection]="editable"
        [checked]="todasMarcadas()"
        [indeterminate]="marcadas().length > 0 && !todasMarcadas()"
        [selectedCount]="marcadas().length"
        [showDeleteAction]="editable"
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
              @if (editable) {
                <th rowspan="2" class="w-12 border-b border-[var(--sys-color-divider-strong)] px-siaf-sm"></th>
              }
              @for (grupo of grupos; track grupo.nombre) {
                <th [attr.colspan]="grupo.columnas" class="truncate border-b border-l border-[var(--sys-color-divider-strong)] px-siaf-xs py-siaf-xs text-xs font-bold uppercase text-text" siafTooltip>{{ grupo.nombre }}</th>
              }
            </tr>
            <tr class="bg-[var(--sys-color-bg-surfaces-surface-high)] text-left">
              @for (col of columnas; track col.key) {
                <th class="truncate border-b border-[var(--sys-color-divider-strong)] px-siaf-xs py-siaf-xs text-xs font-bold uppercase text-text" siafTooltip>{{ col.label }}</th>
              }
            </tr>
          </thead>
          <tbody class="uppercase">
            @for (fila of filasPagina(); track fila.id) {
              <tr class="h-10 cursor-pointer border-b border-[var(--sys-color-divider-default)] text-[var(--sys-color-text-neutral-medium)] hover:bg-surface-muted" (click)="opened.emit(fila.id)">
                @if (editable) {
                  <td class="whitespace-nowrap px-siaf-sm py-siaf-xxs" (click)="$event.stopPropagation()">
                    <div class="flex items-center gap-siaf-sm">
                      <siaf-checkbox [checked]="marcadas().includes(fila.id)" (checkedChange)="marcar(fila.id, $event)" />
                      <siaf-icon [name]="fila.editado ? 'edit_note' : 'notes'" [size]="24" role="img" [attr.aria-label]="fila.editado ? 'Registro editado' : 'Sin cambios'" />
                    </div>
                  </td>
                }
                @for (col of columnas; track col.key) {
                  @if (editable && campoDe(col.key); as campo) {
                    <td class="px-siaf-xs py-siaf-xs normal-case" (click)="$event.stopPropagation()">
                      <div class="w-[88px]">
                        <siaf-input type="select" label="Estado" [autoSuccess]="false" [options]="opcionesSiNo" [value]="fila.valores[col.key]" (valueChange)="cambiar.emit({ id: fila.id, campo: campo, valor: $any($event) })" />
                      </div>
                    </td>
                  } @else {
                    <td class="whitespace-nowrap px-siaf-xs py-siaf-xs"><span class="block max-w-[260px] truncate" siafTooltip>{{ fila.valores[col.key] }}</span></td>
                  }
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
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntidadesModificacionComponent {
  readonly columnas = COLUMNAS;
  readonly grupos = GRUPOS;
  readonly opcionesSiNo = [
    { value: 'Si', label: 'Si' },
    { value: 'No', label: 'No' },
  ];

  private readonly registrosSig = signal<RegistroClasificador[]>([]);

  /** Un registro de modificación por entidad adicional. */
  @Input() set registros(valor: RegistroClasificador[]) {
    this.registrosSig.set(valor);
    this.marcadas.update((ids) => ids.filter((id) => valor.some((r) => r.id === id)));
    this.pagina.update((p) => Math.min(p, this.totalPaginas()));
  }

  @Input() editable = true;

  @Output() cambiar = new EventEmitter<CambioDeVigencia>();
  @Output() borrar = new EventEmitter<string[]>();
  /** Clic en una fila, para ver su detalle. */
  @Output() opened = new EventEmitter<string>();

  readonly busqueda = signal('');
  readonly pagina = signal(1);
  readonly filasPorPagina = signal(10);
  readonly marcadas = signal<string[]>([]);

  private readonly filas = computed(() =>
    this.registrosSig().map((r) => {
      const fila = filaDelClasificador(r.id);
      const entidad = r.entidad;
      const cambios = r.modificacion ?? valoresOriginales(r.id);
      const valores: Record<string, string> = {
        ...Object.fromEntries(VER_CLASIFICADOR_COLUMNAS.map((c) => [c.key, String(fila?.[c.key] ?? '-')])),
        codigo: entidad?.codigo ?? '-',
        subgrupo: entidad?.subgrupo ?? '-',
        area: entidad?.area ?? '-',
        pliego: entidad?.pliego ?? '-',
        unidad: entidad?.unidad ?? '-',
        fechaHasta: '-',
        vigenciaProgramacion: cambios.programacion,
        vigenciaGestion: cambios.gestion,
        vigente: cambios.vigente,
      };
      return { id: r.id, valores, editado: fueEditado(r) };
    }),
  );
  readonly filtradas = computed(() => {
    const buscado = this.busqueda().trim().toLowerCase();
    return buscado ? this.filas().filter((f) => Object.values(f.valores).some((v) => v.toLowerCase().includes(buscado))) : this.filas();
  });
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtradas().length / this.filasPorPagina())));
  readonly filasPagina = computed(() => {
    const desde = (this.pagina() - 1) * this.filasPorPagina();
    return this.filtradas().slice(desde, desde + this.filasPorPagina());
  });
  readonly todasMarcadas = computed(() => this.filasPagina().length > 0 && this.filasPagina().every((f) => this.marcadas().includes(f.id)));

  campoDe(clave: string): keyof ModificacionRegistro | undefined {
    return EDITABLES[clave];
  }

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
