import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';

import { FormTableSearchComponent } from '../../../../../../shared/components/form-table-search/form-table-search.component';
import { PaginationComponent } from '../../../../../../shared/components/pagination/pagination.component';
import { TableControlsComponent } from '../../../../../../shared/components/table-controls/table-controls.component';
import type { DocumentsRecordsRow } from '../../../../../../shared/types/documents-records.types';
import { ButtonComponent } from '../../../../../../shared/ui/button/button.component';
import { CheckboxComponent } from '../../../../../../shared/ui/checkbox/checkbox.component';
import { IconComponent } from '../../../../../../shared/ui/icon/icon.component';
import { SideNavComponent } from '../../../../../../shared/ui/side-nav/side-nav.component';
import { TextFieldComponent } from '../../../../../../shared/ui/text-field/text-field.component';
import { TooltipDirective } from '../../../../../../shared/ui/tooltip/tooltip.directive';
import { ModificacionRegistro, RegistroClasificador } from '../../../models/clasificador-programatico.model';
import {
  CAMPOS_FILTRO_MODIFICACION,
  COLUMNAS_MODIFICACION,
  FiltrosModificacion,
  GRUPOS_MODIFICACION,
  SIN_CAMBIOS,
  filaDelClasificador,
  filtrarFilas,
  fueEditado,
  opcionesDeFiltro,
  registroAModificar,
} from './modificacion.util';
import { SeleccionRegistroPanelComponent } from './seleccion-registro-panel.component';

/** Columnas que se editan en la grilla, con el campo de la modificación que guarda cada una. */
const EDITABLES: Partial<Record<string, keyof ModificacionRegistro>> = {
  vigenciaProgramacion: 'programacion',
  vigenciaGestion: 'gestion',
  vigente: 'vigente',
};

/**
 * Sección «Modificación del clasificador» de la solicitud: elige registros aprobados en el panel «Seleccionar
 * registro» y deja cambiar Si / No en Programación, Gestión y Estado de vigencia. El ícono junto a la casilla marca los
 * registros que cambiaron.
 */
