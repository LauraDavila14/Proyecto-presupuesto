export type DocumentsRecordsTab = 'documents' | 'records';
export type DocumentFlowStatus = 'Elaborado' | 'Verificado';
export type RecordStatus = 'Activo';
export type ColumnVisibility = 'visible' | 'hidden' | 'internal';
export type ColumnGroup = 'default' | 'more' | 'internal';

export type DocumentsRecordsBreadcrumbItem = {
  label: string;
  href?: string;
};

export type DocumentsRecordsCreateDocumentOption = {
  label: string;
  route?: string;
  actionTypes?: string[];
};

export type DocumentsRecordsCreateProcessOption = {
  id: string;
  label: string;
  route?: string;
  documents: string[];
  documentOptions?: DocumentsRecordsCreateDocumentOption[];
  actionTypes: string[];
};

export type DocumentsRecordsRow = {
  selected?: boolean;
  [key: string]: string | boolean | undefined;
};

export type DocumentsRecordsColumn = {
  key: string;
  label: string;
  visibility: ColumnVisibility;
  group: ColumnGroup;
  widthClass?: string;
  align?: 'left' | 'right' | 'center';
  kind?: 'text' | 'document-link' | 'flow-status' | 'record-status';
  /**
   * Bloque de la cabecera agrupada al que pertenece la columna (p. ej. «Estructura programática»). Si alguna columna
   * lo declara, la tabla pinta dos filas de cabecera: el bloque (varias columnas seguidas con el mismo valor) y, debajo,
   * cada columna.
   */
  grupo?: string;
  /**
   * Columna sin bloque que ocupa las dos filas de la cabecera agrupada (p. ej. «Estado del registro»): su título va
   * en la primera fila con `rowspan` 2 y no se repite en la segunda.
   */
  encabezadoDoble?: boolean;
};

export type DocumentsRecordsFilterOption = {
  label: string;
  value: string;
};

export type DocumentsRecordsMenuOption = {
  label: string;
  hasChildren?: boolean;
};

/**
 * Consulta remota de la pestaña Documentos: búsqueda + paginación resueltas
 * por el backend. La emite `siaf-documents-records-page` vía `(documentsQueryChange)`
 * cuando la config declara `serverQuery`.
 */
export type DocumentsQuery = {
  search: string;
  page: number;
  limit: number;
};

/**
 * Un dato del detalle de un movimiento del historial de un registro; `note` va debajo del valor y `highlight` lo
 * resalta en una caja (p. ej. lo que cambió la modificación).
 */
export type RecordHistoryField = { label: string; value: string; note?: string; highlight?: boolean };

/**
 * Bloque del detalle (p. ej. «Estructura programática»): sus datos en `columns` columnas. Con `perRow` cada fila lleva
 * solo esa cantidad de datos y deja libres las columnas que sobran (p. ej. pares «Proceso» y «Vigencia» en 3 columnas).
 */
export type RecordHistorySection = { title: string; columns: 1 | 2 | 3; perRow?: number; fields: RecordHistoryField[] };

/** Un movimiento del registro (su creación o una modificación): su tarjeta, su cabecera y su detalle. */
export type RecordHistoryEntry = {
  /** Título de la tarjeta de detalle (p. ej. «Registro de clasificador» o «Modificación del clasificador»). */
  detailTitle: string;
  documentNumber: string;
  recordType: string;
  date: string;
  document: string;
  actionType: string;
  status: 'Activo';
  sections: RecordHistorySection[];
  /** Quién elaboró, verificó y aprobó el documento del movimiento. */
  responsibles: { label: string; actionBy: string; date: string }[];
};

/** Historial de un registro para `siaf-record-history-panel`: del movimiento más reciente al más antiguo. */
export type RecordHistory = {
  entries: RecordHistoryEntry[];
};

