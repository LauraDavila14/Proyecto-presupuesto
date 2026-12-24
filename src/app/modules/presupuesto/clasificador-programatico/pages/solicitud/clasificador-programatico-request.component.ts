import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

import { CurrentUserService } from '../../../../../core/auth/current-user.service';
import { PermissionService } from '../../../../../core/auth/permission.service';
import {
  AccionFlujo,
  ClasificadorSolicitudesService,
  EstadoSolicitudClasificador,
  PENDIENTE_DE,
  flujoDe,
  aprobacionDelSistema,
} from '../../../../../core/state/clasificador-solicitudes.service';
import {
  DetailHistoryComment,
  DetailHistoryEntry,
  DetailHistoryTabsComponent,
} from '../../../../../shared/components/detail-history-tabs/detail-history-tabs.component';
import { BreadcrumbItem } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { TableControlsComponent } from '../../../../../shared/components/table-controls/table-controls.component';
import { FormTableSearchComponent } from '../../../../../shared/components/form-table-search/form-table-search.component';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { SolicitudeInfoCardComponent, SolicitudeInfoField } from '../../../../../shared/components/solicitude-info-card/solicitude-info-card.component';
import { SolicitudePageLayoutComponent } from '../../../../../shared/components/solicitude-page-layout/solicitude-page-layout.component';
import { ActionTrackerComponent, ActionTrackerSummary } from '../../../../../shared/ui/action-tracker/action-tracker.component';
import { AlertComponent } from '../../../../../shared/ui/alert/alert.component';
import { ButtonComponent } from '../../../../../shared/ui/button/button.component';
import { IconComponent } from '../../../../../shared/ui/icon/icon.component';
import { SwitchComponent } from '../../../../../shared/ui/switch/switch.component';
import { TooltipDirective } from '../../../../../shared/ui/tooltip/tooltip.directive';
import { CheckboxComponent } from '../../../../../shared/ui/checkbox/checkbox.component';
import { DateTimePickerComponent } from '../../../../../shared/ui/date-time-picker/date-time-picker.component';
import { RadioComponent, RadioOption } from '../../../../../shared/ui/radio/radio.component';
import { RequestApprovalModalsComponent } from '../../../../../shared/components/request-approval-modals/request-approval-modals.component';
import { SolicitudeHeaderState } from '../../../../../shared/components/solicitude-header/solicitude-header.component';
import { DocumentSummaryCardComponent } from '../../../../../shared/ui/document-summary-card/document-summary-card.component';
import { TextAreaControlComponent } from '../../../../../shared/ui/text-area-control/text-area-control.component';
import { UploadedFileCardComponent, UploadedFileInfo } from '../../../../../shared/ui/uploaded-file-card/uploaded-file-card.component';
import { UploadSideNavComponent } from '../../../../../shared/ui/upload-side-nav/upload-side-nav.component';
import { TagComponent } from '../../../../../shared/ui/tag/tag.component';
import { BadgeComponent } from '../../../../../shared/ui/badge/badge.component';
import { SideNavComponent } from '../../../../../shared/ui/side-nav/side-nav.component';
import { filaDelClasificador } from './modificacion/modificacion.util';
import { descargarRegistrosCsv } from '../../utils/registros-csv.util';
import { SidePanelComponent } from '../../../../../shared/ui/side-panel/side-panel.component';
import { SnackbarComponent, SnackbarVariant } from '../../../../../shared/ui/snackbar/snackbar.component';
import { SummaryCardComponent, SummaryCardField } from '../../../../../shared/ui/summary-card/summary-card.component';
import { TextFieldComponent } from '../../../../../shared/ui/text-field/text-field.component';
import { PROCESS_ROUTE } from '../../config/clasificador-programatico.rutas';
import { CADENAS_TODAS, CadenaProgramatica, Concepto, codigoNombre, NOMBRE_CATEGORIA } from '../../models/cadenas-programaticas.mock';
import { CadenaSearchPanelComponent } from './cadena-search-panel/cadena-search-panel.component';
import { CadenasElegidasComponent } from './cadenas-elegidas/cadenas-elegidas.component';
import { ColumnaSeleccion, SeleccionSimplePanelComponent } from './seleccion-simple-panel/seleccion-simple-panel.component';
import { ModalComponent } from '../../../../../shared/ui/modal/modal.component';
import { ModificacionClasificadorComponent } from './modificacion/modificacion-clasificador.component';
import { RegistroDetalleComponent } from './registro-detalle/registro-detalle.component';
import { VerClasificadorPanelComponent } from './ver-clasificador/ver-clasificador-panel.component';
import {
  ACTIVIDADES_PREDETERMINADAS,
  ACTIVIDADES_REGISTRO,
  CAMPO_FUNCIONAL,
  CAMPOS_ESTRUCTURA,
  CampoBusqueda,
  CAMPOS_POR_CATEGORIA,
  COLUMNAS_FUNCIONAL,
  FINALIDADES_PREDETERMINADAS,
  FINALIDADES_REGISTRO,
  FUNCIONALES,
  FUNCIONALES_REGISTRO,
  CATEGORIAS_PRESUPUESTARIAS,
  CampoEstructura,
  ItemEstructura,
  PROCESOS_CLASIFICADOR,
  RegistroClasificador,
  codigoFuncional,
  conPuntoTrasCodigo,
  tipoDeActividad,
  tipoDeProducto,
} from '../../models/clasificador-programatico.model';
import type { EntidadClasificada } from '../../models/entidades.mock';
import { EntidadSearchPanelComponent } from './entidad-search-panel/entidad-search-panel.component';
import { fueEditado } from './modificacion/modificacion.util';
import { CambioDeVigencia, EntidadesModificacionComponent } from './entidades-modificacion/entidades-modificacion.component';
import { EntidadesElegidasComponent } from './entidades-elegidas/entidades-elegidas.component';

/** Filtros de la búsqueda de Producto/Proyecto; vacío = sin filtrar. */
interface FiltrosBusqueda {
  tipo: string;
  codigo: string;
  nombre: string;
  /** Solo en la búsqueda de actividad de PP: datos del clasificador funcional asociado a la actividad. */
  funcion: string;
  division: string;
  grupo: string;
}


const SIN_FILTROS: FiltrosBusqueda = { tipo: '', codigo: '', nombre: '', funcion: '', division: '', grupo: '' };
const FILTROS_PRODUCTO: FiltrosBusqueda = { ...SIN_FILTROS, tipo: 'Producto' };
/** Tipo de actividad de APNOP sin datos funcionales: ni columnas ni filtros de Función, División y Grupo (Figma 1309:104419). */
const TIPO_MAESTRO = 'Actividad (Maestro)';
const FILTROS_ACTIVIDAD_PP: FiltrosBusqueda = { ...SIN_FILTROS, tipo: 'Actividad' };
const FILTROS_INVERSION: FiltrosBusqueda = { ...SIN_FILTROS, tipo: 'Acción inversión' };

/**
 * Cómo se busca la actividad: `predeterminada` (sin proyecto elegido: Tipo fijo y filtros funcionales), `inversion`
 * (con un proyecto elegido: Tipo «Acción inversión» u «Obra» a elección), `apnop` (APNOP sin proyecto: Tipo «Actividad
 * predeterminada» o «Actividad (Maestro)» a elección, Figma 1309:104332) o `ninguno` (las demás búsquedas).
 */
type ModoActividad = 'ninguno' | 'predeterminada' | 'inversion' | 'apnop';

/**
 * Solicitud de clasificador programático, tipo de acción «Creación» (nodo de Figma 1096:123152): pantalla de
 * ejemplo del taller. Los registros que agrega el usuario viven en memoria de este componente. «Grabar» deja la
 * solicitud Elaborada (Borradores de la Bandeja), «Verificar y enviar» la pasa a Verificada (Enviados del creador y
 * Recibidos del aprobador) y «Eliminar» la manda a la Papelera, todo vía `ClasificadorSolicitudesService`.
 *
 * Al pulsar (+) en «Registro de clasificador» se abre el panel con «Proceso» (Programación y/o Gestión) y el
 * desplegable «Categoría presupuestaria» (PP, AC, APNOP). Con un proceso y una categoría elegidos aparecen
 * «Estructura programática» (cuatro campos que se eligen con la lupa) y «Vigencia» (Estado «Sí» y fechas que
 * asigna el sistema al aceptarse la solicitud: solo lectura). «Aceptar» se habilita con los cuatro campos
 * elegidos y agrega una fila a la tabla.
 */
// Unidad ejecutora de la solicitud: es la misma para todos los perfiles demo.
const UNIDAD_EJECUTORA = '111110008001 MINISTERIO DE RELACIONES EXTERIORES - SECRETARÍA GENERAL';
const ENTE_RECTOR = 'DIRECCIÓN GENERAL DE PRESUPUESTO PÚBLICO';
const COMENTARIO_DE_EVALUACION = 'La información registrada se encuentra completa.';
/** De una solicitud guardada manda su tipo de acción; de una nueva, el `actionType` de la ruta. */
function esSolicitudDeCreacion(route: ActivatedRoute, solicitudes: ClasificadorSolicitudesService): boolean {
  const id = route.snapshot.queryParamMap.get('id');
  const guardada = id ? solicitudes.buscar(id) : undefined;
  return guardada ? guardada.tipoAccion !== 'Modificación' : route.snapshot.queryParamMap.get('actionType') !== 'modificacion';
}

function formatearFechaApertura(fecha: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  const dia = `${dos(fecha.getDate())}/${dos(fecha.getMonth() + 1)}/${dos(fecha.getFullYear() % 100)}`;
  return `${dia}  ${dos(fecha.getHours())}:${dos(fecha.getMinutes())}:${dos(fecha.getSeconds())}`;
}