@Component({
  selector: 'siaf-modificacion-clasificador',
  standalone: true,
  imports: [
    ButtonComponent,
    CheckboxComponent,
    FormTableSearchComponent,
    IconComponent,
    PaginationComponent,
    SeleccionRegistroPanelComponent,
    SideNavComponent,
    TableControlsComponent,
    TextFieldComponent,
    TooltipDirective,
  ],
  template: `
    <section class="rounded-siaf-md bg-surface p-siaf-lg">
      <header class="flex items-center justify-between gap-siaf-md">
        <h2 class="m-0 text-sm font-bold uppercase leading-normal text-text">Modificación del clasificador</h2>
        @if (editable()) {
          <siaf-button variant="filled" icon="search" [iconOnly]="true" ariaLabel="Seleccionar registro" (click)="panelAbierto.set(true)" />
        }
      </header>

      @if (filas().length === 0) {
        <div class="mt-siaf-md flex min-h-[49px] items-center rounded-siaf-md bg-[var(--sys-color-bg-surfaces-surface-low)] px-siaf-md py-siaf-sm">
          <p class="m-0 text-sm text-[var(--sys-color-text-neutral-medium)]">No se ha seleccionado ningún tipo. Haga clic en el botón para realizar una selección.</p>
        </div>
      } @else {
        <div class="mt-siaf-md flex flex-col gap-siaf-md">
          <siaf-form-table-search [value]="busqueda()" [showFilter]="true" [showMore]="false" [filterActive]="filtrosAbiertos()" (valueChange)="buscar($event)" (filter)="abrirFiltros()" />

          <siaf-table-controls
            [checked]="todasMarcadas()"
            [indeterminate]="marcadas().length > 0 && !todasMarcadas()"
            [selectedCount]="marcadas().length"
            [showSelection]="editable()"
            [showDeleteAction]="editable()"
            deleteLabel="Borrar"
            [page]="pagina()"
            [pageSize]="filasPorPagina()"
            [totalItems]="filtradas().length"
            [totalPages]="totalPaginas()"
            (selectionChange)="marcarTodas($event)"
            (delete)="borrarMarcadas()"
            (previous)="pagina.set(pagina() - 1)"
            (next)="pagina.set(pagina() + 1)"
          />

          <div class="min-h-[220px] overflow-x-auto">
            <table class="w-full border-collapse text-left text-sm">
              <thead>
                <tr class="bg-[var(--sys-color-bg-surfaces-surface-high)] text-center">
                  @if (editable()) {
                    <th rowspan="2" class="border-b border-[var(--sys-color-divider-strong)] px-siaf-sm"></th>
                  }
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
                @for (item of filasPagina(); track item.registro.id) {
                  <tr class="h-10 cursor-pointer border-b border-[var(--sys-color-divider-default)] text-[var(--sys-color-text-neutral-medium)] hover:bg-surface-muted" (click)="opened.emit(item.registro.id)">
                    @if (editable()) {
                      <td class="whitespace-nowrap px-siaf-sm py-siaf-xxs" (click)="$event.stopPropagation()">
                        <div class="flex items-center gap-siaf-sm">
                          <siaf-checkbox [checked]="marcadas().includes(item.registro.id)" (checkedChange)="marcar(item.registro.id, $event)" />
                          <siaf-icon [name]="item.editado ? 'edit_note' : 'notes'" [size]="24" role="img" [attr.aria-label]="item.editado ? 'Registro editado' : 'Sin cambios'" />
                        </div>
                      </td>
                    }
                    @for (col of columnas; track col.key) {
                      @if (editable() && campoDe(col.key); as campo) {
                        <td class="px-siaf-xs py-siaf-xs normal-case" (click)="$event.stopPropagation()">
                          <div class="w-[88px]">
                            <siaf-input type="select" label="Estado" [autoSuccess]="false" [options]="opcionesSiNo" [value]="valorDe(item.registro, campo)" (valueChange)="cambiar(item.registro.id, campo, $any($event))" />
                          </div>
                        </td>
                      } @else {
                        <td class="whitespace-nowrap px-siaf-xs py-siaf-xxs">{{ campoDe(col.key) ? valorDe(item.registro, campoDe(col.key)!) : item.fila[col.key] }}</td>
                      }
                    }
                  </tr>
                } @empty {
                  <tr>
                    <td [attr.colspan]="columnas.length + (editable() ? 1 : 0)" class="px-siaf-md py-siaf-lg text-center text-text-muted">No se encontraron resultados.</td>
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
      }
    </section>

    <siaf-seleccion-registro-panel [seleccionados]="ids()" [open]="panelAbierto()" (closed)="panelAbierto.set(false)" (confirmed)="seleccionar($event)" />

    <siaf-side-nav [open]="filtrosAbiertos()" title="Filtros" confirmLabel="Aplicar" (confirmed)="aplicarFiltros()" (canceled)="filtrosAbiertos.set(false)" (closed)="filtrosAbiertos.set(false)">
      @if (filtrosAbiertos()) {
        <div class="flex flex-col gap-siaf-md">
          @for (campo of camposFiltro; track campo.clave) {
            <siaf-input type="select-multiple" [label]="campo.etiqueta" [options]="opciones()[campo.clave]" [value]="borrador()[campo.clave] ?? []" (valueChange)="cambiarFiltro(campo.clave, $any($event))" />
          }
        </div>
      }
    </siaf-side-nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModificacionClasificadorComponent {
  readonly columnas = COLUMNAS_MODIFICACION;
  readonly grupos = GRUPOS_MODIFICACION;
  readonly camposFiltro = CAMPOS_FILTRO_MODIFICACION;
  readonly opcionesSiNo = [
    { value: 'Si', label: 'Si' },
    { value: 'No', label: 'No' },
  ];

  private readonly registrosSig = signal<RegistroClasificador[]>([]);
  private readonly editableSig = signal(true);

  @Input() set registros(valor: RegistroClasificador[]) {
    this.registrosSig.set(valor);
  }
  /** Sin edición (solicitud grabada): sin buscar registros, casillas, ícono de edición ni desplegables. */
  @Input() set permiteEditar(valor: boolean) {
    this.editableSig.set(valor);
  }
  readonly editable = this.editableSig.asReadonly();

  @Output() registrosChange = new EventEmitter<RegistroClasificador[]>();
  /** Se cambió el valor de un registro. */
  @Output() modified = new EventEmitter<void>();
  /** Clic en una fila, para ver su detalle. */
  @Output() opened = new EventEmitter<string>();

  readonly panelAbierto = signal(false);
  readonly busqueda = signal('');
  readonly pagina = signal(1);
  readonly filasPorPagina = signal(25);
  readonly marcadas = signal<string[]>([]);
  readonly filtrosAbiertos = signal(false);
  readonly aplicados = signal<FiltrosModificacion>({});
  readonly borrador = signal<FiltrosModificacion>({});

  readonly ids = computed(() => this.registrosSig().map((r) => r.id));
  readonly filas = computed(() =>
    this.registrosSig().flatMap((registro) => {
      const fila = filaDelClasificador(registro.id);
      return fila ? [{ registro, fila, editado: fueEditado(registro) }] : [];
    }),
  );
  private readonly filasDelClasificador = computed<DocumentsRecordsRow[]>(() => this.filas().map((f) => f.fila));
  readonly opciones = computed(() => opcionesDeFiltro(this.filasDelClasificador()));
  readonly filtradas = computed(() => {
    const visibles = new Set(filtrarFilas(this.filasDelClasificador(), this.busqueda(), this.aplicados()));
    return this.filas().filter((f) => visibles.has(f.fila));
  });
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtradas().length / this.filasPorPagina())));
  readonly filasPagina = computed(() => this.filtradas().slice((this.pagina() - 1) * this.filasPorPagina(), this.pagina() * this.filasPorPagina()));
  readonly todasMarcadas = computed(() => this.filasPagina().length > 0 && this.filasPagina().every((f) => this.marcadas().includes(f.registro.id)));

  campoDe(clave: string): keyof ModificacionRegistro | undefined {
    return EDITABLES[clave];
  }

  valorDe(registro: RegistroClasificador, campo: keyof ModificacionRegistro): string {
    return (registro.modificacion ?? SIN_CAMBIOS)[campo];
  }

  /** Acepta la selección del panel sin perder los cambios de los registros que ya estaban. */
  seleccionar(ids: string[]): void {
    this.panelAbierto.set(false);
    const actuales = this.registrosSig();
    this.emitir(ids.map((id) => actuales.find((r) => r.id === id) ?? registroAModificar(id)));
  }

  cambiar(id: string, campo: keyof ModificacionRegistro, valor: 'Si' | 'No'): void {
    const registro = this.registrosSig().find((r) => r.id === id);
    if (!registro || this.valorDe(registro, campo) === valor) return;
    this.emitir(this.registrosSig().map((r) => (r.id === id ? { ...r, modificacion: { ...(r.modificacion ?? SIN_CAMBIOS), [campo]: valor } } : r)));
    this.modified.emit();
  }

  marcar(id: string, marcada: boolean): void {
    this.marcadas.update((ids) => (marcada ? [...ids.filter((x) => x !== id), id] : ids.filter((x) => x !== id)));
  }

  marcarTodas(marcar: boolean): void {
    this.marcadas.set(marcar ? this.filasPagina().map((f) => f.registro.id) : []);
  }

  borrarMarcadas(): void {
    this.emitir(this.registrosSig().filter((r) => !this.marcadas().includes(r.id)));
    this.marcadas.set([]);
    this.pagina.set(1);
  }

  buscar(texto: string): void {
    this.busqueda.set(texto);
    this.pagina.set(1);
  }

  abrirFiltros(): void {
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

  private emitir(registros: RegistroClasificador[]): void {
    this.registrosSig.set(registros);
    this.registrosChange.emit(registros);
  }
}
