import { ChangeDetectionStrategy, Component, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';

import { CurrentUserService } from '../../../../../core/auth/current-user.service';
import { QueryReportExportEvent, QueryReportPageComponent } from '../../../../../shared/components/query-report-page/query-report-page.component';
import type { QueryReportParameters, QueryReportResult } from '../../../../../shared/types/query-report.types';
import { GRUPOS_DE_COLUMNAS, configDeConsulta } from '../../config/clasificador-programatico-consultas.config';
import { consultarClasificador, exportarClasificador } from '../../utils/consulta-clasificador.util';
import { FavoritoConsulta, guardarFavoritos, leerFavoritos } from '../../utils/favoritos-consulta.util';
import { ColumnasVisiblesPanelComponent } from './columnas-visibles-panel.component';
import { FavoritosPanelComponent, ResumenDeConsulta } from './favoritos-panel.component';

/** «Consultas y reportes del clasificador programático»: parámetros, grilla, columnas visibles, favoritos y exportación. */
@Component({
  selector: 'siaf-clasificador-programatico-consultas',
  standalone: true,
  imports: [ColumnasVisiblesPanelComponent, FavoritosPanelComponent, QueryReportPageComponent],
  template: `
    <siaf-query-report-page
      [config]="config()"
      [result]="resultado()"
      (queried)="consultar($event)"
      (exported)="exportar($event)"
      (columnsRequested)="panelColumnas.set(true)"
      [hasFavorites]="!!favoritos().length"
      [activeFavorite]="activo()?.descripcion ?? null"
      (favoritesRequested)="abrirFavoritos()"
      (favoriteRemoved)="activoId.set(null)"
    />
    <siaf-favoritos-panel
      [favoritos]="favoritos()"
      [activeId]="activoId()"
      [resumen]="resumen()"
      [open]="panelFavoritos()"
      (closed)="panelFavoritos.set(false)"
      (selected)="aplicarFavorito($event)"
      (saved)="guardarFavorito($event)"
      (deleted)="eliminarFavorito($event)"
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

  private readonly usuario = inject(CurrentUserService).persona;
  private readonly pagina = viewChild.required(QueryReportPageComponent);

  readonly favoritos = signal<FavoritoConsulta[]>(leerFavoritos(this.usuario));
  readonly panelFavoritos = signal(false);
  readonly activoId = signal<string | null>(null);
  readonly activo = computed(() => this.favoritos().find((f) => f.id === this.activoId()) ?? null);
  /** La consulta actual tal como se guardaría; se arma al abrir el panel. */
  readonly resumen = signal<ResumenDeConsulta | null>(null);

  constructor() {
    afterNextRender(() => {
      const predeterminado = this.favoritos().find((f) => f.predeterminado);
      if (predeterminado) this.aplicarFavorito(predeterminado);
    });
  }

  abrirFavoritos(): void {
    this.resumen.set(this.resumirConsulta());
    this.panelFavoritos.set(true);
  }

  aplicarFavorito(favorito: FavoritoConsulta): void {
    this.ocultas.set([...favorito.ocultas]);
    this.pagina().aplicar(favorito.parametros);
    this.activoId.set(favorito.id);
    this.panelFavoritos.set(false);
  }

  guardarFavorito({ descripcion, predeterminado }: { descripcion: string; predeterminado: boolean }): void {
    const parametros = this.pagina().parametros();
    if (!parametros) return;
    const nuevo: FavoritoConsulta = { id: crypto.randomUUID(), descripcion, predeterminado, parametros, ocultas: this.ocultas() };
    // Solo puede haber un predeterminado.
    const anteriores = this.favoritos().map((f) => (predeterminado ? { ...f, predeterminado: false } : f));
    this.actualizarFavoritos([...anteriores, nuevo]);
    this.activoId.set(nuevo.id);
  }

  eliminarFavorito(id: string): void {
    this.actualizarFavoritos(this.favoritos().filter((f) => f.id !== id));
    if (this.activoId() === id) this.activoId.set(null);
  }

  private actualizarFavoritos(favoritos: FavoritoConsulta[]): void {
    this.favoritos.set(favoritos);
    guardarFavoritos(this.usuario, favoritos);
  }

  private resumirConsulta(): ResumenDeConsulta | null {
    const parametros = this.pagina().parametros();
    if (!parametros) return null;
    const campos = this.config().parameterFields;
    return {
      campos: Object.keys(parametros).length,
      // En el formulario va el nombre completo del campo; el rango conserva su nombre corto («Fecha»).
      parametros: this.pagina()
        .parametrosAplicados()
        .map((p) => ({ ...p, label: campos.find((c) => !c.rangeTo && c.appliedLabel === p.label)?.label ?? p.label })),
      columnasOcultas: GRUPOS_DE_COLUMNAS.flatMap((g) => g.columnas)
        .filter((c) => c.claves.every((clave) => this.ocultas().includes(clave)))
        .map((c) => c.nombre),
    };
  }

  consultar(parametros: QueryReportParameters): void {
    this.activoId.set(null);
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
    this.activoId.set(null);
    this.panelColumnas.set(false);
  }

  exportar(evento: QueryReportExportEvent): void {
    void exportarClasificador(evento.format, this.config().columns, evento.rows, evento.layout);
  }
}
