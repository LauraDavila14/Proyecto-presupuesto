import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';

import { FocoDirective } from '../../../../../shared/ui/foco/foco.directive';
import { IconComponent } from '../../../../../shared/ui/icon/icon.component';
import { descargarExcel, descargarPdf, imprimirReporte } from '../../utils/consulta-clasificador.util';
import { FILAS_POR_PAGINA, Reporte, TonoReporte, gruposDe, tramosDe } from '../../utils/reporte-clasificador.util';

const BOTON = 'inline-flex size-8 items-center justify-center rounded-siaf-md hover:bg-white/10 disabled:opacity-40 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-white';

/**
 * Vista previa a pantalla completa de un reporte antes de descargarlo: barra con cerrar, descargar e imprimir, la hoja y,
 * abajo, el paginador y el zoom.
 */
@Component({
  selector: 'siaf-vista-previa-reporte',
  standalone: true,
  imports: [FocoDirective, IconComponent],
  template: `
    <div
      class="fixed inset-0 z-50 flex flex-col bg-[var(--sys-color-bg-on-surfaces-medium)] text-[var(--sys-color-bg-brand-white)]"
      role="dialog"
      aria-modal="true"
      [attr.aria-label]="tituloBarra()"
      [siafFoco]="true"
      (siafFocoEscape)="closed.emit()"
    >
      <header class="flex shrink-0 items-center gap-siaf-md bg-[var(--sys-color-bg-on-surfaces-medium)] px-siaf-md py-siaf-xs">
        <button [class]="boton" type="button" aria-label="Cerrar vista previa" (click)="closed.emit()"><siaf-icon name="close" [size]="20" /></button>
        <h2 class="m-0 min-w-0 flex-1 truncate text-base font-medium uppercase">{{ tituloBarra() }}</h2>
        <button [class]="boton" type="button" [attr.aria-label]="'Descargar ' + (formato === 'pdf' ? 'PDF' : 'Excel')" (click)="descargar()"><siaf-icon name="file_download" [size]="20" /></button>
        <button [class]="boton" type="button" aria-label="Imprimir" (click)="imprimir()"><siaf-icon name="print" [size]="20" /></button>
      </header>

      <div class="min-h-0 flex-1 overflow-auto px-siaf-md pb-24 pt-siaf-md">
        <div class="mx-auto flex w-[1100px] origin-top flex-col gap-siaf-xl" [style.zoom]="zoom() / 100" data-hoja>
          @for (tramo of tramos(); track $index; let primero = $first) {
            <section class="bg-surface p-siaf-xs text-text">
              @if (primero && pagina() === 1) {
                <div class="pb-siaf-md">
                  <h3 class="m-0 text-base font-bold uppercase text-[var(--sys-color-text-brand-primary)]">{{ datos().titulo }}</h3>
                  <p class="m-0 text-[10px]">{{ datos().subtitulo }}</p>
                  <div class="pl-24 pt-siaf-sm text-[10px] leading-relaxed">
                    @for (linea of datos().cabecera; track $index) {
                      <p class="m-0">{{ linea }}</p>
                    }
                  </div>
                </div>
              }
              <table class="w-full table-fixed border-collapse text-[9px] leading-tight">
                <colgroup>
                  @for (columna of tramo.columnas; track $index) {
                    <col [style.width.%]="(columna.ancho * 100) / tramo.total" />
                  }
                </colgroup>
                <thead class="uppercase">
                  @if (datos().diseno === 'natural') {
                    <tr>
                      @for (grupo of tramo.grupos; track $index) {
                        <th class="border border-[var(--sys-color-divider-default)] p-1 text-center" [class]="tonos[grupo.tono]" [attr.colspan]="grupo.total" scope="colgroup">{{ grupo.nombre }}</th>
                      }
                    </tr>
                  }
                  <tr>
                    @for (columna of tramo.columnas; track $index) {
                      <th class="break-words border border-[var(--sys-color-divider-default)] p-1 text-center align-middle" [class]="tonos[columna.tono]" scope="col">{{ columna.titulo }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (fila of filas(); track $index) {
                    <tr class="even:bg-surface-muted">
                      @for (indice of tramo.indices; track indice) {
                        <td class="break-words border border-[var(--sys-color-divider-default)] p-1">{{ fila[indice] }}</td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </section>
          }
        </div>
      </div>

      <footer class="absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-siaf-md whitespace-nowrap rounded-full bg-[var(--sys-color-bg-on-surfaces-medium)] px-siaf-md py-1 text-sm">
        <div class="flex items-center gap-1" data-pagina>
          <button [class]="boton" type="button" aria-label="Página anterior" [disabled]="pagina() === 1" (click)="pagina.set(pagina() - 1)"><siaf-icon name="chevron_left" [size]="20" /></button>
          <span>Página {{ pagina() }} de {{ paginas() }}</span>
          <button [class]="boton" type="button" aria-label="Página siguiente" [disabled]="pagina() === paginas()" (click)="pagina.set(pagina() + 1)"><siaf-icon name="chevron_right" [size]="20" /></button>
        </div>
        <div class="flex items-center gap-1">
          <button [class]="boton" type="button" aria-label="Alejar" [disabled]="zoom() === 50" (click)="zoom.set(zoom() - 25)"><siaf-icon name="remove" [size]="20" /></button>
          <span class="w-12 text-center">{{ zoom() }}%</span>
          <button [class]="boton" type="button" aria-label="Acercar" [disabled]="zoom() === 200" (click)="zoom.set(zoom() + 25)"><siaf-icon name="add" [size]="20" /></button>
        </div>
      </footer>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VistaPreviaReporteComponent {
  @Input({ required: true }) set reporte(valor: Reporte) {
    this.datos.set(valor);
    this.pagina.set(1);
  }
  /** Lo que genera «Descargar». */
  @Input() formato: 'excel' | 'pdf' = 'pdf';
  @Output() closed = new EventEmitter<void>();

  readonly boton = BOTON;
  readonly tonos: Record<TonoReporte, string> = {
    azul: 'bg-[var(--sys-color-bg-feedback-light-info)]',
    rosado: 'bg-[var(--sys-color-bg-feedback-light-danger)]',
    verde: 'bg-[var(--sys-color-bg-feedback-light-success)]',
  };

  readonly datos = signal<Reporte>({ diseno: 'natural', titulo: '', subtitulo: '', cabecera: [], columnas: [], filas: [] });
  readonly pagina = signal(1);
  readonly zoom = signal(100);
  readonly tituloBarra = computed(() => `Reporte ${this.datos().diseno} del clasificador programático`);
  readonly paginas = computed(() => Math.max(1, Math.ceil(this.datos().filas.length / FILAS_POR_PAGINA)));
  readonly filas = computed(() => this.datos().filas.slice((this.pagina() - 1) * FILAS_POR_PAGINA, this.pagina() * FILAS_POR_PAGINA));
  readonly tramos = computed(() =>
    tramosDe(this.datos()).map((t) => ({ ...t, grupos: gruposDe(t.columnas), total: t.columnas.reduce((suma, c) => suma + c.ancho, 0) })),
  );

  descargar(): void {
    void (this.formato === 'pdf' ? descargarPdf(this.datos()) : descargarExcel(this.datos()));
  }

  imprimir(): void {
    void imprimirReporte(this.datos());
  }
}
