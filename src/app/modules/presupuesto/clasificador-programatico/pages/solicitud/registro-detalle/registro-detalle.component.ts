import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';

import { BreadcrumbItem } from '../../../../../../shared/components/breadcrumb/breadcrumb.component';
import { SolicitudePageLayoutComponent } from '../../../../../../shared/components/solicitude-page-layout/solicitude-page-layout.component';
import { NOMBRE_CATEGORIA } from '../../../models/cadenas-programaticas.mock';
import { ItemEstructura, RegistroClasificador, conPuntoTrasCodigo } from '../../../models/clasificador-programatico.model';

interface CampoDetalle {
  etiqueta: string;
  valor: string;
}

const SIN_DATO = '-';

/** Deja solo los campos con dato. */
const conDato = (campos: CampoDetalle[]): CampoDetalle[] =>
  campos.filter((c) => c.valor !== SIN_DATO).map((c) => ({ ...c, valor: conPuntoTrasCodigo(c.valor) }));

const codigoNombre = (item: ItemEstructura | undefined): string => (item ? `${item['codigo']} ${item['nombre']}` : SIN_DATO);

/**
 * Detalle de un registro de clasificador (nodo de Figma «Detalle de registro de clasificador»): página de solo lectura
 * con su estructura programática, clasificador funcional y vigencia, que se abre al elegir una fila de la tabla de
 * registros. Las etiquetas van en gris y los valores en mayúsculas (se convierten al mostrarlos). Los campos sin dato no se muestran (ni la sección que se queda sin campos); Estado y las fechas de la
 * vigencia sí, porque el diseño las muestra aunque aún no tengan valor. La flecha de la cabecera emite `returned`.
 */
@Component({
  selector: 'siaf-registro-detalle',
  standalone: true,
  imports: [SolicitudePageLayoutComponent],
  template: `
    <siaf-solicitude-page-layout
      [breadcrumbs]="breadcrumbs"
      state="readonly"
      heading="Detalle de registro de clasificador"
      [showReturn]="true"
      [showTag]="false"
      [showButtonGroup]="false"
      (returned)="returned.emit()"
    >
      <section class="flex flex-col gap-siaf-xl rounded-siaf-md bg-surface p-siaf-lg">
        <div class="flex flex-col gap-siaf-md">
          <h2 class="m-0 text-sm font-bold uppercase text-text">Estructura programática</h2>
          <dl class="m-0 flex flex-col gap-siaf-md px-siaf-sm">
            @for (campo of estructura(); track campo.etiqueta) {
              <div class="flex flex-col gap-1">
                <dt class="text-xs leading-normal text-text-muted">{{ campo.etiqueta }}</dt>
                <dd class="m-0 text-sm uppercase leading-normal text-text">{{ campo.valor }}</dd>
              </div>
            }
          </dl>
        </div>

        @if (funcional().length > 0) {
          <div class="flex flex-col gap-siaf-md">
            <h2 class="m-0 text-sm font-bold uppercase text-text">Clasificador funcional</h2>
            <dl class="m-0 grid gap-siaf-md px-siaf-sm md:grid-cols-3">
              @for (campo of funcional(); track campo.etiqueta) {
                <div class="flex flex-col gap-1">
                  <dt class="text-xs leading-normal text-text-muted">{{ campo.etiqueta }}</dt>
                  <dd class="m-0 text-sm uppercase leading-normal text-text">{{ campo.valor }}</dd>
                </div>
              }
            </dl>
          </div>
        }

        <div class="flex flex-col gap-siaf-md">
          <h2 class="m-0 text-sm font-bold uppercase text-text">Vigencia</h2>
          <dl class="m-0 grid gap-siaf-md px-siaf-sm md:grid-cols-3">
            <div class="flex flex-col gap-1">
              <dt class="text-xs leading-normal text-text-muted">Estado</dt>
              <dd class="m-0 text-sm leading-normal text-text">SI</dd>
            </div>
            <div class="flex flex-col gap-1">
              <dt class="text-xs leading-normal text-text-muted">Fecha desde</dt>
              <dd class="m-0 text-sm leading-normal text-text">{{ fechaDesde || '--/--/----' }}</dd>
              @if (!fechaDesde) {
                <span class="text-xs leading-normal text-text-muted">Será asignada cuando se acepte el requerimiento de solicitud.</span>
              }
            </div>
            <div class="flex flex-col gap-1">
              <dt class="text-xs leading-normal text-text-muted">Fecha hasta</dt>
              <dd class="m-0 text-sm leading-normal text-text">--/--/----</dd>
            </div>
          </dl>
        </div>
      </section>
    </siaf-solicitude-page-layout>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegistroDetalleComponent {
  private readonly registroSig = signal<RegistroClasificador | null>(null);

  @Input() breadcrumbs: BreadcrumbItem[] = [];

  @Input() set registro(valor: RegistroClasificador | null) {
    this.registroSig.set(valor);
  }

  /** Fecha desde la que rige un registro ya aprobado; vacía mientras la solicitud no se acepta. */
  @Input() fechaDesde = '';

  @Output() returned = new EventEmitter<void>();

  /** Nivel «Producto» del registro; en una cadena de inversión es la inversión y, en AC y APNOP, el proyecto. */
  readonly estructura = computed<CampoDetalle[]>(() => {
    const registro = this.registroSig();
    if (!registro) return [];
    const { programa, producto, proyecto, actividad } = registro.estructura;
    const inversion = registro.tipoCadena === 'inversion';
    const nivel = producto ?? proyecto;
    return conDato([
      { etiqueta: 'Categoría presupuestaria', valor: `${registro.categoriaPresupuestaria} - ${NOMBRE_CATEGORIA[registro.categoriaPresupuestaria] ?? ''}` },
      { etiqueta: 'Programa presupuestal', valor: codigoNombre(programa) },
      { etiqueta: inversion ? 'Inversión' : !producto && proyecto ? 'Proyecto' : 'Producto', valor: codigoNombre(nivel) },
      { etiqueta: inversion ? 'AI / Obra' : 'Actividad', valor: codigoNombre(actividad) },
      { etiqueta: 'Finalidad', valor: codigoNombre(registro.finalidad) },
    ]);
  });

  readonly funcional = computed<CampoDetalle[]>(() => {
    const funcional = this.registroSig()?.estructura.funcional;
    return conDato([
      { etiqueta: 'Función', valor: funcional?.['funcion'] ?? SIN_DATO },
      { etiqueta: 'División funcional', valor: funcional?.['division'] ?? SIN_DATO },
      { etiqueta: 'Grupo funcional', valor: funcional?.['grupo'] ?? SIN_DATO },
    ]);
  });
}
