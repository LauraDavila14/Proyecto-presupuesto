import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';

import { QueryReportExportEvent, QueryReportPageComponent } from '../../../../../shared/components/query-report-page/query-report-page.component';
import type { QueryReportParameters, QueryReportResult } from '../../../../../shared/types/query-report.types';
import { configDeConsulta } from '../../config/clasificador-programatico-consultas.config';
import { consultarClasificador, exportarClasificador } from '../../utils/consulta-clasificador.util';
import { ColumnasVisiblesPanelComponent } from './columnas-visibles-panel.component';

/** «Consultas y reportes del clasificador programático»: parámetros, grilla, columnas visibles y exportación. */
@Component({
  selector: 'siaf-clasificador-programatico-consultas',
  standalone: true,
  imports: [ColumnasVisiblesPanelComponent, QueryReportPageComponent],
  template: `
    <siaf-query-report-page
      [config]="config()"
      [result]="resultado()"
      (queried)="consultar($event)"
      (exported)="exportar($event)"
      (columnsRequested)="panelColumnas.set(true)"
    />
    <siaf-columnas-visibles-panel [hidden]="ocultas()" [open]="panelColumnas()" (closed)="panelColumnas.set(false)" (applied)="aplicarColumnas($event)" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClasificadorProgramaticoConsultasComponent {
  readonly ocultas = signal<string[]>([]);
  readonly panelColumnas = signal(false);
  readonly resultado = signal<QueryReportResult | null>(null);
  readonly config = computed(() => configDeConsulta(this.ocultas()));

  consultar(parametros: QueryReportParameters): void {
    const rows = consultarClasificador(parametros);
    const hasta = parametros['fechaHasta'] || parametros['fechaDesde'];
    const anio = typeof hasta === 'string' && hasta ? hasta.slice(0, 4) : String(new Date().getFullYear());
    this.resultado.set({
      rows,
      summary: { label: 'Registros', icon: 'app_registration', title: 'Total registros', description: String(rows.length), fields: [{ label: 'Año', value: anio }] },
    });
  }

  aplicarColumnas(ocultas: string[]): void {
    this.ocultas.set(ocultas);
    this.panelColumnas.set(false);
  }

  exportar(evento: QueryReportExportEvent): void {
    void exportarClasificador(evento.format, this.config().columns, evento.rows, evento.layout);
  }
}
