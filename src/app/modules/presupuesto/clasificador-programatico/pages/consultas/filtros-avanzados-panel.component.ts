import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';

import { ButtonComponent } from '../../../../../shared/ui/button/button.component';
import { IconComponent } from '../../../../../shared/ui/icon/icon.component';
import { SideNavComponent } from '../../../../../shared/ui/side-nav/side-nav.component';
import { TextFieldComponent } from '../../../../../shared/ui/text-field/text-field.component';
import { CAMPOS_FILTRO, CondicionFiltro, OPERADORES_FILTRO, condicionCompleta } from '../../utils/filtros-consulta.util';

/** Panel «Filtros avanzados»: condiciones sobre el resultado, que se aplican con «Aplicar». */
@Component({
  selector: 'siaf-filtros-avanzados-panel',
  standalone: true,
  imports: [ButtonComponent, IconComponent, SideNavComponent, TextFieldComponent],
  template: `
    <siaf-side-nav [open]="open" title="Filtros avanzados" [showFooter]="false" (closed)="closed.emit()">
      <div class="flex min-h-full flex-col gap-siaf-md">
        <h3 class="m-0 text-sm font-bold uppercase text-text">Condiciones</h3>

        @if (!borrador().length) {
          <p class="m-0 rounded-siaf-md bg-surface-muted p-siaf-md text-xs leading-normal text-text">
            Agrega una o más condiciones para refinar los resultados.
          </p>
        }

        @for (condicion of borrador(); track $index; let i = $index) {
          <div class="flex flex-col gap-siaf-sm" data-condicion>
            <div class="flex items-center justify-between">
              <span class="text-xs uppercase text-text">Condición {{ i + 1 }}</span>
              <button class="inline-flex size-10 items-center justify-center rounded-siaf-md hover:bg-surface-muted" type="button" [attr.aria-label]="'Eliminar condición ' + (i + 1)" (click)="eliminar(i)">
                <siaf-icon name="delete_outline" [size]="24" />
              </button>
            </div>
            <div class="grid grid-cols-2 gap-siaf-sm">
              <siaf-input type="select" label="Campo" [autoSuccess]="false" [options]="campos" [value]="condicion.campo" (valueChange)="cambiar(i, 'campo', $event)" />
              <siaf-input type="select" label="Condición" [autoSuccess]="false" [options]="operadores" [value]="condicion.operador" (valueChange)="cambiar(i, 'operador', $event)" />
            </div>
            <siaf-input label="Valor" [autoSuccess]="false" [value]="condicion.valor" (valueChange)="cambiar(i, 'valor', $event)" />
          </div>
        }

        <div>
          <siaf-button variant="outline" icon="add" (click)="agregar()">Agregar condición</siaf-button>
        </div>

        <div class="mt-auto flex justify-end gap-siaf-xs pt-siaf-md">
          <siaf-button variant="outline" [disabled]="!puedeLimpiar()" (click)="limpiar()">Limpiar todo</siaf-button>
          <siaf-button variant="filled" [disabled]="!puedeAplicar()" (click)="aplicar()">Aplicar</siaf-button>
        </div>
      </div>
    </siaf-side-nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FiltrosAvanzadosPanelComponent {
  readonly campos = CAMPOS_FILTRO;
  readonly operadores = OPERADORES_FILTRO;
  /** Condiciones mientras se editan. */
  readonly borrador = signal<CondicionFiltro[]>([]);
  private readonly aplicadas = signal<readonly CondicionFiltro[]>([]);

  private abierto = false;
  /** Condiciones ya aplicadas: el panel parte de ellas cada vez que se abre. */
  @Input() set values(valor: readonly CondicionFiltro[]) {
    this.aplicadas.set(valor);
  }
  @Input() set open(valor: boolean) {
    if (valor && !this.abierto) this.borrador.set(this.aplicadas().map((c) => ({ ...c })));
    this.abierto = valor;
  }
  get open(): boolean {
    return this.abierto;
  }

  @Output() closed = new EventEmitter<void>();
  @Output() applied = new EventEmitter<CondicionFiltro[]>();

  readonly puedeAplicar = computed(() =>
    this.borrador().length ? this.borrador().every(condicionCompleta) : !!this.aplicadas().length,
  );
  readonly puedeLimpiar = computed(() => !!this.aplicadas().length || this.borrador().some(condicionCompleta));

  agregar(): void {
    this.borrador.update((b) => [...b, { campo: '', operador: '', valor: '' }]);
  }

  eliminar(indice: number): void {
    this.borrador.update((b) => b.filter((_, i) => i !== indice));
  }

  cambiar(indice: number, clave: keyof CondicionFiltro, valor: string | number | string[]): void {
    this.borrador.update((b) => b.map((c, i) => (i === indice ? { ...c, [clave]: String(valor) } : c)));
  }

  /** Quita las condiciones y el filtro, sin cerrar el panel. */
  limpiar(): void {
    this.borrador.set([]);
    if (this.aplicadas().length) this.applied.emit([]);
  }

  aplicar(): void {
    if (this.puedeAplicar()) this.applied.emit(this.borrador());
  }
}
