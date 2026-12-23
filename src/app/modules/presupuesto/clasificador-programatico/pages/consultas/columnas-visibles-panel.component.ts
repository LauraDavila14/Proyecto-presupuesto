import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';

import { ButtonComponent } from '../../../../../shared/ui/button/button.component';
import { CheckboxComponent } from '../../../../../shared/ui/checkbox/checkbox.component';
import { IconComponent } from '../../../../../shared/ui/icon/icon.component';
import { SideNavComponent } from '../../../../../shared/ui/side-nav/side-nav.component';
import { GRUPOS_DE_COLUMNAS } from '../../config/clasificador-programatico-consultas.config';

type Grupo = (typeof GRUPOS_DE_COLUMNAS)[number];

/**
 * Panel «Columnas visibles» de la consulta: casillas por grupo y por columna. Los cambios se aplican con «Aplicar»;
 * «Restablecer» vuelve a marcar todo sin cerrar.
 */
@Component({
  selector: 'siaf-columnas-visibles-panel',
  standalone: true,
  imports: [ButtonComponent, CheckboxComponent, IconComponent, SideNavComponent],
  template: `
    <siaf-side-nav [open]="open" title="Columnas visibles" [showFooter]="false" (closed)="closed.emit()">
      <div class="flex min-h-full flex-col gap-siaf-md">
        @for (grupo of grupos; track grupo.nombre) {
          <div class="flex flex-col gap-siaf-sm">
            <div class="flex items-center gap-siaf-xs">
              <button class="inline-flex size-8 items-center justify-center rounded-siaf-md hover:bg-surface-muted" type="button" [attr.aria-expanded]="!plegados().includes(grupo.nombre)" [attr.aria-label]="'Desplegar ' + grupo.nombre" (click)="plegar(grupo.nombre)">
                <siaf-icon [name]="plegados().includes(grupo.nombre) ? 'arrow_right' : 'arrow_drop_down'" [size]="24" />
              </button>
              <siaf-checkbox [label]="grupo.nombre.toUpperCase()" [checked]="grupoVisible(grupo)" (checkedChange)="marcarGrupo(grupo, $event)" />
            </div>
            @if (!plegados().includes(grupo.nombre)) {
              <div class="flex flex-col gap-siaf-sm pl-10">
                @for (columna of grupo.columnas; track columna.nombre) {
                  <siaf-checkbox [label]="columna.nombre" [checked]="visible(columna.claves)" (checkedChange)="marcar(columna.claves, $event)" />
                }
              </div>
            }
          </div>
        }
        <div class="mt-auto flex justify-end gap-siaf-xs pt-siaf-md">
          <siaf-button variant="outline" (click)="borrador.set([])">Restablecer</siaf-button>
          <siaf-button variant="filled" [disabled]="todoOculto()" (click)="applied.emit(borrador())">Aplicar</siaf-button>
        </div>
      </div>
    </siaf-side-nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColumnasVisiblesPanelComponent {
  readonly grupos = GRUPOS_DE_COLUMNAS;
  /** Claves ocultas mientras se edita. */
  readonly borrador = signal<string[]>([]);
  readonly plegados = signal<string[]>([]);

  private abierto = false;
  @Input() hidden: readonly string[] = [];
  @Input() set open(valor: boolean) {
    if (valor && !this.abierto) this.borrador.set([...this.hidden]);
    this.abierto = valor;
  }
  get open(): boolean {
    return this.abierto;
  }

  @Output() closed = new EventEmitter<void>();
  /** Claves de las columnas ocultas. */
  @Output() applied = new EventEmitter<string[]>();

  visible(claves: string[]): boolean {
    return claves.every((c) => !this.borrador().includes(c));
  }

  grupoVisible(grupo: Grupo): boolean {
    return grupo.columnas.every((c) => this.visible(c.claves));
  }

  todoOculto(): boolean {
    return this.grupos.every((g) => g.columnas.every((c) => !this.visible(c.claves)));
  }

  marcar(claves: string[], visible: boolean): void {
    this.borrador.update((ocultas) => (visible ? ocultas.filter((c) => !claves.includes(c)) : [...new Set([...ocultas, ...claves])]));
  }

  marcarGrupo(grupo: Grupo, visible: boolean): void {
    this.marcar(grupo.columnas.flatMap((c) => c.claves), visible);
  }

  plegar(nombre: string): void {
    this.plegados.update((p) => (p.includes(nombre) ? p.filter((x) => x !== nombre) : [...p, nombre]));
  }
}
