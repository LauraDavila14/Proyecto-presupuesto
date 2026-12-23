import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';

import type { ParametroAplicado } from '../../../../../shared/components/parametros-aplicados/parametros-aplicados.component';
import { ButtonComponent } from '../../../../../shared/ui/button/button.component';
import { CheckboxComponent } from '../../../../../shared/ui/checkbox/checkbox.component';
import { CollapsibleCardComponent } from '../../../../../shared/ui/collapsible-card/collapsible-card.component';
import { IconComponent } from '../../../../../shared/ui/icon/icon.component';
import { ModalComponent } from '../../../../../shared/ui/modal/modal.component';
import { SideNavComponent } from '../../../../../shared/ui/side-nav/side-nav.component';
import { TextFieldComponent } from '../../../../../shared/ui/text-field/text-field.component';
import type { FavoritoConsulta } from '../../utils/favoritos-consulta.util';

/** Lo que se va a guardar, ya con los textos que muestra el formulario. */
export interface ResumenDeConsulta {
  campos: number;
  parametros: ParametroAplicado[];
  columnasOcultas: string[];
  /** Condiciones de «Filtros avanzados» aplicadas. */
  condiciones: number;
}

/** Panel «Favoritos»: la lista de consultas guardadas y el formulario «Agregar favorito». */
@Component({
  selector: 'siaf-favoritos-panel',
  standalone: true,
  imports: [ButtonComponent, CheckboxComponent, CollapsibleCardComponent, IconComponent, ModalComponent, SideNavComponent, TextFieldComponent],
  template: `
    <siaf-side-nav [open]="open" [title]="agregando() ? 'Agregar favorito' : 'Favoritos'" [showFooter]="false" (closed)="closed.emit()">
      @if (agregando()) {
        <div class="flex min-h-full flex-col gap-siaf-md">
          <siaf-input label="Descripción" [value]="descripcion()" [autoSuccess]="false" (valueChange)="descripcion.set('' + $event)" />
          <div class="flex flex-col gap-siaf-xs px-siaf-sm">
            <siaf-checkbox label="Favorito predeterminado" [checked]="predeterminado()" (checkedChange)="predeterminado.set($event)" />
            <p class="m-0 text-xs leading-normal text-[var(--sys-color-text-neutral-medium)]">
              Se aplicará automáticamente la próxima vez que ingreses a este reporte.
            </p>
          </div>

          @if (resumen; as r) {
            <siaf-collapsible-card [closable]="false" [expanded]="true">
              <div card-info>
                <p class="m-0 text-sm text-text">Parámetros</p>
                <p class="m-0 text-xs text-[var(--sys-color-text-neutral-medium)]">{{ r.campos }} {{ r.campos === 1 ? 'campo' : 'campos' }}</p>
              </div>
              <ul class="m-0 flex list-none flex-col gap-siaf-md p-siaf-md">
                @for (parametro of r.parametros; track parametro.label) {
                  <li class="flex items-center gap-siaf-md">
                    <siaf-icon [name]="parametro.icon" [size]="24" />
                    <span class="min-w-0">
                      <span class="block text-sm text-text">{{ parametro.label }}</span>
                      <span class="block text-xs text-[var(--sys-color-text-neutral-medium)]">{{ parametro.value }}</span>
                    </span>
                  </li>
                }
              </ul>
            </siaf-collapsible-card>

            @if (r.columnasOcultas.length) {
              <siaf-collapsible-card [closable]="false">
                <div card-info>
                  <p class="m-0 text-sm text-text">Columnas visibles</p>
                  <p class="m-0 text-xs text-[var(--sys-color-text-neutral-medium)]">
                    {{ r.columnasOcultas.length }} {{ r.columnasOcultas.length === 1 ? 'columna oculta' : 'columnas ocultas' }}
                  </p>
                </div>
                <p class="m-0 p-siaf-md text-xs text-[var(--sys-color-text-neutral-medium)]">{{ r.columnasOcultas.join(', ') }}</p>
              </siaf-collapsible-card>
            }
          }

          @if (resumen?.condiciones; as total) {
            <p class="m-0 px-siaf-sm text-xs text-[var(--sys-color-text-neutral-medium)]">
              También se guardan {{ total === 1 ? '1 condición' : total + ' condiciones' }} de filtros avanzados.
            </p>
          }

          <div class="mt-auto flex justify-end gap-siaf-xs pt-siaf-md">
            <siaf-button variant="outline" (click)="agregando.set(false)">Cancelar</siaf-button>
            <siaf-button variant="filled" [disabled]="!descripcion().trim()" (click)="guardar()">Guardar</siaf-button>
          </div>
        </div>
      } @else {
        <div class="flex flex-col items-start gap-siaf-md">
          @if (!favoritos.length) {
            <p class="m-0 w-full rounded-siaf-md bg-surface-muted p-siaf-md text-sm leading-normal text-text">
              Aún no tienes favoritos. Guarda tu configuración de parámetros, filtros y columnas visibles para reutilizarla después.
            </p>
          }
          @for (favorito of favoritos; track favorito.id) {
            <div
              class="flex w-full items-center gap-siaf-xs rounded-siaf-sm border pr-siaf-xs"
              [class]="favorito.id === activeId ? 'border-[var(--sys-color-border-states-active)] bg-[var(--sys-color-bg-states-light-selected)]' : 'border-[var(--sys-color-border-states-enabled)]'"
              data-favorito
            >
              <button class="flex min-w-0 flex-1 items-center gap-siaf-md rounded-siaf-sm px-siaf-md py-siaf-xs text-left" type="button" (click)="selected.emit(favorito)">
                <siaf-icon class="text-[var(--sys-color-icon-states-active)]" [name]="favorito.predeterminado ? 'star' : 'star_border'" [size]="24" />
                <span class="min-w-0">
                  <span class="block truncate text-sm font-bold text-text">{{ favorito.descripcion }}</span>
                  <span class="block text-xs text-[var(--sys-color-text-neutral-medium)]">{{ total(favorito) }} {{ total(favorito) === 1 ? 'parámetro' : 'parámetros' }}</span>
                </span>
              </button>
              <button class="inline-flex size-10 shrink-0 items-center justify-center rounded-siaf-md hover:bg-surface-muted" type="button" [attr.aria-label]="'Eliminar favorito ' + favorito.descripcion" (click)="porEliminar.set(favorito)">
                <siaf-icon name="delete_outline" [size]="24" />
              </button>
            </div>
          }
          <siaf-button variant="outline" icon="add" [disabled]="!resumen" (click)="agregar()">Agregar favorito</siaf-button>
        </div>
      }
    </siaf-side-nav>

    <siaf-modal
      [open]="!!porEliminar()"
      title="Eliminar favorito"
      [description]="'Se eliminará el favorito «' + (porEliminar()?.descripcion ?? '') + '».'"
      confirmLabel="Eliminar"
      (closed)="porEliminar.set(null)"
      (canceled)="porEliminar.set(null)"
      (confirmed)="eliminar()"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoritosPanelComponent {
  private abierto = false;
  @Input() set open(valor: boolean) {
    if (valor && !this.abierto) this.agregando.set(false);
    this.abierto = valor;
  }
  get open(): boolean {
    return this.abierto;
  }
  @Input() favoritos: readonly FavoritoConsulta[] = [];
  /** Favorito aplicado en la consulta, que se resalta. */
  @Input() activeId: string | null = null;
  /** Consulta actual; sin ella no se puede agregar un favorito. */
  @Input() resumen: ResumenDeConsulta | null = null;

  @Output() closed = new EventEmitter<void>();
  @Output() selected = new EventEmitter<FavoritoConsulta>();
  @Output() saved = new EventEmitter<{ descripcion: string; predeterminado: boolean }>();
  @Output() deleted = new EventEmitter<string>();

  readonly agregando = signal(false);
  readonly descripcion = signal('');
  readonly predeterminado = signal(false);
  readonly porEliminar = signal<FavoritoConsulta | null>(null);

  total(favorito: FavoritoConsulta): number {
    return Object.keys(favorito.parametros).length;
  }

  agregar(): void {
    this.descripcion.set('');
    this.predeterminado.set(false);
    this.agregando.set(true);
  }

  guardar(): void {
    const descripcion = this.descripcion().trim();
    if (!descripcion) return;
    this.saved.emit({ descripcion, predeterminado: this.predeterminado() });
    this.agregando.set(false);
  }

  eliminar(): void {
    const favorito = this.porEliminar();
    if (favorito) this.deleted.emit(favorito.id);
    this.porEliminar.set(null);
  }
}
