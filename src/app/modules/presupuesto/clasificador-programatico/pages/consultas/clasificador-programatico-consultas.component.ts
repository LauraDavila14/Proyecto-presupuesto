import { ChangeDetectionStrategy, Component, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';

import { PermissionService } from '../../../../../core/auth/permission.service';
import { CurrentUserService } from '../../../../../core/auth/current-user.service';
import { ENTIDAD_FLUJO_DGPP, ENTIDAD_FLUJO_RREE } from '../../../../../core/state/clasificador-solicitudes.service';
import { QueryReportExportEvent, QueryReportPageComponent } from '../../../../../shared/components/query-report-page/query-report-page.component';
import type { QueryReportParameters, QueryReportResult, QueryReportRow } from '../../../../../shared/types/query-report.types';
import { FILAS_CONSULTA_DGPP, GRUPOS_DE_COLUMNAS, configDeConsulta } from '../../config/clasificador-programatico-consultas.config';
import { consultarClasificador, exportarCsv } from '../../utils/consulta-clasificador.util';
import { Reporte, armarReporte } from '../../utils/reporte-clasificador.util';
import { FavoritoConsulta, guardarFavoritos, leerFavoritos } from '../../utils/favoritos-consulta.util';
import { CondicionFiltro, etiquetaDeCondicion, filtrarPorCondiciones } from '../../utils/filtros-consulta.util';
import { ColumnasVisiblesPanelComponent } from './columnas-visibles-panel.component';
import { FavoritosPanelComponent, ResumenDeConsulta } from './favoritos-panel.component';
import { FiltrosAvanzadosPanelComponent } from './filtros-avanzados-panel.component';
import { VistaPreviaReporteComponent } from './vista-previa-reporte.component';

/** «Consultas y reportes del clasificador programático»: parámetros, grilla, filtros avanzados, columnas visibles, favoritos y exportación. */
@Component({
  selector: 'siaf-clasificador-programatico-consultas',
  standalone: true,
  imports: [ColumnasVisiblesPanelComponent, FavoritosPanelComponent, FiltrosAvanzadosPanelComponent, QueryReportPageComponent, VistaPreviaReporteComponent],
  template: `
    <siaf-query-report-page
      [config]="config()"
      [result]="resultado()"
      (queried)="consultar($event)"
      (exported)="exportar($event)"
      (columnsRequested)="panelColumnas.set(true)"
      (advancedFiltersRequested)="panelFiltros.set(true)"
      [hasFavorites]="!!favoritos().length"
      [activeFavorite]="activo()?.descripcion ?? null"
      (favoritesRequested)="abrirFavoritos()"
      (favoriteRemoved)="activoId.set(null)"
      [activeFilters]="etiquetasDeFiltro()"
      (filterRemoved)="quitarFiltro($event)"
    />
    @if (vistaPrevia(); as previa) {
      <siaf-vista-previa-reporte [reporte]="previa.reporte" [formato]="previa.formato" (closed)="vistaPrevia.set(null)" />
    }
    <siaf-filtros-avanzados-panel
      [values]="condiciones()"
      [open]="panelFiltros()"
      (closed)="panelFiltros.set(false)"
      (applied)="aplicarFiltros($event)"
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
  /** PDF y Excel se ven antes de descargarlos. */
  readonly vistaPrevia = signal<{ reporte: Reporte; formato: 'excel' | 'pdf' } | null>(null);
  readonly panelFiltros = signal(false);
  readonly condiciones = signal<CondicionFiltro[]>([]);
  readonly etiquetasDeFiltro = computed(() => this.condiciones().map(etiquetaDeCondicion));
  /** Lo que devolvió la consulta, antes de los filtros avanzados. */
  private readonly consulta = signal<{ filas: QueryReportRow[]; anio: string } | null>(null);
  /** El total, la tabla, las gráficas y lo exportado parten de las filas filtradas. */
  readonly resultado = computed<QueryReportResult | null>(() => {
    const consulta = this.consulta();
    if (!consulta) return null;
    const rows = filtrarPorCondiciones(consulta.filas, this.condiciones());
    const fields = [{ label: 'Año', value: consulta.anio }];
    return { rows, summary: { label: 'Registros', icon: 'app_registration', title: 'Total registros', description: String(rows.length), fields } };
  });
  private readonly sesion = inject(CurrentUserService);
  private readonly permisos = inject(PermissionService);
  /** Por entidad y no por flujo: el Evaluador atiende a Relaciones Exteriores, pero es de la DGPP. */
  private readonly perfil = computed(() => {
    const entidad = this.sesion.user().entidadId;
    if (entidad === ENTIDAD_FLUJO_RREE) return 'rree';
    return entidad === ENTIDAD_FLUJO_DGPP && this.permisos.currentRole() === 'creator' ? 'dgpp' : undefined;
  });
  readonly config = computed(() => configDeConsulta(this.ocultas(), this.perfil()));

  private readonly usuario = this.sesion.persona;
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
    this.condiciones.set((favorito.condiciones ?? []).map((c) => ({ ...c })));
    this.activoId.set(favorito.id);
    this.panelFavoritos.set(false);
  }

  guardarFavorito({ descripcion, predeterminado }: { descripcion: string; predeterminado: boolean }): void {
    const parametros = this.pagina().parametros();
    if (!parametros) return;
    const nuevo: FavoritoConsulta = { id: crypto.randomUUID(), descripcion, predeterminado, parametros, ocultas: this.ocultas(), condiciones: this.condiciones() };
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
      condiciones: this.condiciones().length,
    };
  }

  consultar(parametros: QueryReportParameters): void {
    this.activoId.set(null);
    this.condiciones.set([]);
    const hasta = parametros['fechaHasta'] || parametros['fechaDesde'];
    const anio = typeof hasta === 'string' && hasta ? hasta.slice(0, 4) : String(new Date().getFullYear());
    this.consulta.set({ filas: consultarClasificador(parametros, this.perfil() === 'dgpp' ? FILAS_CONSULTA_DGPP : undefined), anio });
  }

  aplicarFiltros(condiciones: CondicionFiltro[]): void {
    this.condiciones.set(condiciones);
    this.activoId.set(null);
    // «Limpiar todo» deja el panel abierto; «Aplicar» con condiciones lo cierra.
    if (condiciones.length) this.panelFiltros.set(false);
  }

  quitarFiltro(indice: number): void {
    this.aplicarFiltros(this.condiciones().filter((_, i) => i !== indice));
  }

  aplicarColumnas(ocultas: string[]): void {
    this.ocultas.set(ocultas);
    this.activoId.set(null);
    this.panelColumnas.set(false);
  }

  exportar(evento: QueryReportExportEvent): void {
    const { format, layout = 'natural', rows, parameters } = evento;
    if (format === 'csv') {
      exportarCsv(this.config().columns, rows);
      return;
    }
    this.vistaPrevia.set({ formato: format, reporte: armarReporte(layout, this.config().columns, rows, parameters) });
  }
}