@Component({
  selector: 'siaf-clasificador-programatico-request',
  standalone: true,
  imports: [
    DetailHistoryTabsComponent,
    ModificacionClasificadorComponent,
    NgTemplateOutlet,
    BadgeComponent,
    SideNavComponent,
    ActionTrackerComponent, AlertComponent,
    ButtonComponent,
    IconComponent,
    SwitchComponent,
    TooltipDirective,
    VerClasificadorPanelComponent,
    CheckboxComponent,
    DocumentSummaryCardComponent,
    RequestApprovalModalsComponent,
    DateTimePickerComponent,
    FormTableSearchComponent,
    PaginationComponent,
    CadenaSearchPanelComponent,
    EntidadSearchPanelComponent,
    EntidadesElegidasComponent,
    EntidadesModificacionComponent,
    SeleccionSimplePanelComponent,
    ModalComponent,
    CadenasElegidasComponent,
    RegistroDetalleComponent,
    RadioComponent,
    SidePanelComponent,
    SnackbarComponent,
    SummaryCardComponent,
    TableControlsComponent,
    TagComponent,
    TextAreaControlComponent,
    UploadedFileCardComponent,
    UploadSideNavComponent,
    SolicitudeInfoCardComponent,
    SolicitudePageLayoutComponent,
    TextFieldComponent,
  ],
  templateUrl: './clasificador-programatico-request.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClasificadorProgramaticoRequestComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly solicitudes = inject(ClasificadorSolicitudesService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly currentUser = inject(CurrentUserService);

  readonly heading = 'Solicitud de clasificador programático';
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Inicio', href: '/panel' },
    { label: 'Crear Documento', href: PROCESS_ROUTE },
    { label: 'Clasificador programático' },
  ];

  // Fecha y hora de apertura del documento, fijas (formato del diseño: año de 2 dígitos).
  private readonly fechaApertura = formatearFechaApertura(new Date());

  readonly camposEntidad = computed<SolicitudeInfoField[]>(() => {
    const delEnteRector = this.flujo() === 'dgpp';
    return [
      // Sin valor, la tarjeta pone la fecha de apertura con el año completo (diseño de la DGPP).
      { label: 'Fecha', value: delEnteRector ? '' : this.fechaApertura },
      delEnteRector || this.rol() === 'evaluator'
        ? { label: 'Ente rector', value: ENTE_RECTOR }
        : { label: 'Unidad ejecutora', value: UNIDAD_EJECUTORA },
    ];
  });

  // ── Registros agregados ──────────────────────────────────────────
  readonly registros = signal<RegistroClasificador[]>([]);
  private correlativo = 0;

  readonly saveDisabled = computed(
    // En la modificación de la DGPP, además: si se asigna a más entidades, tiene que haber alguna.
    () => this.registros().length === 0 || (this.modificaDgpp() && this.masEntidadesModificacion() && this.entidadesModificadas().length === 0),
  );

  // ── Estado del documento (nodo de Figma 1232:139248) ───────────────
  // Nuevo → «Grabar» (modal) → Elaborado (solo lectura: Eliminar, Editar, Verificar y enviar). «Editar» vuelve a
  // la edición con los registros. El N°, «Elaborado por» y la fecha viven en memoria; la solicitud se guarda en el navegador (`ClasificadorSolicitudesService`) para las bandejas.
  readonly elaborado = signal(false);
  readonly enEdicion = signal(false);
  readonly numeroDocumento = signal('');
  readonly elaboradoPor = signal('');
  readonly fechaElaboracion = signal('');
  /** Estado guardado del documento; `null` mientras no se graba. */
  readonly estado = signal<EstadoSolicitudClasificador | null>(null);
  /** Lo que cada rol hizo con la solicitud («Verificado por», «Revisado por»…). */
  readonly acciones = signal<AccionFlujo[]>([]);
  /** Ya salió de Borradores: queda en solo lectura, sin las acciones de quien la elaboró. */
  readonly enviada = computed(() => !!this.estado() && this.estado() !== 'Elaborado' && this.estado() !== 'Eliminado');
  /** La solicitud elaborada se eliminó: queda en pantalla, de solo lectura y con el estado «Eliminado». */
  readonly eliminado = computed(() => this.estado() === 'Eliminado');

  private readonly permisos = inject(PermissionService);
  /** Con qué rol se mira la solicitud; cualquier otro perfil la ve como quien la crea. */
  readonly rol = computed(() => {
    const rol = this.permisos.currentRole();
    return rol === 'reviewer' || rol === 'evaluator' || rol === 'approver' ? rol : 'creator';
  });
  private readonly flujo = computed(() => flujoDe(this.permisos.currentRole(), this.currentUser.user().entidadId));
  private readonly flujoRree = computed(() => this.flujo() === 'rree');
  /** La solicitud espera la acción del rol que la está mirando (recorrido de Relaciones Exteriores). */
  readonly pendienteDeMi = computed(() => this.flujoRree() && !!this.estado() && PENDIENTE_DE[this.rol()] === this.estado());
  readonly etiquetaAccion = computed(() => ({ creator: 'Aprobar', reviewer: 'Revisar', evaluator: 'Validar', approver: 'Aprobar' })[this.rol()]);

  readonly headerState = computed<SolicitudeHeaderState>(() => {
    if (this.rol() !== 'creator') return this.pendienteDeMi() ? 'pending' : 'processed';
    if (!this.elaborado()) return this.enEdicion() ? 'edit' : 'new';
    switch (this.estado()) {
      case 'Eliminado':
        return 'deleted';
      case 'Observado':
        return 'observed';
      case 'Rechazado':
        return 'rejected';
      case 'Aprobado':
        return 'approved';
      default:
        return this.enviada() ? 'verified' : 'elaborated';
    }
  });
  /** «Verificar y enviar» solo se habilita con el documento elaborado. */
  readonly verifyDisabled = computed(() => !this.elaborado());

  /** Solo la solicitud de Creación (por defecto) muestra el aviso y la tarjeta «Ver clasificador programático». */
  readonly esCreacion = esSolicitudDeCreacion(this.route, this.solicitudes);
  /** El aviso de la creación («Apertura…» o «Administración del clasificador») se cierra con la ×. */
  readonly avisoCreacionVisible = signal(true);

  /** La DGPP, como ente rector, verifica sin «enviar»: nadie más atiende todavía sus solicitudes. */
  readonly etiquetaVerificar = computed(() => (this.flujo() === 'dgpp' ? 'Verificar' : 'Verificar y enviar'));

  /**
   * Es la primera solicitud de creación: no hay otra solicitud de clasificador guardada además de esta (que cuenta una
   * vez grabada). Para la DGPP el clasificador ya existe, así que siempre lo administra.
   */
  get esPrimeraCreacion(): boolean {
    return this.flujo() !== 'dgpp' && this.solicitudes.solicitudes().every((s) => s.id === this.solicitudId);
  }
  readonly modalGrabar = signal(false);
  readonly modalVerificar = signal(false);
  readonly modalEliminar = signal(false);
  /** Id de la solicitud guardada en las bandejas; vacío hasta el primer «Grabar». */
  private solicitudId = '';

  // ── Tabla de registros (nodo de Figma 1096:122648) ────────────────
  readonly busquedaRegistros = signal('');
  readonly paginaRegistros = signal(1);
  readonly filasRegistros = signal(10);
  /** Casillas marcadas: solo visuales, no hay acciones sobre la selección. */
  readonly filasMarcadas = signal<string[]>([]);

  /** Filas de la tabla con los códigos que muestra el diseño. */
  readonly filasTabla = computed(() =>
    this.registros().map((r) => ({
      id: r.id,
      categoria: r.categoriaPresupuestaria,
      programa: r.estructura.programa?.['codigo'] ?? '-',
      tipoProducto: tipoDeProducto(!!(r.estructura.producto ?? r.estructura.proyecto), !!r.estructura.proyecto || r.tipoCadena === 'inversion'),
      producto: (r.estructura.producto ?? r.estructura.proyecto)?.['codigo'] ?? '-',
      tipoActividad: tipoDeActividad(r.tipoCadena === 'inversion', r.estructura.actividad['nombre'], r.estructura.actividad['tipo']),
      actividad: r.estructura.actividad['codigo'],
      finalidad: r.finalidad?.['codigo'] ?? '-',
      funcion: codigoFuncional(r.estructura.funcional['funcion']),
      division: codigoFuncional(r.estructura.funcional['division']),
      grupo: codigoFuncional(r.estructura.funcional['grupo']),
      ...(r.entidad && { codClasificador: r.entidad.codigo, subgrupo: r.entidad.subgrupo, area: r.entidad.area, pliego: r.entidad.pliego, unidad: r.entidad.unidad }),
      // En los registros de la DGPP, la vigencia en proceso sigue a lo marcado en «Proceso».
      vigenciaProgramacion: r.modificacion?.programacion ?? (!r.entidad || r.procesos.includes('P') ? 'Si' : 'No'),
      vigenciaGestion: r.modificacion?.gestion ?? (!r.entidad || r.procesos.includes('G') ? 'Si' : 'No'),
      vigenciaEvaluacion: r.entidad ? 'No' : 'Si',
      estado: r.modificacion?.vigente ?? 'Si',
      fechaDesde: r.modificacion ? String(filaDelClasificador(r.id)?.['fechaDesde'] ?? '-') : '-',
      ...(r.nuevo && { nuevo: 'Nuevo' }),
      ...(r.observacion && { observacion: r.observacion }),
    })),
  );
  private readonly filasTablaFiltradas = computed(() => {
    const texto = this.busquedaRegistros().trim().toLowerCase();
    if (!texto) return this.filasTabla();
    return this.filasTabla().filter((f) => Object.values(f).some((v) => !!v?.toLowerCase().includes(texto)));
  });
  readonly totalRegistros = computed(() => this.filasTablaFiltradas().length);
  readonly totalPaginasRegistros = computed(() => Math.max(1, Math.ceil(this.totalRegistros() / this.filasRegistros())));
  readonly filasTablaPagina = computed(() => {
    const desde = (this.paginaRegistros() - 1) * this.filasRegistros();
    return this.filasTablaFiltradas().slice(desde, desde + this.filasRegistros());
  });
  private readonly filasSeleccionablesPagina = computed(() => this.filasTablaPagina().filter((f) => this.seleccionable(f)));
  readonly todasMarcadas = computed(() => this.filasSeleccionablesPagina().length > 0 && this.filasSeleccionablesPagina().every((f) => this.filasMarcadas().includes(f.id)));
  readonly algunaMarcada = computed(() => this.filasMarcadas().length > 0 && !this.todasMarcadas());

  // ── Observaciones por registro de quien atiende la solicitud ─────────────────────────
  /** El Revisor, el Evaluador o el Aprobador tiene delante una solicitud de creación que le toca atender. */
  readonly puedeRevisar = computed(() => this.rol() !== 'creator' && this.pendienteDeMi());
  /** El aviso del plazo sobre la grilla es para quien atiende la solicitud en el recorrido de Relaciones Exteriores. */
  readonly muestraPlazo = computed(() => this.rol() !== 'creator' && this.flujoRree());
  /** El Evaluador solo observa los registros «Nuevo» (hechos con «Registrar cadena»); el Revisor y el Aprobador, cualquiera. */
  readonly soloRegistrosNuevos = computed(() => this.esCreacion && this.puedeRevisar() && this.rol() === 'evaluator');
  readonly conSeleccion = computed(() => {
    if (this.soloRegistrosNuevos()) return this.registros().some((r) => r.nuevo);
    return !this.elaborado() || this.puedeRevisar();
  });

  seleccionable(fila: { nuevo?: string }): boolean {
    return !this.soloRegistrosNuevos() || !!fila.nuevo;
  }
  readonly hayObservaciones = computed(() => this.registros().some((r) => r.observacion));
  readonly bloqueadaPorObservaciones = computed(() => this.puedeRevisar() && this.hayObservaciones());
  /** Registros sobre los que está abierto el panel de observación; vacío si está cerrado. */
  readonly observando = signal<string[]>([]);
  readonly textoObservacion = signal('');
  readonly observacionExistente = computed(() => this.registros().some((r) => this.observando().includes(r.id) && r.observacion));

  observarMarcados(ids: string[] = this.filasMarcadas()): void {
    this.textoObservacion.set('');
    this.observando.set(ids);
  }

  /** Clic en el ícono de la fila: quien tiene el turno edita; los demás solo leen. */
  abrirObservacion(id: string): void {
    this.textoObservacion.set(this.registros().find((r) => r.id === id)?.observacion ?? '');
    this.observando.set([id]);
  }

  cerrarObservacion(): void {
    this.observando.set([]);
    this.textoObservacion.set('');
  }

  guardarObservacion(): void {
    const texto = this.textoObservacion().trim();
    if (texto) this.anotarObservacion(texto);
  }

  quitarObservacion(): void {
    this.anotarObservacion(undefined);
  }

  private anotarObservacion(observacion: string | undefined): void {
    if (!this.puedeRevisar()) return;
    const ids = this.observando();
    this.registros.update((registros) => registros.map((r) => (ids.includes(r.id) ? { ...r, observacion } : r)));
    this.guardarRegistros();
    this.filasMarcadas.set([]);
    this.cerrarObservacion();
  }

  private guardarRegistros(): void {
    const solicitud = this.solicitudes.buscar(this.solicitudId);
    if (solicitud) this.solicitudes.guardar({ ...solicitud, registros: this.registros() });
  }

  /** CSV de los registros marcados o, sin marcas, de todos. */
  descargarRegistros(marcados: string[] = this.filasMarcadas()): void {
    const filas = this.filasTabla().filter((f) => marcados.length === 0 || marcados.includes(f.id));
    descargarRegistrosCsv(
      `clasificador-programatico-${this.numeroDocumento()}`,
      ['Categ. pres.', 'Programa', 'Tipo Prod / Proy', 'Prod / Proy', 'Tipo Act / AI / Obr', 'Act / AI / Obr', 'Finalidad', 'Función', 'Div_F', 'Grp_F', 'Programación', 'Gestión', 'Evaluación', 'Estado', 'Fecha desde', 'Observación'],
      filas.map((f) => [f.categoria, f.programa, f.tipoProducto, f.producto, f.tipoActividad, f.actividad, f.finalidad, f.funcion, f.division, f.grupo, f.vigenciaProgramacion, f.vigenciaGestion, f.vigenciaEvaluacion, f.estado, f.fechaDesde, f.observacion ?? '']),
    );
  }

  // Detalle de un registro (Figma «Detalle de registro de clasificador»): reemplaza la solicitud sin salir de la página,
  // así los registros agregados siguen en memoria al volver.
  readonly registroDetalle = signal<RegistroClasificador | null>(null);

  abrirDetalleRegistro(id: string): void {
    this.registroDetalle.set(this.registros().find((r) => r.id === id) ?? null);
  }

  cerrarDetalleRegistro(): void {
    this.registroDetalle.set(null);
  }

  buscarRegistros(texto: string): void {
    this.busquedaRegistros.set(texto);
    this.paginaRegistros.set(1);
  }

  cambiarPaginaRegistros(delta: number): void {
    this.paginaRegistros.update((p) => Math.min(this.totalPaginasRegistros(), Math.max(1, p + delta)));
  }

  cambiarFilasRegistros(filas: number): void {
    this.filasRegistros.set(filas);
    this.paginaRegistros.set(1);
  }

  marcarTodas(marcar: boolean): void {
    this.filasMarcadas.set(marcar ? this.filasSeleccionablesPagina().map((f) => f.id) : []);
  }

  /** Quita de inmediato los registros marcados (solo antes de elaborar el documento); sus cadenas quedan libres para agregarse de nuevo. */
  borrarRegistrosMarcados(): void {
    const marcados = this.filasMarcadas();
    this.registros.update((registros) => registros.filter((r) => !marcados.includes(r.id)));
    this.filasMarcadas.set([]);
    if (this.registros().length === 0) this.busquedaRegistros.set('');
    this.paginaRegistros.update((p) => Math.min(p, this.totalPaginasRegistros()));
  }

  marcarFila(id: string, marcar: boolean): void {
    this.filasMarcadas.update((m) => (marcar ? [...m.filter((x) => x !== id), id] : m.filter((x) => x !== id)));
  }

  // ── Panel «Registro de clasificador» ──────────────────────────────
  readonly agregando = signal(false);
  readonly procesos = PROCESOS_CLASIFICADOR;
  readonly categorias = CATEGORIAS_PRESUPUESTARIAS;

  readonly procesosMarcados = signal<string[]>([]);
  readonly categoria = signal('');

  // «Criterio» (solo APNOP, Figma 1798:192283): «Seleccionar cadenas» por defecto; «Registrar cadena» y «Desde cadenas
  // predeterminadas» quedan marcados sin cambiar el contenido hasta tener su diseño.
  readonly opcionesCriterio: RadioOption[] = [
    { label: 'Seleccionar cadenas', value: 'buscar' },
    { label: 'Registrar cadena', value: 'registrar' },
    { label: 'Desde cadenas predeterminadas', value: 'predeterminadas' },
  ];
  /** La DGPP ve «Seleccionar cadena» en singular: con APNOP elige una sola. */
  readonly opcionesCriterioDgpp: RadioOption[] = this.opcionesCriterio.map((o) => (o.value === 'buscar' ? { ...o, label: 'Seleccionar cadena' } : o));
  readonly columnasInstitucionales = ['Cod. clasificador', 'Subgrupo', 'Área', 'Entidad / Pliego', 'Unidad ejecutora'];
  readonly criterio = signal('buscar');
  /** APNOP con el criterio «Registrar cadena» (Figma 2579:118816): muestra «Registrar cadena» en lugar de «Seleccionar cadenas». */
  readonly registrandoCadena = computed(() => this.categoria() === 'APNOP' && this.criterio() === 'registrar');
  /** Interruptor «¿Seleccionar finalidad?» de «Registrar cadena»: al apagarlo se descarta la finalidad elegida. */
  readonly registrarFinalidad = signal(false);
  /** APNOP con el criterio «Desde cadenas predeterminadas»: actividad predeterminada y finalidad (siempre) más el funcional que se asigna solo. */
  readonly predeterminando = computed(() => this.categoria() === 'APNOP' && this.criterio() === 'predeterminadas');
  /** Lo elegido en «Registrar cadena» con los paneles «Seleccionar actividad», «finalidad» y «clasificador funcional». */
  readonly actividadRegistro = signal<ItemEstructura | null>(null);
  readonly finalidadRegistro = signal<ItemEstructura | null>(null);
  readonly funcionalRegistro = signal<ItemEstructura | null>(null);
  /** Panel de selección abierto de «Registrar cadena»; `null` con todos cerrados. */
  readonly panelRegistro = signal<'actividad' | 'finalidad' | 'funcional' | null>(null);

  readonly columnasCodigoNombre: ColumnaSeleccion[] = [
    { key: 'codigo', label: 'Código' },
    { key: 'nombre', label: 'Nombre' },
  ];
  readonly columnasFuncionalRegistro: ColumnaSeleccion[] = COLUMNAS_FUNCIONAL;
  readonly actividadesRegistro = ACTIVIDADES_REGISTRO;
  readonly actividadesPredeterminadas = ACTIVIDADES_PREDETERMINADAS;
  readonly finalidadesPredeterminadas = FINALIDADES_PREDETERMINADAS;
  readonly finalidadesRegistro = FINALIDADES_REGISTRO;
  readonly funcionalesRegistro = FUNCIONALES_REGISTRO;

  // «Buscar cadena»: panel «Seleccionar cadena» (nodos de Figma 2009:315630 y 1865:311851), con PP, AC y APNOP. Aceptar lo
  // cierra y deja las cadenas marcadas en una tabla dentro del bloque (nodo de Figma 1769:174293).
  readonly cadenasBuscar = CADENAS_TODAS;
  readonly cadenaAbierta = signal(false);
  readonly cadenasElegidas = signal<CadenaProgramatica[]>([]);
  // Filas marcadas de la tabla de cadenas elegidas: con alguna, la lupa y Aceptar se desactivan y Borrar las quita.
  readonly cadenasMarcadas = signal<string[]>([]);
  readonly hayCadenasMarcadas = computed(() => this.cadenasMarcadas().length > 0);

  /** Aceptar en el panel suma las cadenas marcadas a las ya elegidas (el panel abre sin marcas), sin repetir. */
  elegirCadenas(cadenas: CadenaProgramatica[]): void {
    const yaElegidas = new Set(this.cadenasElegidas().map((c) => c.id));
    this.cadenasElegidas.update((actuales) => [...actuales, ...cadenas.filter((c) => !yaElegidas.has(c.id))]);
    this.cadenasMarcadas.set([]);
    this.cadenaAbierta.set(false);
  }

  borrarCadenasMarcadas(): void {
    const marcadas = this.cadenasMarcadas();
    this.cadenasElegidas.update((cadenas) => cadenas.filter((c) => !marcadas.includes(c.id)));
    this.cadenasMarcadas.set([]);
  }

  /** Título del bloque de la lupa: «Seleccionar cadena» en PP y AC, y «Seleccionar cadenas» en APNOP. */
  readonly tituloCadenas = computed(() => (this.categoria() === 'APNOP' ? 'Seleccionar cadenas' : 'Seleccionar cadena'));

  /** PP, AC y APNOP eligen su estructura con «Seleccionar cadena». */
  usaCadenas(): boolean {
    return this.categoria() === 'PP' || this.categoria() === 'AC' || this.categoria() === 'APNOP';
  }

  abrirCadenas(): void {
    if (this.usaCadenas() && !this.hayCadenasMarcadas()) this.cadenaAbierta.set(true);
  }

  /** «Estructura programática» y «Vigencia» aparecen cuando ya hay proceso y categoría. */
  readonly mostrarEstructura = computed(() => this.procesosMarcados().length > 0 && !!this.categoria());

  // «Estructura programática»: un campo por catálogo, elegido en el side-nav de selección.
  // Los campos dependen de la categoría: PP pide Programa → Producto/Proyecto → Actividad (cada lupa se habilita al
  // elegir el anterior); AC y APNOP piden Proyecto y Actividad, con las dos lupas activas. El clasificador funcional
  // no se busca: se asigna solo con la actividad elegida.
  readonly camposEstructura = computed(() =>
    (CAMPOS_POR_CATEGORIA[this.categoria()] ?? []).map((campo) => CAMPOS_ESTRUCTURA.find((c) => c.campo === campo)!),
  );
  readonly columnasFuncional = COLUMNAS_FUNCIONAL;
  readonly seleccion = signal<Record<CampoEstructura, ItemEstructura | null>>(this.seleccionVacia());
  readonly esMaestro = computed(() => this.seleccion().actividad?.['tipo'] === TIPO_MAESTRO);
  readonly funcionalManual = signal<ItemEstructura | null>(null);

  // «Sustento del registro»: solo con una actividad Maestro. Comentario (hasta 200) y adjunto PDF, ambos opcionales.
  readonly comentarioSustento = signal('');
  readonly archivoSustento = signal<UploadedFileInfo | null>(null);
  readonly panelSustentoAbierto = signal(false);

  /**
   * Clasificador funcional asignado: el del Proyecto elegido (apenas se elige, Figma 1274:162180; en AC y APNOP,
   * Figma 1315:114230) o, con un Producto, el de la actividad elegida.
   */
  readonly funcionalAsignado = computed<ItemEstructura | null>(() => {
    // Con una actividad Maestro (APNOP) el funcional no se asigna: se elige a mano con su lupa (Figma: captura del formulario).
    if (this.esMaestro()) return this.funcionalManual();
    const sel = this.seleccion();
    const origen = sel.proyecto ?? (sel.producto?.['tipo'] === 'Proyecto' ? sel.producto : sel.actividad);
    return FUNCIONALES.find((f) => f.id === origen?.['funcionalId']) ?? null;
  });
  readonly campoAbierto = signal<CampoBusqueda | null>(null);
  readonly busqueda = signal('');
  readonly tempSeleccionId = signal<string | null>(null);
  readonly hayFilaElegida = computed(() => !!this.tempSeleccionId());

  readonly configCampoAbierto = computed(() =>
    this.campoAbierto() === 'funcional' ? CAMPO_FUNCIONAL : (CAMPOS_ESTRUCTURA.find((c) => c.campo === this.campoAbierto()) ?? null),
  );
  /** En la actividad de PP la grilla suma los datos del clasificador funcional asociado (Figma 1274:158317). */
  private readonly columnasFuncionalesActividad = COLUMNAS_FUNCIONAL.map((c) => ({ ...c, widthClass: 'w-[200px]' }));
  /**
   * Las columnas funcionales aparecen en la actividad de PP y en Producto/Proyecto con el Tipo «Proyecto» aplicado
   * (Figma 1274:161392). Los desplegables correspondientes del panel siguen el Tipo marcado en el borrador.
   */
  readonly mostrarFuncionales = computed(
    () => this.actividadPP() || (this.actividadApnop() && this.chipsFiltros().length > 0 && this.filtros().tipo !== TIPO_MAESTRO) || this.campoAbierto() === 'proyecto' || (this.campoAbierto() === 'producto' && this.filtros().tipo === 'Proyecto'),
  );
  readonly filtrosFuncionalesVisibles = computed(
    () => this.actividadPP() || (this.actividadApnop() && this.filtrosBorrador().tipo !== TIPO_MAESTRO) || (this.campoAbierto() === 'producto' && this.filtrosBorrador().tipo === 'Proyecto'),
  );
  readonly columnasBusqueda = computed<{ key: string; label: string; widthClass?: string }[]>(() => {
    const columnas = this.configCampoAbierto()?.columnas ?? [];
    return this.mostrarFuncionales() ? [...columnas, ...this.columnasFuncionalesActividad] : columnas;
  });

  // Filtros de la búsqueda (panel «Filtros» de `siaf-side-panel`). Se editan en un borrador y recién «Aplicar» los pasa
  // a la grilla. Producto/Proyecto (PP): Tipo, Código y Nombre. Actividad (PP, nodo de Figma 1311:108206): abre con el
  // panel visible y el Tipo fijo en «Actividad predeterminada» (solo se puede elegir una actividad); además filtra por
  // Función, División y Grupo del clasificador funcional asociado.
  private readonly opcionesTipoProducto: RadioOption[] = [
    { label: 'Producto predeterminado', value: 'Producto' },
    { label: 'Proyecto', value: 'Proyecto' },
  ];
  private readonly opcionesTipoActividad: RadioOption[] = [{ label: 'Actividad predeterminada', value: 'Actividad' }];
  private readonly opcionesTipoApnop: RadioOption[] = [
    { label: 'Actividad predeterminada', value: 'Actividad' },
    { label: 'Actividad (Maestro)', value: TIPO_MAESTRO },
  ];
  private readonly opcionesTipoInversion: RadioOption[] = [
    { label: 'Acción Inversión', value: 'Acción inversión' },
    { label: 'Obra', value: 'Obra' },
  ];
  readonly modoActividad = signal<ModoActividad>('ninguno');
  readonly actividadPP = computed(() => this.modoActividad() === 'predeterminada');
  readonly actividadInversion = computed(() => this.modoActividad() === 'inversion');
  readonly actividadApnop = computed(() => this.modoActividad() === 'apnop');
  readonly opcionesTipo = computed(() =>
    this.actividadPP()
      ? this.opcionesTipoActividad
      : this.actividadInversion()
        ? this.opcionesTipoInversion
        : this.actividadApnop()
          ? this.opcionesTipoApnop
          : this.opcionesTipoProducto,
  );
  /** En PP el panel dice «Seleccionar tipo» (Figma 1274:163749); en AC y APNOP, «Tipo» (Figma 1315:115224). */
  readonly etiquetaTipo = computed(() => (this.actividadInversion() && this.categoria() === 'PP' ? 'Seleccionar tipo' : 'Tipo'));
  readonly paginacionSuperior = computed(() => this.actividadInversion() || this.actividadApnop() || !!this.configCampoAbierto()?.paginacionSuperior);
  readonly tituloBusqueda = computed(() => {
    if (this.actividadPP()) return 'Seleccionar actividad predeterminada';
    // APNOP: «Seleccionar actividad» al abrir y la versión larga una vez aplicado un filtro (los dos nodos de Figma).
    if (this.actividadApnop()) return this.chipsFiltros().length > 0 ? 'Seleccionar actividad/acción inversión/ obra' : 'Seleccionar actividad';
    if (this.actividadInversion()) return this.categoria() === 'PP' ? 'Seleccionar actividad/acción inversión/ obra' : 'Seleccionar acción inversión/obra';
    return this.configCampoAbierto()?.tituloSeleccion ?? '';
  });
  /** Catálogo de la búsqueda abierta; en actividad, solo los tipos que corresponden al modo. */
  private readonly catalogoBusqueda = computed<ItemEstructura[]>(() => {
    const catalogo = this.configCampoAbierto()?.catalogo ?? [];
    if (this.campoAbierto() !== 'actividad') return catalogo;
    const tipos = this.actividadInversion() ? ['Acción inversión', 'Obra'] : this.actividadApnop() ? ['Actividad', 'Actividad (Maestro)'] : ['Actividad'];
    return catalogo.filter((i) => tipos.includes(i['tipo']));
  });
  readonly filtrosAbiertos = signal(false);
  readonly filtros = signal<FiltrosBusqueda>({ ...SIN_FILTROS });
  readonly filtrosBorrador = signal<FiltrosBusqueda>({ ...FILTROS_PRODUCTO });
  readonly hayFiltrosAvanzados = computed(() => this.actividadPP() || this.actividadInversion() || this.actividadApnop() || !!this.configCampoAbierto()?.filtrosAvanzados);
  readonly navFiltrosVisible = computed(() => this.hayFiltrosAvanzados() && this.filtrosAbiertos());
  /** «Aplicar» se habilita cuando el borrador difiere de lo ya aplicado. */
  readonly borradorCambiado = computed(() => JSON.stringify(this.filtrosBorrador()) !== JSON.stringify(this.filtros()));
  readonly chipsFiltros = computed(() => {
    const f = this.filtros();
    return [
      f.tipo && (this.opcionesTipo().find((o) => o.value === f.tipo)?.label ?? f.tipo),
      f.codigo,
      f.nombre,
      f.funcion,
      f.division,
      f.grupo,
    ].filter(Boolean) as string[];
  });
  /** Los mismos chips con su clave, para quitar uno solo (✕, solo en APNOP). */
  readonly chipsFiltrosItems = computed(() => {
    const f = this.filtros();
    const etiquetaTipo = this.opcionesTipo().find((o) => o.value === f.tipo)?.label ?? f.tipo;
    const items: { clave: keyof FiltrosBusqueda; texto: string }[] = [
      { clave: 'tipo', texto: etiquetaTipo },
      { clave: 'codigo', texto: f.codigo },
      { clave: 'nombre', texto: f.nombre },
      { clave: 'funcion', texto: f.funcion },
      { clave: 'division', texto: f.division },
      { clave: 'grupo', texto: f.grupo },
    ];
    return items.filter((i) => !!i.texto);
  });

  /** «Borrar filtros»: con el Tipo fijo de actividad solo cuenta lo demás, que es lo que se puede quitar. */
  readonly puedeBorrarFiltros = computed(() => {
    const f = this.filtros();
    const extra = f.codigo || f.nombre || f.funcion || f.division || f.grupo;
    // En la actividad de PP el botón se muestra siempre (Figma 1274:158317); solo quita lo extra.
    return this.actividadPP() ? true : !!(f.tipo || extra);
  });
  /** Opciones de los desplegables: las del catálogo, del tipo elegido en el borrador. */
  readonly opcionesCodigo = computed(() => this.valoresDeColumna((i) => i['codigo']));
  readonly opcionesNombre = computed(() => this.valoresDeColumna((i) => i['nombre']));
  readonly opcionesFuncion = computed(() => this.valoresDeColumna((i) => this.datoFuncional(i, 'funcion')));
  readonly opcionesDivision = computed(() => this.valoresDeColumna((i) => this.datoFuncional(i, 'division')));
  readonly opcionesGrupo = computed(() => this.valoresDeColumna((i) => this.datoFuncional(i, 'grupo')));

  // Paginación de la ventana de selección (en memoria).
  readonly pagina = signal(1);
  readonly filasPorPagina = signal(10);
  private readonly filasFiltradas = computed<ItemEstructura[]>(() => {
    const catalogo = this.catalogoBusqueda();
    const f = this.filtros();
    const texto = this.busqueda().trim().toLowerCase();
    const filtrado = catalogo.filter(
      (i) =>
        (!f.tipo || i['tipo'] === f.tipo) &&
        (!f.codigo || i['codigo'] === f.codigo) &&
        (!f.nombre || i['nombre'] === f.nombre) &&
        (!f.funcion || this.datoFuncional(i, 'funcion') === f.funcion) &&
        (!f.division || this.datoFuncional(i, 'division') === f.division) &&
        (!f.grupo || this.datoFuncional(i, 'grupo') === f.grupo),
    );
    if (!texto) return filtrado;
    const claves = this.columnasBusqueda().map((c) => c.key);
    return filtrado.filter((i) => claves.some((clave) => [this.textoDeColumna(i, clave), this.conPunto(this.textoDeColumna(i, clave))].some((v) => v.toLowerCase().includes(texto))));
  });
  readonly totalFilas = computed(() => this.filasFiltradas().length);
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.totalFilas() / this.filasPorPagina())));
  readonly filasBusqueda = computed<ItemEstructura[]>(() => {
    const desde = (this.pagina() - 1) * this.filasPorPagina();
    const pagina = this.filasFiltradas().slice(desde, desde + this.filasPorPagina());
    if (!this.mostrarFuncionales()) return pagina;
    return pagina.map((i) => ({
      ...i,
      funcion: this.datoFuncional(i, 'funcion'),
      division: this.datoFuncional(i, 'division'),
      grupo: this.datoFuncional(i, 'grupo'),
    }));
  });

  // «Vigencia»: solo lectura (Estado «Sí»; las fechas las asigna el sistema al aceptarse la solicitud).
  readonly opcionesEstado: RadioOption[] = [
    { label: 'Sí', value: 'si' },
    { label: 'No', value: 'no' },
  ];

  /**
   * PP pide al menos una cadena elegida. AC y APNOP aceptan una actividad predeterminada sola (sin proyecto, Figma
   * 1315:115224 y captura de la solicitud con la actividad elegida) o un proyecto con su acción de inversión u obra.
   */
  // ── «Identificar entidad» (DGPP): antes de asignar la cadena se elige para qué entidad es el registro ──
  readonly identificaEntidad = computed(() => this.esCreacion && this.flujo() === 'dgpp');
  readonly entidad = signal<EntidadClasificada | null>(null);
  readonly panelEntidadAbierto = signal(false);
  readonly camposDeEntidad = computed(() => {
    const entidad = this.entidad();
    return entidad
      ? [
          { label: 'Entidad / Pliego', value: `${entidad.pliegoCodigo}. ${entidad.pliego}` },
          { label: 'Unidad ejecutora', value: `${entidad.codigo}. ${entidad.unidad}` },
        ]
      : [];
  });

  elegirEntidad(elegidas: EntidadClasificada[]): void {
    this.entidad.set(elegidas[0]);
    this.panelEntidadAbierto.set(false);
  }

  // ── Modificación de la DGPP ──────────────────────────────────────
  // `registros` guarda primero el registro elegido y después uno por cada entidad adicional, con su entidad.
  readonly modificaDgpp = computed(() => !this.esCreacion && this.flujo() === 'dgpp');
  readonly registroPrincipal = computed(() => this.registros().slice(0, 1));
  readonly entidadesModificadas = computed(() => (this.modificaDgpp() ? this.registros().slice(1) : []));
  /** Las preguntas sobre más entidades se habilitan cuando hay un cambio. */
  readonly huboCambio = computed(() => this.registroPrincipal().some(fueEditado));
  private readonly quiereMasEntidades = signal(false);
  readonly masEntidadesModificacion = computed(() => this.huboCambio() && (this.quiereMasEntidades() || this.entidadesModificadas().length > 0));

  cambiarPrincipal(registros: RegistroClasificador[]): void {
    const principal = registros[0];
    if (!principal) {
      this.quiereMasEntidades.set(false);
      this.registros.set([]);
      return;
    }
    this.registros.set([{ ...principal, entidad: this.entidad() ?? undefined }, ...this.entidadesModificadas()]);
  }

  elegirMasEntidadesModificacion(valor: string): void {
    this.quiereMasEntidades.set(valor === 'si');
    if (valor !== 'si') this.registros.set(this.registroPrincipal());
  }

  /** Cada entidad nueva empieza con los valores del registro principal. */
  private agregarEntidadesAlRegistro(elegidas: EntidadClasificada[]): void {
    const principal = this.registroPrincipal()[0];
    if (!principal?.modificacion) return;
    const fila = principal.id;
    this.registros.update((actuales) => [
      ...actuales,
      ...elegidas.map((entidad) => ({ ...principal, id: `${fila}|${entidad.id}`, entidad, modificacion: { ...principal.modificacion! } })),
    ]);
  }

  cambiarVigenciaDeEntidad({ id, campo, valor }: CambioDeVigencia): void {
    const registro = this.registros().find((r) => r.id === id);
    if (!registro?.modificacion || registro.modificacion[campo] === valor) return;
    this.registros.update((actuales) => actuales.map((r) => (r.id === id ? { ...r, modificacion: { ...r.modificacion!, [campo]: valor } } : r)));
    this.avisarCambio();
  }

  quitarEntidadesModificadas(ids: string[]): void {
    this.registros.update((actuales) => actuales.filter((r) => !ids.includes(r.id)));
  }

  // ── Una cadena para varias entidades (DGPP con APNOP y «Seleccionar cadena») ──
  readonly cadenaUnica = computed(
    () => this.identificaEntidad() && (['PP', 'AC'].includes(this.categoria()) || (this.categoria() === 'APNOP' && this.criterio() === 'buscar')),
  );
  readonly opcionesMasEntidades: RadioOption[] = [{ label: 'Sí', value: 'si' }, { label: 'No', value: 'no' }];
  readonly masEntidades = signal(false);
  readonly entidadesExtra = signal<EntidadClasificada[]>([]);
  readonly panelMasEntidadesAbierto = signal(false);
  readonly detalleCadenaAbierto = signal(false);
  /** La primera entidad y las ya agregadas no se vuelven a ofrecer. */
  readonly entidadesExcluidas = computed(() => [this.entidad()?.id ?? '', ...this.entidadesExtra().map((e) => e.id), ...this.entidadesModificadas().map((r) => r.entidad?.id ?? '')]);

  camposDeCadena(cadena: CadenaProgramatica): { label: string; value: string }[] {
    return [
      { label: 'Actividad', value: cadena.actividad.codigo },
      { label: 'Función', value: cadena.funcion.codigo },
      { label: 'División funcional', value: cadena.division.codigo },
      { label: 'Grupo funcional', value: cadena.grupo.codigo },
    ];
  }

  detalleDeCadena(cadena: CadenaProgramatica): { etiqueta: string; valor: string }[] {
    return [
      { etiqueta: 'Categoría presupuestaria', valor: `${cadena.categoria} - ${NOMBRE_CATEGORIA[cadena.categoria]}` },
      ...(cadena.programa ? [{ etiqueta: 'Programa presupuestal', valor: codigoNombre(cadena.programa) }] : []),
      ...(cadena.producto ? [{ etiqueta: cadena.tipo === 'inversion' ? 'Inversión' : cadena.categoria === 'PP' ? 'Producto' : 'Proyecto', valor: codigoNombre(cadena.producto) }] : []),
      { etiqueta: cadena.tipo === 'inversion' ? 'AI / Obra' : 'Actividad', valor: codigoNombre(cadena.actividad) },
      { etiqueta: 'Función', valor: codigoNombre(cadena.funcion) },
      { etiqueta: 'División funcional', valor: codigoNombre(cadena.division) },
      { etiqueta: 'Grupo funcional', valor: codigoNombre(cadena.grupo) },
    ];
  }

  /** La ✕ de la tarjeta la quita; el resto de la tarjeta abre su detalle. */
  abrirDetalleCadena(evento: Event): void {
    if (!(evento.target as HTMLElement).closest('button')) this.detalleCadenaAbierto.set(true);
  }

  agregarEntidades(elegidas: EntidadClasificada[]): void {
    if (this.modificaDgpp()) {
      this.agregarEntidadesAlRegistro(elegidas);
      this.panelMasEntidadesAbierto.set(false);
      return;
    }
    this.entidadesExtra.update((actuales) => [...actuales, ...elegidas]);
    this.panelMasEntidadesAbierto.set(false);
  }

  quitarEntidades(ids: string[]): void {
    this.entidadesExtra.update((actuales) => actuales.filter((e) => !ids.includes(e.id)));
  }

  /** Sin entidad, lo que se completó para ella no vale. */
  quitarEntidad(): void {
    if (this.modificaDgpp()) {
      this.entidad.set(null);
      this.quiereMasEntidades.set(false);
      this.registros.set([]);
      return;
    }
    this.abrirPanel();
  }

  readonly puedeAceptar = computed(() => {
    if (!this.mostrarEstructura() || (this.identificaEntidad() && !this.entidad())) return false;
    // «Registrar cadena» (APNOP, Figma 2579:119182): pide actividad y clasificador funcional, y la finalidad si el interruptor está encendido.
    if (this.predeterminando()) return !!this.actividadRegistro() && !!this.finalidadRegistro() && !!this.funcionalRegistro();
    if (this.registrandoCadena()) {
      return !!this.actividadRegistro() && !!this.funcionalRegistro() && (!this.registrarFinalidad() || !!this.finalidadRegistro());
    }
    // PP, AC y APNOP: se activa con al menos una cadena elegida (Figma 1769:174293).
    if (this.cadenaUnica()) return this.cadenasElegidas().length === 1 && (!this.masEntidades() || this.entidadesExtra().length > 0);
    if (this.usaCadenas()) return this.cadenasElegidas().length > 0 && !this.hayCadenasMarcadas();
    const sel = this.seleccion();
    if (this.esMaestro() && !this.funcionalManual()) return false;
    return !!sel.actividad && (!!sel.proyecto || sel.actividad['tipo'].startsWith('Actividad'));
  });

  // ── Aviso ──────────────────────────────────────────────────────────
  readonly avisoAbierto = signal(false);
  readonly aviso = signal<SnackbarVariant>('record-done');

  estaMarcado(codigo: string): boolean {
    return this.procesosMarcados().includes(codigo);
  }

  marcarProceso(codigo: string, marcado: boolean): void {
    this.procesosMarcados.update((actuales) =>
      marcado ? [...actuales.filter((c) => c !== codigo), codigo] : actuales.filter((c) => c !== codigo),
    );
  }

  /** Categoría a la que el usuario quiere pasar y que espera su confirmación en el modal; `null` sin modal. */
  readonly categoriaPendiente = signal<string | null>(null);
  /** Cambia al cancelar el modal para que el desplegable de categoría vuelva a mostrar la categoría vigente. */
  readonly claveCategoria = signal(0);

  /** Hay algo elegido en el formulario (cadenas, actividad, finalidad o funcional, o la estructura de los otros flujos); los procesos marcados no cuentan. */
  readonly hayDatosIngresados = computed(
    () =>
      this.cadenasElegidas().length > 0 ||
      !!this.actividadRegistro() ||
      !!this.finalidadRegistro() ||
      !!this.funcionalRegistro() ||
      !!this.funcionalManual() ||
      Object.values(this.seleccion()).some(Boolean),
  );

  /** Cambiar de categoría con datos ingresados pide confirmación (se perderían); sin datos, el cambio es directo. */
  pedirCambioCategoria(nueva: string): void {
    if (nueva === this.categoria()) return;
    if (this.categoria() && this.hayDatosIngresados()) this.categoriaPendiente.set(nueva);
    else this.cambiarCategoria(nueva);
  }

  confirmarCambioCategoria(): void {
    const nueva = this.categoriaPendiente();
    this.categoriaPendiente.set(null);
    if (nueva) this.cambiarCategoria(nueva);
  }

  cancelarCambioCategoria(): void {
    this.categoriaPendiente.set(null);
    this.claveCategoria.update((n) => n + 1);
  }

  cambiarCategoria(categoria: string): void {
    if (categoria === this.categoria()) return;
    this.categoria.set(categoria);
    this.criterio.set('buscar');
    this.masEntidades.set(false);
    this.entidadesExtra.set([]);
    this.cadenasElegidas.set([]);
    this.cadenasMarcadas.set([]);
    this.seleccion.set(this.seleccionVacia());
    this.reiniciarMaestro();
    this.reiniciarRegistroCadena();
  }

  /** Vacía lo elegido en «Registrar cadena»: actividad, finalidad (con su interruptor) y clasificador funcional. */
  private reiniciarRegistroCadena(): void {
    this.registrarFinalidad.set(false);
    this.actividadRegistro.set(null);
    this.finalidadRegistro.set(null);
    this.funcionalRegistro.set(null);
    this.panelRegistro.set(null);
  }

  /** Vacía lo que depende de una actividad Maestro: funcional elegido a mano y sustento. */
  private reiniciarMaestro(): void {
    this.funcionalManual.set(null);
    this.comentarioSustento.set('');
    this.archivoSustento.set(null);
  }

  /** La lupa de un campo se apaga con su selección hecha y, en PP, mientras falte elegir el campo anterior. */
  lupaDeshabilitada(campo: CampoEstructura): boolean {
    if (this.seleccion()[campo]) return true;
    // AC y APNOP: con una actividad predeterminada elegida no hay proyecto (es una u otra vía).
    if (this.categoria() !== 'PP') return campo === 'proyecto' && !!this.seleccion().actividad?.['tipo'].startsWith('Actividad');
    const campos = this.camposEstructura();
    const indice = campos.findIndex((c) => c.campo === campo);
    return indice > 0 && !this.seleccion()[campos[indice - 1].campo];
  }

  /** Código y nombre concatenados, como se muestran: «02. Relaciones exteriores». */
  readonly conPunto = (valor: string | undefined) => conPuntoTrasCodigo(valor ?? '');

  /** Campos de la card del clasificador funcional asignado. */
  camposCardFuncional(item: ItemEstructura): SummaryCardField[] {
    return COLUMNAS_FUNCIONAL.map((c) => ({ label: c.label, value: conPuntoTrasCodigo(item[c.key]).toUpperCase() }));
  }

  abrirPanel(): void {
    this.entidad.set(null);
    this.masEntidades.set(false);
    this.entidadesExtra.set([]);
    this.procesosMarcados.set([]);
    this.categoria.set('');
    this.criterio.set('buscar');
    this.cadenasElegidas.set([]);
    this.cadenasMarcadas.set([]);
    this.seleccion.set(this.seleccionVacia());
    this.reiniciarMaestro();
    this.reiniciarRegistroCadena();
    this.agregando.set(true);
  }

  cerrarPanel(): void {
    this.agregando.set(false);
  }

  abrirBusqueda(campo: CampoBusqueda): void {
    this.busqueda.set('');
    this.pagina.set(1);
    // En PP, la actividad se busca distinto según el ítem elegido en Producto/Proyecto.
    const eligioProyecto = this.seleccion().producto?.['tipo'] === 'Proyecto';
    // PP: según el ítem de Producto/Proyecto. AC y APNOP: según haya o no un proyecto elegido (Figma 1315:115224, y la
    // actividad predeterminada si se busca sin proyecto).
    const hayProyecto = this.categoria() === 'PP' ? eligioProyecto : !!this.seleccion().proyecto;
    const modo: ModoActividad =
      campo !== 'actividad' ? 'ninguno' : hayProyecto ? 'inversion' : this.categoria() === 'APNOP' ? 'apnop' : 'predeterminada';
    this.modoActividad.set(modo);
    const configCampo = CAMPOS_ESTRUCTURA.find((c) => c.campo === campo);
    this.filasPorPagina.set(modo === 'predeterminada' || modo === 'inversion' || modo === 'apnop' ? 25 : (configCampo?.filasPorPagina ?? 10));
    // «Predeterminada» abre con el filtro de Tipo ya aplicado; «inversión» solo con el panel visible. Ambas abren con el panel.
    this.filtros.set(modo === 'predeterminada' ? { ...FILTROS_ACTIVIDAD_PP } : { ...SIN_FILTROS });
    this.filtrosBorrador.set(modo === 'predeterminada' ? { ...FILTROS_ACTIVIDAD_PP } : modo === 'inversion' ? { ...FILTROS_INVERSION } : modo === 'apnop' ? { ...FILTROS_ACTIVIDAD_PP } : { ...FILTROS_PRODUCTO });
    this.filtrosAbiertos.set(modo !== 'ninguno');
    const previo = campo === 'funcional' ? this.funcionalManual() : this.seleccion()[campo];
    this.tempSeleccionId.set(previo?.id ?? null);
    this.campoAbierto.set(campo);
  }

  buscar(texto: string): void {
    this.busqueda.set(texto);
    this.pagina.set(1);
  }

  cambiarPagina(delta: number): void {
    this.pagina.update((p) => Math.min(this.totalPaginas(), Math.max(1, p + delta)));
  }

  cambiarFilasPorPagina(filas: number): void {
    this.filasPorPagina.set(filas);
    this.pagina.set(1);
  }

  /** Campos de la `siaf-summary-card` de un campo elegido: una etiqueta/valor por cada columna de su búsqueda. */
  camposCard(campo: CampoEstructura, item: ItemEstructura): SummaryCardField[] {
    const columnas = CAMPOS_ESTRUCTURA.find((c) => c.campo === campo)!.columnas;
    return columnas.map((c) => ({ label: c.label, value: conPuntoTrasCodigo(item[c.key]).toUpperCase(), widthClass: c.anchoCard }));
  }

  /** Quita la selección de un campo (✕ de la card): reactiva su lupa y le devuelve el foco. */
  quitarSeleccion(campo: CampoEstructura, titulo: string): void {
    // En PP, quitar un campo vacía también los siguientes: dependen de él.
    const campos = this.camposEstructura().map((c) => c.campo);
    const quitados = this.categoria() === 'PP' ? campos.slice(campos.indexOf(campo)) : [campo];
    this.seleccion.update((actual) => {
      const siguiente = { ...actual };
      for (const c of quitados) siguiente[c] = null;
      return siguiente;
    });
    if (quitados.includes('actividad')) this.reiniciarMaestro();
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>(`button[aria-label="Buscar ${titulo.toLowerCase()}"]`)?.focus());
  }

  /** Quita el funcional elegido a mano (✕ de su card): reactiva su lupa y le devuelve el foco. */
  quitarFuncional(): void {
    this.funcionalManual.set(null);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('button[aria-label="Buscar clasificador funcional"]')?.focus());
  }

  onSustentoConfirmado(archivo: File): void {
    this.archivoSustento.set(archivo);
    this.panelSustentoAbierto.set(false);
  }

  resumen(campo: CampoEstructura, item: ItemEstructura): string {
    return CAMPOS_ESTRUCTURA.find((c) => c.campo === campo)!.resumen(item);
  }

  abrirFiltros(): void {
    const f = this.filtros();
    this.filtrosBorrador.set(this.chipsFiltros().length > 0 ? { ...f } : { ...(this.actividadInversion() ? FILTROS_INVERSION : this.actividadApnop() ? FILTROS_ACTIVIDAD_PP : FILTROS_PRODUCTO) });
    this.filtrosAbiertos.set(true);
  }

  cerrarFiltros(): void {
    this.filtrosAbiertos.set(false);
  }

  cambiarFiltro<K extends keyof FiltrosBusqueda>(campo: K, valor: FiltrosBusqueda[K]): void {
    this.filtrosBorrador.update((f) => ({
      ...f,
      [campo]: valor,
      ...(campo === 'tipo' ? { codigo: '', nombre: '', funcion: '', division: '', grupo: '' } : {}),
    }));
  }

  aplicarFiltros(): void {
    this.filtros.set({ ...this.filtrosBorrador() });
    this.pagina.set(1);
    this.filtrosAbiertos.set(false);
  }

  quitarFiltro(clave: keyof FiltrosBusqueda): void {
    this.filtros.update((f) => ({ ...f, [clave]: '' }));
    this.pagina.set(1);
  }

  borrarFiltros(): void {
    this.filtros.set(this.actividadPP() ? { ...FILTROS_ACTIVIDAD_PP } : { ...SIN_FILTROS });
    this.pagina.set(1);
  }

  /** Texto de una celda: la propiedad del catálogo o, para las columnas funcionales, el dato de su clasificador. */
  private textoDeColumna(item: ItemEstructura, clave: string): string {
    if (item[clave] !== undefined) return item[clave];
    return clave === 'funcion' || clave === 'division' || clave === 'grupo' ? this.datoFuncional(item, clave) : '';
  }

  /** Función, división o grupo del clasificador funcional asociado a una actividad. */
  private datoFuncional(item: ItemEstructura, clave: 'funcion' | 'division' | 'grupo'): string {
    return FUNCIONALES.find((f) => f.id === item['funcionalId'])?.[clave] ?? '';
  }

  private valoresDeColumna(valor: (item: ItemEstructura) => string): { label: string; value: string }[] {
    const tipo = this.filtrosBorrador().tipo;
    const catalogo = this.catalogoBusqueda();
    const valores = catalogo.filter((i) => !tipo || i['tipo'] === tipo).map(valor).filter(Boolean);
    return [...new Set(valores)].map((v) => ({ label: conPuntoTrasCodigo(v), value: v }));
  }

  cerrarBusqueda(): void {
    this.campoAbierto.set(null);
    this.filtrosAbiertos.set(false);
  }

  seleccionarFila(id: string): void {
    this.tempSeleccionId.set(id);
  }

  onAceptarBusqueda(): void {
    const campo = this.campoAbierto();
    if (campo) {
      const item = this.configCampoAbierto()?.catalogo.find((i) => i.id === this.tempSeleccionId()) ?? null;
      if (campo === 'funcional') this.funcionalManual.set(item);
      else this.seleccion.update((actual) => ({ ...actual, [campo]: item }));
    }
    this.campoAbierto.set(null);
  }

  abrirPanelRegistro(panel: 'actividad' | 'finalidad' | 'funcional'): void {
    this.panelRegistro.set(panel);
  }

  cerrarPanelRegistro(): void {
    this.panelRegistro.set(null);
  }

  /** Aceptar de uno de los paneles de «Registrar cadena»: deja lo elegido en su card y cierra el panel. */
  elegirEnRegistro(item: ItemEstructura): void {
    const panel = this.panelRegistro();
    if (panel === 'actividad') {
      this.actividadRegistro.set(item);
      // «Desde cadenas predeterminadas»: el clasificador funcional se asigna solo con la actividad.
      if (this.predeterminando()) this.funcionalRegistro.set(FUNCIONALES_REGISTRO.find((f) => f.id === item['funcionalId']) ?? FUNCIONALES_REGISTRO[0]);
    } else if (panel === 'finalidad') this.finalidadRegistro.set(item);
    else if (panel === 'funcional') this.funcionalRegistro.set(item);
    this.panelRegistro.set(null);
  }

  /** ✕ de una card de «Registrar cadena»: quita lo elegido y reactiva la lupa de su bloque. */
  quitarDeRegistro(campo: 'actividad' | 'finalidad' | 'funcional'): void {
    if (campo === 'actividad') {
      this.actividadRegistro.set(null);
      if (this.predeterminando()) this.funcionalRegistro.set(null);
    } else if (campo === 'finalidad') this.finalidadRegistro.set(null);
    else this.funcionalRegistro.set(null);
  }

  /** Cambiar de criterio descarta lo elegido en «Registrar cadena» y en «Desde cadenas predeterminadas». */
  cambiarCriterio(criterio: string): void {
    this.criterio.set(criterio);
    this.reiniciarRegistroCadena();
  }

  cambiarSeleccionarFinalidad(encendido: boolean): void {
    this.registrarFinalidad.set(encendido);
    if (!encendido) this.finalidadRegistro.set(null);
  }

  /** Campos de la card de la actividad o la finalidad elegida: código y nombre. */
  camposCodigoNombre(item: ItemEstructura): SummaryCardField[] {
    return [
      { label: 'Código', value: item['codigo'], widthClass: 'lg:basis-[72px]' },
      { label: 'Nombre', value: item['nombre'].toUpperCase() },
    ];
  }

  /** «Registrar cadena» (APNOP): agrega un registro con la actividad, la finalidad (si se eligió) y el clasificador funcional. */
  private agregarRegistroCadena(): void {
    this.correlativo += 1;
    this.registros.update((registros) => [
      ...registros,
      {
        id: `reg-${this.correlativo}`,
        procesos: this.procesosMarcados(),
        categoriaPresupuestaria: this.categoria(),
        ...(this.registrandoCadena() && { nuevo: true }),
        estructura: { actividad: this.actividadRegistro()!, funcional: this.funcionalRegistro()! },
        ...((this.registrarFinalidad() || this.predeterminando()) && this.finalidadRegistro() && { finalidad: this.finalidadRegistro()! }),
      },
    ]);
    this.reiniciarRegistroCadena();
    this.agregando.set(false);
    this.mostrarAviso('record-done');
  }

  confirmarRegistro(): void {
    if (!this.puedeAceptar()) return;
    const anteriores = new Set(this.registros().map((r) => r.id));
    this.agregarRegistros();
    const entidad = this.identificaEntidad() ? this.entidad() : null;
    if (entidad) this.registros.update((registros) => registros.map((r) => (anteriores.has(r.id) || r.entidad ? r : { ...r, entidad })));
  }

  private agregarRegistros(): void {
    if (this.registrandoCadena() || this.predeterminando()) {
      this.agregarRegistroCadena();
      return;
    }
    if (this.usaCadenas()) {
      this.agregarCadenas();
      return;
    }

    const sel = this.seleccion();
    this.correlativo += 1;
    this.registros.update((registros) => [
      ...registros,
      {
        id: `reg-${this.correlativo}`,
        procesos: this.procesosMarcados(),
        categoriaPresupuestaria: this.categoria(),
        estructura: {
          ...(sel.programa && { programa: sel.programa }),
          ...(sel.producto && { producto: sel.producto }),
          ...(sel.proyecto && { proyecto: sel.proyecto }),
          actividad: sel.actividad!,
          funcional: this.funcionalAsignado()!,
        },
        ...(this.esMaestro() && {
          sustento: { comentario: this.comentarioSustento(), archivo: this.archivoSustento()?.name ?? '' },
        }),
      },
    ]);

    this.agregando.set(false);
    this.mostrarAviso('record-done');
  }

  /** PP, AC y APNOP: una fila por cada cadena elegida (Figma 1769:176878); las que ya están en la tabla no se repiten. */
  private agregarCadenas(): void {
    // La DGPP puede repetir una cadena en entidades distintas y asignarla a varias a la vez: una fila por entidad.
    const entidades = this.identificaEntidad()
      ? [this.entidad()!, ...(this.cadenaUnica() && this.masEntidades() ? this.entidadesExtra() : [])]
      : [undefined];
    const clave = (cadenaId: string | undefined, entidadId: string | undefined) => `${cadenaId}|${entidadId ?? ''}`;
    const yaAgregadas = new Set(this.registros().map((r) => clave(r.cadenaId, r.entidad?.id)));
    const nuevas = entidades.flatMap((entidad) =>
      this.cadenasElegidas()
        .filter((c) => !yaAgregadas.has(clave(c.id, entidad?.id)))
        .map((c) => ({ c, entidad })),
    );
    const aItem = (concepto: Concepto, id: string) => ({ id, codigo: concepto.codigo, nombre: concepto.nombre });

    this.registros.update((registros) => [
      ...registros,
      ...nuevas.map(({ c, entidad }) => {
        this.correlativo += 1;
        return {
          id: `reg-${this.correlativo}`,
          cadenaId: c.id,
          tipoCadena: c.tipo,
          procesos: this.procesosMarcados(),
          categoriaPresupuestaria: c.categoria,
          ...(entidad && { entidad }),
          estructura: {
            ...(c.programa && { programa: aItem(c.programa, `${c.id}-programa`) }),
            ...(c.producto && { producto: aItem(c.producto, `${c.id}-producto`) }),
            actividad: aItem(c.actividad, `${c.id}-actividad`),
            funcional: { id: `${c.id}-funcional`, funcion: codigoNombre(c.funcion), division: codigoNombre(c.division), grupo: codigoNombre(c.grupo) },
          },
        };
      }),
    ]);

    this.cadenasElegidas.set([]);
    this.cadenasMarcadas.set([]);
    this.agregando.set(false);
    if (nuevas.length > 0) this.mostrarAviso('record-done');
  }

  grabar(): void {
    if (this.saveDisabled()) return;
    this.modalGrabar.set(true);
  }

  onConfirmarGrabar(): void {
    this.modalGrabar.set(false);
    if (!this.solicitudId) {
      this.solicitudId = `clf-${Date.now()}`;
      this.numeroDocumento.set(this.solicitudes.siguienteNumero());
      this.elaboradoPor.set(this.currentUser.persona);
    }
    this.fechaElaboracion.set(this.fechaYHoraActual());
    this.solicitudes.guardar({
      id: this.solicitudId,
      numero: this.numeroDocumento(),
      tipoDocumento: this.heading,
      tipoAccion: this.esCreacion ? 'Creación' : 'Modificación',
      estado: 'Elaborado',
      fecha: this.fechaElaboracion().slice(0, 10),
      entidadCodigo: this.flujoRree() ? '0008' : '0001',
      entidad: this.flujoRree() ? 'Ministerio de Relaciones Exteriores' : 'Ministerio de Economía y Finanzas',
      ...(this.flujo() ? { flujo: this.flujo() } : {}),
      registros: this.registros(),
      elaboradoPor: this.elaboradoPor(),
      fechaElaboracion: this.fechaElaboracion(),
    });
    this.estado.set('Elaborado');
    this.filasMarcadas.set([]);
    this.agregando.set(false);
    this.enEdicion.set(false);
    this.elaborado.set(true);
    this.mostrarAviso('creation-elaborated');
  }

  editar(): void {
    this.elaborado.set(false);
    this.enEdicion.set(true);
  }

  onConfirmarVerificar(): void {
    this.modalVerificar.set(false);
    // Verificar y enviar empieza una vuelta nueva: las observaciones anteriores ya no cuentan.
    this.registros.update((registros) => registros.map(({ observacion: _anterior, ...r }) => r));
    this.guardarRegistros();
    this.registrar('Verificado');
    // En la DGPP no interviene nadie más: el SIAF-RP la aprueba enseguida.
    if (this.flujo() === 'dgpp') this.aprobarPorSistema();
    // El aviso dice en qué quedó la solicitud: la de la DGPP ya está aprobada.
    this.mostrarAviso(this.flujo() === 'dgpp' ? 'creation-approved' : 'creation-verified');
  }

  onConfirmarEliminar(): void {
    this.modalEliminar.set(false);
    this.solicitudes.cambiarEstado(this.solicitudId, 'Eliminado', { rol: this.rol(), por: this.currentUser.persona, fecha: this.fechaYHoraActual() });
    this.estado.set('Eliminado');
    this.mostrarAviso('creation-deleted');
  }

  // ── Revisor, Evaluador y Aprobador ─────────────────────────────────
  readonly modalAccion = signal(false);
  readonly modalObservar = signal(false);
  readonly modalRechazar = signal(false);
  readonly comentario = signal('');
  readonly motivoRechazo = signal('');
  /** Comentario de la ventana «Validar» del Evaluador: llega lleno y se puede editar o dejar vacío. */
  readonly comentarioEvaluacion = signal(COMENTARIO_DE_EVALUACION);
  /** El Revisor y el Evaluador leen las respuestas en las pestañas «Detalle / Historial», sin recuadros ni avisos. */
  private readonly leeEnPestanas = computed(() => this.rol() === 'reviewer' || this.rol() === 'evaluator');

  abrirAccion(): void {
    this.comentarioEvaluacion.set(COMENTARIO_DE_EVALUACION);
    this.modalAccion.set(true);
  }
  readonly motivosRechazo = ['Información incompleta', 'No cumple la normativa', 'Registro duplicado', 'Otro'];
  readonly textosAccion = computed(() => {
    const textos = {
      reviewer: { titulo: '¿Revisar solicitud?', descripcion: 'La solicitud pasará al Evaluador.' },
      evaluator: { titulo: '¿Validar solicitud?', descripcion: 'La solicitud pasará al Aprobador.' },
    };
    const rol = this.rol();
    return rol === 'reviewer' || rol === 'evaluator' ? textos[rol] : { titulo: '¿Aprobar solicitud?', descripcion: 'La solicitud será aprobada.' };
  });

  /** «Revisar», «Validar» o «Aprobar», según el rol. */
  onConfirmarAccion(): void {
    this.modalAccion.set(false);
    if (!this.pendienteDeMi() || this.bloqueadaPorObservaciones()) return;
    const rol = this.rol();
    if (rol === 'reviewer') {
      this.registrar('Revisado');
      this.mostrarAviso('creation-verified', 'revisado');
    } else if (rol === 'evaluator') {
      this.registrar('Validado', { comentario: this.comentarioEvaluacion().trim() || undefined });
      this.mostrarAviso('creation-verified', 'validado');
    } else {
      this.registrar('Aprobado');
      this.mostrarAviso('creation-approved');
    }
  }

  /** La ventana de «Observar» llega con lo anotado en los registros; se puede editar antes de aceptar. */
  abrirObservarSolicitud(): void {
    const anotadas = this.registros().flatMap((r) => (r.observacion ? [r.observacion] : []));
    this.comentario.set([...new Set(anotadas)].join(' ').slice(0, 500));
    this.modalObservar.set(true);
  }

  onConfirmarObservar(): void {
    if (!this.pendienteDeMi() || !this.comentario().trim()) return;
    this.registrar('Observado', { comentario: this.comentario().trim() });
    this.cerrarModalesDeRespuesta();
    if (!this.leeEnPestanas()) this.mostrarAviso('creation-observed');
  }

  onConfirmarRechazar(): void {
    if (!this.pendienteDeMi() || this.rol() === 'creator' || this.bloqueadaPorObservaciones() || !this.comentario().trim()) return;
    this.registrar('Rechazado', { comentario: this.comentario().trim(), motivo: this.motivoRechazo() });
    this.cerrarModalesDeRespuesta();
    if (!this.leeEnPestanas()) this.mostrarAviso('creation-rejected');
  }

  cerrarModalesDeRespuesta(): void {
    this.modalObservar.set(false);
    this.modalRechazar.set(false);
    this.comentario.set('');
    this.motivoRechazo.set('');
  }

  /** La observación o el rechazo vigente. */
  private readonly respuestaVigente = computed(() =>
    this.estado() === 'Observado' || this.estado() === 'Rechazado' ? (this.acciones().at(-1) ?? null) : null,
  );

  /** Recuadro sobre la solicitud con la respuesta vigente; el Revisor y el Evaluador la leen en las pestañas. */
  readonly respuesta = computed(() => (this.leeEnPestanas() ? null : this.respuestaVigente()));

  /** Pestaña «Detalle»: la observación o el rechazo vigente y, para el Evaluador, el comentario con el que validó. */
  readonly comentarioDeRespuesta = computed<DetailHistoryComment | null>(() => {
    if (!this.leeEnPestanas()) return null;
    const r = this.respuestaVigente();
    const evaluador = this.rol() === 'evaluator';
    if (r?.estado === 'Observado') return { label: 'Comentario de observación', texto: this.textoDeRespuesta(r) };
    if (r) {
      return evaluador
        ? { label: 'Descripción del motivo de rechazo', texto: r.comentario ?? '' }
        : { label: 'Motivo de rechazo', texto: this.textoDeRespuesta(r) };
    }
    const validacion = evaluador && this.estado() === 'Validado' ? this.acciones().at(-1) : undefined;
    return validacion?.comentario ? { label: 'Comentario de evaluación', texto: validacion.comentario } : null;
  });

  /** Pestaña «Historial»: observaciones, rechazos y, para el Evaluador, validaciones; la más reciente primero. */
  readonly historialDeRespuestas = computed<DetailHistoryEntry[]>(() => {
    let iteracion = 1;
    return this.acciones()
      .filter((a) => a.estado === 'Observado' || a.estado === 'Rechazado' || (a.estado === 'Validado' && this.rol() === 'evaluator'))
      .map((a) => {
        const [proceso, comentario] =
          a.estado === 'Observado'
            ? ['Observar Solicitud', 'Comentario de observación']
            : a.estado === 'Rechazado'
              ? ['Rechazar Solicitud', 'Motivo de rechazo']
              : ['Validar Solicitud', 'Comentario de evaluación'];
        const [fecha, hora = ''] = a.fecha.split(/\s+/);
        return {
          iteracion: a.estado === 'Observado' ? iteracion++ : iteracion,
          proceso,
          comentario,
          descripcion: this.textoDeRespuesta(a),
          fecha,
          hora,
          rol: ({ creator: 'Creador', reviewer: 'Revisor', evaluator: 'Evaluador', approver: 'Aprobador' } as Partial<Record<string, string>>)[a.rol] ?? a.rol,
          usuario: a.por,
        };
      })
      .reverse();
  });

  private textoDeRespuesta(a: AccionFlujo): string {
    return (a.motivo ? `${a.motivo}: ` : '') + (a.comentario ?? '');
  }

  /** Quién hizo cada paso y cuándo, para el pie. El Revisor y el Evaluador no ven «Observado por» ni «Rechazado por». */
  readonly trazabilidad = computed<ActionTrackerSummary[]>(() => [
    { label: 'Elaborado por', actionBy: this.elaboradoPor().toUpperCase(), date: this.fechaElaboracion() },
    ...this.acciones()
      .filter((a) => !this.leeEnPestanas() || (a.estado !== 'Observado' && a.estado !== 'Rechazado'))
      .map((a) => ({ label: `${a.estado} por`, actionBy: a.por.toUpperCase(), date: a.fecha })),
  ]);

  private registrar(estado: EstadoSolicitudClasificador, extra: { comentario?: string; motivo?: string } = {}): void {
    const accion: AccionFlujo = { rol: this.rol(), estado, por: this.currentUser.persona, fecha: this.fechaYHoraActual(), ...extra };
    this.solicitudes.registrarAccion(this.solicitudId, accion);
    this.acciones.set(this.solicitudes.buscar(this.solicitudId)?.acciones ?? [accion]);
    this.estado.set(estado);
  }

  private aprobarPorSistema(): void {
    const aprobacion = aprobacionDelSistema(this.fechaYHoraActual());
    this.solicitudes.registrarAccion(this.solicitudId, aprobacion);
    this.acciones.set(this.solicitudes.buscar(this.solicitudId)?.acciones ?? [aprobacion]);
    this.estado.set(aprobacion.estado);
  }

  /** Abre una solicitud ya grabada (desde la Bandeja): `?id=…`. */
  private cargarSolicitud(id: string | null): void {
    const guardada = id ? this.solicitudes.buscar(id) : undefined;
    if (!guardada) return;
    this.solicitudId = guardada.id;
    this.numeroDocumento.set(guardada.numero);
    this.registros.set(guardada.registros ?? []);
    if (this.modificaDgpp()) this.entidad.set(guardada.registros?.[0]?.entidad ?? null);
    this.correlativo = Math.max(0, ...(guardada.registros ?? []).map((r) => Number(r.id.replace(/\D/g, '')) || 0));
    this.elaboradoPor.set(guardada.elaboradoPor ?? 'Creador');
    this.fechaElaboracion.set(guardada.fechaElaboracion ?? guardada.fecha);
    this.acciones.set(guardada.acciones ?? []);
    this.estado.set(guardada.estado);
    this.elaborado.set(true);
  }

  constructor() {
    this.cargarSolicitud(this.route.snapshot.queryParamMap.get('id'));
  }

  regresar(): void {
    void this.router.navigate([PROCESS_ROUTE]);
  }

  /** Panel «Ver clasificador programático»: abre sobre la solicitud, sin salir de ella. */
  readonly verClasificadorAbierto = signal(false);

  verClasificador(): void {
    this.verClasificadorAbierto.set(true);
  }

  private fechaYHoraActual(): string {
    const ahora = new Date();
    const dos = (n: number): string => String(n).padStart(2, '0');
    return `${dos(ahora.getDate())}/${dos(ahora.getMonth() + 1)}/${ahora.getFullYear()}   ${dos(ahora.getHours())}:${dos(ahora.getMinutes())}:${dos(ahora.getSeconds())}`;
  }

  private seleccionVacia(): Record<CampoEstructura, ItemEstructura | null> {
    return { programa: null, producto: null, proyecto: null, actividad: null };
  }

  /** Verbo del aviso cuando no basta el de la variante («revisado», «validado»). */
  readonly avisoAccion = signal('');

  /** Texto del aviso cuando no sale de una variante. */
  readonly avisoMensaje = signal('');

  avisarCambio(): void {
    this.mostrarAviso('custom', '', '¡Los cambios se han realizado con éxito!');
  }

  private mostrarAviso(variante: SnackbarVariant, accion = '', mensaje = ''): void {
    this.avisoMensaje.set(mensaje);
    this.avisoAccion.set(accion);
    this.aviso.set(variante);
    this.avisoAbierto.set(true);
  }
}
