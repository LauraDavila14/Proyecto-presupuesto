import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';

import { BreadcrumbItem } from '../../../../../../shared/components/breadcrumb/breadcrumb.component';
import { SolicitudePageLayoutComponent } from '../../../../../../shared/components/solicitude-page-layout/solicitude-page-layout.component';
import { NOMBRE_CATEGORIA } from '../../../models/cadenas-programaticas.mock';
import { ItemEstructura, ModificacionRegistro, RegistroClasificador, conPuntoTrasCodigo } from '../../../models/clasificador-programatico.model';
import { filaDelClasificador, valoresOriginales } from '../modificacion/modificacion.util';

interface CampoDetalle {
  etiqueta: string;
  valor: string;
}

const SIN_DATO = '-';

/** Deja solo los campos con dato. */
const conDato = (campos: CampoDetalle[]): CampoDetalle[] =>
  campos.filter((c) => c.valor !== SIN_DATO).map((c) => ({ ...c, valor: conPuntoTrasCodigo(c.valor) }));

const codigoNombre = (item: ItemEstructura | undefined): string => (item ? `${item['codigo']} ${item['nombre']}`.trim() : SIN_DATO);

/**
 * Detalle de un registro de clasificador (nodo de Figma «Detalle de registro de clasificador»): página de solo lectura
 * con su estructura programática, clasificador funcional y vigencia, que se abre al elegir una fila de la tabla de
 * registros. Las etiquetas van en gris y los valores en mayúsculas (se convierten al mostrarlos). Los campos sin dato no se muestran (ni la sección que se queda sin campos); Estado y las fechas de la
 * vigencia sí, porque el diseño las muestra aunque aún no tengan valor. La flecha de la cabecera emite `returned`.
 *
 * En un registro de modificación cambia el título, agrega la sección «Procesos» y resalta con color los valores que
 * se cambiaron.
 */
@Component({
  selector: 'siaf-registro-detalle',
  standalone: true,
  imports: [SolicitudePageLayoutComponent],
  template: `
    <siaf-solicitude-page-layout
      [breadcrumbs]="breadcrumbs"
      state="readonly"
      [heading]="modificacion() ? 'Detalle de modificación del clasificador' : 'Detalle de registro de clasificador'"
      [secondaryText]="modificacion() ? 'Modificación' : ''"
      [showReturn]="true"
      [showTag]="false"
      [showButtonGroup]="false"
      (returned)="returned.emit()"
    >
      <section class="flex flex-col gap-siaf-xl rounded-siaf-md bg-surface p-siaf-lg">
        @if (entidad().length > 0) {
          <div class="flex flex-col gap-siaf-md">
            <h2 class="m-0 text-sm font-bold uppercase text-text">Entidad</h2>
            <dl class="m-0 grid gap-siaf-md px-siaf-sm md:grid-cols-2">
              @for (campo of entidad(); track campo.etiqueta) {
                <div class="flex flex-col gap-1">
                  <dt class="text-xs leading-normal text-text-muted">{{ campo.etiqueta }}</dt>
                  <dd class="m-0 text-sm uppercase leading-normal text-text">{{ campo.valor }}</dd>
                </div>
              }
            </dl>
          </div>
        }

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

        @if (modificacion(); as cambios) {
          <div class="flex flex-col gap-siaf-md">
            <h2 class="m-0 text-sm font-bold uppercase text-text">Procesos</h2>
            <div class="flex flex-col gap-siaf-md px-siaf-sm">
              @for (proceso of cambios.procesos; track proceso.nombre) {
                <dl class="m-0 grid gap-siaf-md md:grid-cols-3">
                  <div class="flex flex-col gap-1">
                    <dt class="text-xs leading-normal text-text-muted">Proceso</dt>
                    <dd class="m-0 text-sm uppercase leading-normal text-text">{{ proceso.nombre }}</dd>
                  </div>
                  <div class="flex flex-col gap-1 rounded-siaf-md px-siaf-sm" [class]="proceso.modificado ? resaltado : ''" [attr.data-modificado]="proceso.modificado || null">
                    <dt class="text-xs leading-normal text-text-muted">Vigencia en procesos</dt>
                    <dd class="m-0 text-sm uppercase leading-normal text-text">{{ proceso.valor }}</dd>
                  </div>
                </dl>
              }
            </div>
          </div>
        }

        <div class="flex flex-col gap-siaf-md">
          <h2 class="m-0 text-sm font-bold uppercase text-text">Vigencia</h2>
          <dl class="m-0 grid gap-siaf-md px-siaf-sm md:grid-cols-3">
            <div class="flex flex-col gap-1 rounded-siaf-md" [class]="modificacion()?.vigente?.modificado ? resaltado + ' px-siaf-sm' : ''" [attr.data-modificado]="modificacion()?.vigente?.modificado || null">
              <dt class="text-xs leading-normal text-text-muted">Estado</dt>
              <dd class="m-0 text-sm leading-normal text-text">{{ modificacion()?.vigente?.valor?.toUpperCase() ?? 'SI' }}</dd>
            </div>
            <div class="flex flex-col gap-1">
              <dt class="text-xs leading-normal text-text-muted">Fecha desde</dt>
              <dd class="m-0 text-sm leading-normal text-text">{{ modificacion()?.fechaDesde || fechaDesde || '--/--/----' }}</dd>
              @if (!modificacion() && !fechaDesde) {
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
  readonly resaltado = 'bg-[var(--sys-color-bg-states-light-selected)]';

  @Input() breadcrumbs: BreadcrumbItem[] = [];

  @Input() set registro(valor: RegistroClasificador | null) {
    this.registroSig.set(valor);
  }

  /** Fecha desde la que rige un registro ya aprobado; vacía mientras la solicitud no se acepta. */
  @Input() fechaDesde = '';

  @Output() returned = new EventEmitter<void>();

  /** Vigencias de un registro en modificación, marcando las que cambiaron; `null` si es un registro nuevo. */
  readonly modificacion = computed(() => {
    const registro = this.registroSig();
    const valores = registro?.modificacion;
    if (!registro || !valores) return null;
    const fila = filaDelClasificador(registro.id);
    const originales = valoresOriginales(registro.id);
    const campo = (clave: keyof ModificacionRegistro) => ({ valor: valores[clave], modificado: valores[clave] !== originales[clave] });
    return {
      procesos: [
        { nombre: 'Programación', ...campo('programacion') },
        { nombre: 'Gestión', ...campo('gestion') },
        { nombre: 'Evaluación', valor: String(fila?.['vigenciaEvaluacion'] ?? 'Si'), modificado: false },
      ],
      vigente: campo('vigente'),
      fechaDesde: String(fila?.['fechaDesde'] ?? '').replace('-', ''),
    };
  });

  /** Para qué entidad es la modificación (solo en las de la DGPP). */
  readonly entidad = computed<CampoDetalle[]>(() => {
    const registro = this.registroSig();
    const entidad = registro?.modificacion ? registro.entidad : undefined;
    return entidad
      ? [
          { etiqueta: 'Entidad / Pliego', valor: `${entidad.pliegoCodigo}. ${entidad.pliego}` },
          { etiqueta: 'Unidad ejecutora', valor: `${entidad.codigo}. ${entidad.unidad}` },
        ]
      : [];
  });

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