export type DocumentsRecordsConfig = {
  title: string;
  processId: string;
  defaultRequestRoute: string;
  createDocumentOptions: DocumentsRecordsCreateProcessOption[];
  breadcrumbs: DocumentsRecordsBreadcrumbItem[];
  documentRows: DocumentsRecordsRow[];
  /**
   * Modo servidor para la pestaña Documentos: `documentRows` ya viene
   * filtrado y paginado por el backend, así que la página no filtra por texto
   * ni pagina en memoria — emite `(documentsQueryChange)` y muestra `total`
   * en el paginador. Sin este campo, todo sigue en memoria (módulos mock).
   */
  serverQuery?: { total: number };
  /**
   * Modo servidor para la pestaña Registros — mismo contrato que
   * `serverQuery` pero para `recordRows`, emitiendo `(recordsQueryChange)`.
   */
  serverRecordsQuery?: { total: number };
  recordRows: DocumentsRecordsRow[];
  documentColumns: DocumentsRecordsColumn[];
  /** Pestaña Documentos con filas más bajas y columnas ajustadas a su contenido. */
  documentosCompactos?: boolean;
  /** Lo mismo para la pestaña Registros. */
  registrosCompactos?: boolean;
  /** El clic en una fila de Registros emite `recordOpened` de la pantalla, para que la del proceso muestre su detalle. */
  abrirDetalleDeRegistro?: boolean;
  recordColumns: DocumentsRecordsColumn[];
  documentTableMinWidthClass: string;
  recordTableMinWidthClass: string;
  recordTrackKey: string;
  recordHistoryDocumentLabel: string;
  /** Pestaña Registros con una casilla por fila y «seleccionar todo» (solo marcan; sin acción asociada). */
  recordSelectable?: boolean;
  /** Fila de grupo desplegable sobre los registros (p. ej. «111110008001 UE Secretaría General»); sin ella, lista plana. */
  recordGroupLabel?: string;
  /** Filas por página con que abre la pestaña Registros (por defecto 10). */
  recordRowsPerPage?: number;
  /** Aviso informativo bajo el título de la pestaña Registros (título y texto); el usuario lo cierra con la ×. */
  recordsNotice?: { title: string; description: string };
  /** Variante del panel "Historial del registro" de la pestaña Registros:
   *  'cuenta' (default, plan de cuentas) o 'asiento' (asiento de ajuste). */
  recordHistoryKind?: 'cuenta' | 'asiento' | 'documento';
  /**
   * Historial propio de cada registro (Registros): si la config lo declara, el ícono de historial abre
   * `siaf-record-history-panel` con lo que devuelva para la fila, en vez del historial del documento.
   */
  /** Muestra en MAYÚSCULAS el contenido de las tablas de Documentos y Registros (solo al mostrar). */
  contenidoEnMayusculas?: boolean;
  buildRecordHistory?: (row: DocumentsRecordsRow) => RecordHistory | null;
  // Filtros para tab Documentos
  /**
   * Cambia el primer y el segundo filtro de la pestaña Documentos (por defecto «Estado» y «Tipo de acción»):
   * su etiqueta, la columna de la fila por la que filtran y sus opciones.
   */
  documentFilter1?: { label: string; key: string; options: string[] };
  documentFilter2?: { label: string; key: string; options: string[] };
  statusFilterOptions: string[];
  actionTypeFilterOptions: string[];
  filterCampoOptions: DocumentsRecordsFilterOption[];
  filterValorOptions: DocumentsRecordsFilterOption[];
  fieldsMenuOptions: DocumentsRecordsMenuOption[];
  // Filtros específicos para tab Registros (reemplazan Estado/Tipo de acción)
  recordFilter1Options?: string[];
  recordFilter1Label?: string;
  recordFilter1Key?: string;
  recordFilter2Options?: string[];
  recordFilter2Label?: string;
  recordFilter2Key?: string;
  // Filtros personalizados (+) específicos de Registros
  recordFilterCampoOptions?: DocumentsRecordsFilterOption[];
  recordFilterValorOptions?: DocumentsRecordsFilterOption[];
  // Controla el botón de acción principal en la sección de documentos
  // 'verificar' = rol CREADOR (selecciona Elaborados y verifica)
  // 'aprobar'   = rol APROBADOR (selecciona Verificados y aprueba)
  accionPrincipal?: 'verificar' | 'aprobar';
  /**
   * Proceso de solo consulta: sin botón "+Crear documento" ni acción
   * principal (Verificar/Aprobar), y sin filtrar las filas por los
   * estados del rol. Útil para procesos cuyos documentos genera un
   * motor externo (p.ej. pedidos de contabilización).
   */
  modoConsulta?: boolean;
  /**
   * Personaliza el "Historial del documento" de una fila: permite
   * aportar atributos propios y filas de historial pre-resueltas
   * (documentos que no son solicitudes del workflow, ej. asientos de
   * apertura anual). Lo devuelto se mezcla sobre el summary estándar.
   */
  buildDocumentHistory?: (row: DocumentsRecordsRow) => Record<string, unknown> | null | undefined;
};
