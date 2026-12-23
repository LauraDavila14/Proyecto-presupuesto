import { Injectable, computed, signal } from '@angular/core';

import { REGISTROS_MODIFICADOS_DGPP } from '../../modules/presupuesto/clasificador-programatico/models/registros-modificados-dgpp.mock';
import { REGISTROS_MODIFICADOS_DE_EJEMPLO } from '../../modules/presupuesto/clasificador-programatico/models/registros-modificados.mock';
import type { RegistroClasificador } from '../../modules/presupuesto/clasificador-programatico/models/clasificador-programatico.model';
import type { UserRole } from '../auth/role.model';
import { ESTADO, ESTADOS_RESPUESTA_APROBADOR } from '../models/documento.model';

/** Clave de `localStorage` donde se guardan las solicitudes del clasificador programático. */
export const CLAVE_SOLICITUDES_CLASIFICADOR = 'taller-siaf-rp:clasificador-solicitudes';

export type EstadoSolicitudClasificador =
  | typeof ESTADO.ELABORADO
  | typeof ESTADO.VERIFICADO
  | 'Revisado'
  | 'Validado'
  | typeof ESTADO.ELIMINADO
  | typeof ESTADO.APROBADO
  | typeof ESTADO.OBSERVADO
  | typeof ESTADO.RECHAZADO;

/** Identificador de la entidad cuyas solicitudes recorren Revisor → Evaluador (DGPP) → Aprobador. */
export const ENTIDAD_FLUJO_RREE = 'ent-rree';
/** Quien crea en la DGPP tiene bandejas propias; sus solicitudes las aprueba el sistema. */
export const ENTIDAD_FLUJO_DGPP = 'ent-dgpp';

export type FlujoClasificador = 'rree' | 'dgpp';

/** Recorrido con bandejas propias al que pertenece el perfil; sin él, es el del Ministerio de Economía y Finanzas. */
export function flujoDe(rol: UserRole, entidadId: string | null | undefined): FlujoClasificador | undefined {
  if (rol === 'reviewer' || rol === 'evaluator' || entidadId === ENTIDAD_FLUJO_RREE) return 'rree';
  return rol === 'creator' && entidadId === ENTIDAD_FLUJO_DGPP ? 'dgpp' : undefined;
}

/** Lo que cada quien hizo con la solicitud: de ahí salen «Verificado por», «Revisado por»… y sus Enviados. */
export interface AccionFlujo {
  /** `'sistema'`: la aprobación automática del SIAF-RP. */
  rol: UserRole | 'sistema';
  estado: EstadoSolicitudClasificador;
  por: string;
  /** dd/mm/aaaa   hh:mm:ss */
  fecha: string;
  /** Texto de la observación o del rechazo. */
  comentario?: string;
  /** Motivo elegido al rechazar. */
  motivo?: string;
}

/** La aprobación automática con la que el SIAF-RP cierra una solicitud de la DGPP. */
export const aprobacionDelSistema = (fecha: string): AccionFlujo => ({ rol: 'sistema', estado: ESTADO.APROBADO, por: 'Sistema SIAF-RP', fecha });

/** Quien revisa, evalúa o aprueba en el recorrido de Relaciones Exteriores, y el estado en el que le llega. */
export const PENDIENTE_DE: Partial<Record<UserRole, EstadoSolicitudClasificador>> = {
  reviewer: ESTADO.VERIFICADO,
  evaluator: 'Revisado',
  approver: 'Validado',
};

/** Lo que el Revisor y el Evaluador siguen en «Enviados»: lo que quedó como ellos lo dejaron, o devuelto. */
const ESTADOS_DE_ENVIADOS: Partial<Record<UserRole, EstadoSolicitudClasificador[]>> = {
  reviewer: ['Revisado', 'Rechazado', 'Observado'],
  evaluator: ['Validado', 'Rechazado', 'Observado'],
};

/** Filas de «Historial del documento», del paso más antiguo al más reciente. */
export function filasDeHistorial(s: SolicitudClasificador) {
  return historialDeSolicitud(s).map((paso) => {
    const [fecha, hora = ''] = paso.fecha.split(/\s+/);
    return {
      usuario: paso.por,
      rol: paso.rol === 'sistema' ? 'SIAF-RP' : paso.rol === 'evaluator' ? 'DGPP' : s.entidad,
      fecha,
      hora,
      estado: paso.estado.toUpperCase(),
      comentario: paso.comentario ?? '',
    };
  });
}

export type SeccionBandeja = 'Recibidos' | 'Enviados' | 'Borradores' | 'Papelera';

/**
 * Secciones de la Bandeja que ve el rol: quien revisa, valida o aprueba no elabora solicitudes, así que no tiene
 * Borradores ni Papelera.
 */
export function veSeccionDeBandeja(rol: UserRole, seccion: string): boolean {
  const soloAtiende = rol === 'reviewer' || rol === 'evaluator' || rol === 'approver';
  return !soloAtiende || (seccion !== 'Borradores' && seccion !== 'Papelera');
}

/** Solicitud de clasificador programático: lo que las bandejas necesitan saber de ella. */
export interface SolicitudClasificador {
  id: string;
  /** Correlativo de 4 dígitos (0001, 0002…). */
  numero: string;
  tipoDocumento: string;
  tipoAccion: string;
  estado: EstadoSolicitudClasificador;
  /** dd/mm/aaaa */
  fecha: string;
  entidadCodigo: string;
  entidad: string;
  /** `'rree'` cuando recorre Revisor → Evaluador → Aprobador; `'dgpp'`, la de quien crea en la DGPP. */
  flujo?: FlujoClasificador;
  registros?: RegistroClasificador[];
  elaboradoPor?: string;
  fechaElaboracion?: string;
  acciones?: AccionFlujo[];
  /** Todos los pasos, también los de vueltas anteriores; lo arma `historialDeSolicitud`. */
  historial?: AccionFlujo[];
}

/**
 * Pasos de la solicitud, del más antiguo al más reciente. Si todavía no guarda su historial, se deduce: la elaboración,
 * las acciones registradas y, si ninguna llega al estado actual, ese estado.
 */
export function historialDeSolicitud(s: SolicitudClasificador): AccionFlujo[] {
  if (s.historial) return s.historial;
  const autor = s.elaboradoPor ?? '';
  const pasos: AccionFlujo[] = [{ rol: 'creator', estado: ESTADO.ELABORADO, por: autor, fecha: s.fechaElaboracion ?? s.fecha }, ...(s.acciones ?? [])];
  if (pasos[pasos.length - 1].estado !== s.estado) pasos.push({ rol: 'creator', estado: s.estado, por: autor, fecha: s.fecha });
  return pasos;
}

const ejemplo = (numero: string, estado: EstadoSolicitudClasificador, tipoAccion = 'Creación'): SolicitudClasificador => ({
  id: `clf-ejemplo-${numero}`,
  numero,
  tipoDocumento: 'Solicitud de clasificador programático',
  tipoAccion,
  estado,
  fecha: '15/06/2026',
  entidadCodigo: '0001',
  entidad: 'Ministerio de Economía y Finanzas',
});

const accion = (rol: UserRole, estado: EstadoSolicitudClasificador, por: string, hora: string): AccionFlujo => ({
  rol,
  estado,
  por,
  fecha: `15/06/2026   ${hora}`,
});

const VERIFICADA_POR_CREADOR = accion('creator', ESTADO.VERIFICADO, 'Rosa Quispe Huamán', '09:30:00');

const ejemploRree = (numero: string, estado: EstadoSolicitudClasificador, acciones: AccionFlujo[] = []): SolicitudClasificador => ({
  ...ejemplo(numero, estado),
  entidadCodigo: '0008',
  entidad: 'Ministerio de Relaciones Exteriores',
  flujo: 'rree',
  elaboradoPor: 'Rosa Quispe Huamán',
  fechaElaboracion: '15/06/2026   09:00:00',
  acciones,
  registros: [
    {
      id: 'reg-1',
      procesos: ['P'],
      categoriaPresupuestaria: 'APNOP',
      estructura: {
        actividad: { id: 'pd-act-1', codigo: '5000643', nombre: 'Desarrollo de acciones de política exterior', funcionalId: 'rc-fun-0' },
        funcional: { id: 'rc-fun-0', funcion: '02 Relaciones exteriores', division: '002 Servicio diplomático', grupo: '0002 Servicio diplomático' },
      },
    },
  ],
});

/** Registro hecho con «Registrar cadena». */
const REGISTRO_NUEVO_DE_EJEMPLO: RegistroClasificador = {
  id: 'reg-2',
  procesos: ['P'],
  categoriaPresupuestaria: 'APNOP',
  nuevo: true,
  estructura: {
    actividad: { id: 'rc-act-ejemplo', codigo: '5003630', nombre: 'Gestión de la cooperación internacional', funcionalId: 'rc-fun-0' },
    funcional: { id: 'rc-fun-0', funcion: '02 Relaciones exteriores', division: '002 Servicio diplomático', grupo: '0002 Servicio diplomático' },
  },
};
/** Ejemplos que llevan el registro «Nuevo», mientras sigan en ese estado: uno por cada rol que atiende. */
const EJEMPLOS_CON_REGISTRO_NUEVO: Record<string, EstadoSolicitudClasificador> = {
  'clf-ejemplo-0006': ESTADO.VERIFICADO,
  'clf-ejemplo-revisado': 'Revisado',
  'clf-ejemplo-validado': 'Validado',
};

const APROBACION_COMPLETA = [
  VERIFICADA_POR_CREADOR,
  accion('reviewer', 'Revisado', 'Jorge Salas Vega', '10:15:00'),
  accion('evaluator', 'Validado', 'Elena Paredes Campos', '11:00:00'),
  accion('approver', ESTADO.APROBADO, 'Mario Cárdenas León', '12:00:00'),
];

/** Una por bandeja del creador de Relaciones Exteriores: Papelera, Recibidos, Enviados y Borradores. */
const EJEMPLOS_DE_BANDEJA: SolicitudClasificador[] = [
  { ...ejemploRree('0009', ESTADO.ELIMINADO, [accion('creator', ESTADO.ELIMINADO, 'Rosa Quispe Huamán', '09:45:00')]), id: 'clf-ejemplo-0008' },
  { ...ejemploRree('0008', ESTADO.APROBADO, APROBACION_COMPLETA), id: 'clf-ejemplo-0007' },
  { ...ejemploRree('0007', ESTADO.VERIFICADO, [VERIFICADA_POR_CREADOR]), id: 'clf-ejemplo-0006' },
  { ...ejemploRree('0006', ESTADO.ELABORADO), id: 'clf-ejemplo-0005' },
  { ...ejemploRree('0010', 'Revisado', [VERIFICADA_POR_CREADOR, accion('reviewer', 'Revisado', 'Jorge Salas Vega', '10:15:00')]), id: 'clf-ejemplo-revisado' },
  {
    ...ejemploRree('0011', 'Validado', [
      ...APROBACION_COMPLETA.slice(0, 2),
      { ...APROBACION_COMPLETA[2], comentario: 'La información registrada se encuentra completa.' },
    ]),
    id: 'clf-ejemplo-validado',
  },
];

/** Números de las solicitudes aprobadas que lista la pestaña Documentos de «Documentos y registros». */
export const NUMEROS_DE_DOCUMENTOS_APROBADOS = ['0005', '0004', '0003', '0002', '0001'];

export const idDeDocumentoAprobado = (numero: string): string => `clf-documento-${numero}`;

const DOCUMENTOS_APROBADOS: SolicitudClasificador[] = NUMEROS_DE_DOCUMENTOS_APROBADOS.map((numero) => ({
  ...ejemploRree(numero, ESTADO.APROBADO, APROBACION_COMPLETA),
  id: idDeDocumentoAprobado(numero),
}));

const ejemploDgpp = (numero: string, estado: EstadoSolicitudClasificador, tipoAccion = 'Creación'): SolicitudClasificador => {
  const verificada = accion('creator', ESTADO.VERIFICADO, 'Ana Torres Díaz', '09:30:00');
  const acciones =
    estado === ESTADO.APROBADO
      ? [verificada, aprobacionDelSistema('15/06/2026   09:30:00')]
      : estado === ESTADO.ELIMINADO ? [accion('creator', ESTADO.ELIMINADO, 'Ana Torres Díaz', '09:45:00')] : [];
  return {
    ...ejemplo(numero, estado, tipoAccion),
    id: `clf-ejemplo-dgpp-${numero}`,
    flujo: 'dgpp',
    elaboradoPor: 'Ana Torres Díaz',
    fechaElaboracion: '15/06/2026   09:00:00',
    acciones,
    ...(tipoAccion === 'Modificación' ? { registros: REGISTROS_MODIFICADOS_DGPP } : {}),
  };
};

/**
 * Bandejas de quien crea en la DGPP, con solicitudes de creación y de modificación: Borradores (elaborada), Papelera
 * (eliminada) y la aprobada por el sistema, que se ve en Enviados y en Recibidos.
 */
const EJEMPLOS_DGPP: SolicitudClasificador[] = [
  ejemploDgpp('0008', ESTADO.ELIMINADO, 'Modificación'),
  ejemploDgpp('0007', ESTADO.APROBADO, 'Modificación'),
  ejemploDgpp('0006', ESTADO.APROBADO, 'Modificación'),
  ejemploDgpp('0005', ESTADO.ELABORADO, 'Modificación'),
  ejemploDgpp('0004', ESTADO.ELIMINADO),
  ejemploDgpp('0003', ESTADO.APROBADO),
  ejemploDgpp('0002', ESTADO.APROBADO),
  ejemploDgpp('0001', ESTADO.ELABORADO),
];

/** Si quien crea en la DGPP se queda sin un tipo de solicitud en alguna bandeja, se repone un ejemplo. */
function conBandejasDgpp(lista: SolicitudClasificador[]): SolicitudClasificador[] {
  const completa = [...lista];
  for (const tipoAccion of ['Creación', 'Modificación']) {
    // La aprobada cubre a la vez «Enviados» y «Recibidos».
    for (const estado of [ESTADO.ELABORADO, ESTADO.APROBADO, ESTADO.ELIMINADO]) {
      if (completa.some((s) => s.flujo === 'dgpp' && s.tipoAccion === tipoAccion && s.estado === estado)) continue;
      const numero = String(completa.reduce((max, s) => Math.max(max, Number(s.numero) || 0), 0) + 1).padStart(4, '0');
      completa.push({ ...ejemploDgpp(numero, estado, tipoAccion), id: `clf-ejemplo-dgpp-bandeja-${numero}` });
    }
  }
  return completa;
}

/** Los ejemplos de los recorridos con bandejas propias. */
const EJEMPLOS_CON_FLUJO: SolicitudClasificador[] = [...EJEMPLOS_DE_BANDEJA, ...DOCUMENTOS_APROBADOS, ...EJEMPLOS_DGPP];

/**
 * Solicitudes de ejemplo con las que arranca el navegador: en el MEF, una por sección de la Bandeja (Borradores,
 * Enviados, Recibidos y Papelera); en Relaciones Exteriores, lo mismo para el creador.
 */
export const SOLICITUDES_CLASIFICADOR_DE_EJEMPLO: SolicitudClasificador[] = [
  ejemplo('0004', ESTADO.ELIMINADO, 'Modificación'),
  ejemplo('0003', ESTADO.APROBADO),
  ejemplo('0002', ESTADO.VERIFICADO),
  ejemplo('0001', ESTADO.ELABORADO),
  ...EJEMPLOS_CON_FLUJO,
].map(conRegistroNuevo);

/**
 * Suma los ejemplos de Relaciones Exteriores y de la DGPP a lo que el navegador ya tenía guardado, sin tocar esas solicitudes.
 * Si el correlativo de un ejemplo de bandeja ya está usado en ese recorrido, toma el siguiente libre; los de la pestaña
 * Documentos conservan el suyo, que es el que se lista ahí.
 */
function conEjemplosRree(guardadas: SolicitudClasificador[]): SolicitudClasificador[] {
  if (guardadas.length === 0) return guardadas;
  const lista = [...guardadas];
  for (const nueva of [...EJEMPLOS_CON_FLUJO].reverse()) {
    if (lista.some((s) => s.id === nueva.id)) continue;
    const usado = !nueva.id.startsWith('clf-documento-') && lista.some((s) => s.flujo === nueva.flujo && s.numero === nueva.numero);
    const mayor = Math.max(...lista.map((s) => Number(s.numero) || 0));
    lista.push(usado ? { ...nueva, numero: String(mayor + 1).padStart(4, '0') } : nueva);
  }
  return lista.map(conRegistroNuevo);
}

/** Suma el registro «Nuevo» a las solicitudes de ejemplo que siguen esperando al Revisor, al Evaluador o al Aprobador. */
function conRegistroNuevo(s: SolicitudClasificador): SolicitudClasificador {
  const registros = s.registros ?? [];
  if (s.estado !== EJEMPLOS_CON_REGISTRO_NUEVO[s.id] || registros.some((r) => r.nuevo)) return s;
  return { ...s, registros: [...registros, { ...REGISTRO_NUEVO_DE_EJEMPLO, id: `reg-${registros.length + 1}` }] };
}

/** Lo guardado antes como «Evaluado» ahora es «Validado». */
function conEstadosVigentes(s: SolicitudClasificador): SolicitudClasificador {
  const vigente = (estado: string) => (estado === 'Evaluado' ? 'Validado' : (estado as EstadoSolicitudClasificador));
  const pasos = (lista?: AccionFlujo[]) => lista?.map((p) => ({ ...p, estado: vigente(p.estado) }));
  return {
    ...s,
    estado: vigente(s.estado),
    ...(s.acciones ? { acciones: pasos(s.acciones) } : {}),
    ...(s.historial ? { historial: pasos(s.historial) } : {}),
  };
}

/** Bandejas del Revisor, del Evaluador y del Aprobador, con el ejemplo que repone cada una si queda vacía. */
const BANDEJAS_QUE_NO_QUEDAN_VACIAS: { rol: UserRole; seccion: 'Recibidos' | 'Enviados'; estado: EstadoSolicitudClasificador; acciones: AccionFlujo[]; tipoAccion?: 'Creación' | 'Modificación' }[] = [
  ...(['Creación', 'Modificación'] as const).flatMap((tipoAccion) => [
    { rol: 'reviewer' as const, seccion: 'Recibidos' as const, estado: ESTADO.VERIFICADO, acciones: [VERIFICADA_POR_CREADOR], tipoAccion },
    { rol: 'evaluator' as const, seccion: 'Recibidos' as const, estado: 'Revisado' as const, acciones: APROBACION_COMPLETA.slice(0, 2), tipoAccion },
    { rol: 'approver' as const, seccion: 'Recibidos' as const, estado: 'Validado' as const, acciones: APROBACION_COMPLETA.slice(0, 3), tipoAccion },
  ]),
  { rol: 'reviewer', seccion: 'Enviados', estado: 'Revisado', acciones: APROBACION_COMPLETA.slice(0, 2) },
  { rol: 'evaluator', seccion: 'Enviados', estado: 'Validado', acciones: APROBACION_COMPLETA.slice(0, 3) },
];

/**
 * Modificación de ejemplo repuesta para que «Recibidos» no quede vacío: a quien ya figura en su recorrido no se le
 * muestra como enviada, salvo que la haya atendido de verdad.
 */
const esEnvioSembrado = (s: SolicitudClasificador, rol: UserRole): boolean =>
  s.id.startsWith('clf-ejemplo-bandeja-') &&
  s.tipoAccion === 'Modificación' &&
  !!s.acciones?.filter((a) => a.rol === rol).every((a) => APROBACION_COMPLETA.some((previa) => JSON.stringify(previa) === JSON.stringify(a)));

/** Lo que entra en «Recibidos» o «Enviados» de quien revisa o evalúa en Relaciones Exteriores. */
function estaEnBandejaRree(s: SolicitudClasificador, rol: UserRole, seccion: 'Recibidos' | 'Enviados'): boolean {
  if (s.flujo !== 'rree') return false;
  if (seccion === 'Recibidos') return s.estado === PENDIENTE_DE[rol];
  const estados = ESTADOS_DE_ENVIADOS[rol];
  return !!s.acciones?.some((a) => a.rol === rol) && (!estados || estados.includes(s.estado)) && !esEnvioSembrado(s, rol);
}

/**
 * Para la demostración: en «Recibidos», el Revisor, el Evaluador y el Aprobador siempre tienen una solicitud de creación
 * y otra de modificación; el Revisor y el Evaluador, además, algo en «Enviados». Si ya atendieron todo, se suma una solicitud de ejemplo con el siguiente correlativo. Solo donde hay ejemplos cargados.
 */
function conBandejasAtendidas(lista: SolicitudClasificador[]): SolicitudClasificador[] {
  if (!lista.some((s) => s.id.startsWith('clf-ejemplo-'))) return lista;
  const completa = [...lista];
  for (const { rol, seccion, estado, acciones, tipoAccion } of BANDEJAS_QUE_NO_QUEDAN_VACIAS) {
    if (completa.some((s) => estaEnBandejaRree(s, rol, seccion) && (!tipoAccion || s.tipoAccion === tipoAccion))) continue;
    const mayor = completa.reduce((max, s) => Math.max(max, Number(s.numero) || 0), 0);
    const numero = String(mayor + 1).padStart(4, '0');
    const nueva = { ...ejemploRree(numero, estado, acciones), id: `clf-ejemplo-bandeja-${numero}`, tipoAccion: tipoAccion ?? 'Creación' };
    // Lo que está por atender lleva un registro «Nuevo», para poder observarlo.
    const registros =
      tipoAccion === 'Modificación'
        ? REGISTROS_MODIFICADOS_DE_EJEMPLO
        : seccion === 'Enviados' && estado === 'Validado' ? nueva.registros : [...(nueva.registros ?? []), REGISTRO_NUEVO_DE_EJEMPLO];
    completa.push({ ...nueva, registros });
  }
  return conBandejasDgpp(completa);
}

/** Las modificaciones de ejemplo de la DGPP guardadas sin entidad toman el formato actual. */
function conEjemploDgppVigente(s: SolicitudClasificador): SolicitudClasificador {
  const antiguo = s.id.startsWith('clf-ejemplo-dgpp-') && s.tipoAccion === 'Modificación' && !s.registros?.[0]?.entidad;
  return antiguo ? { ...s, registros: REGISTROS_MODIFICADOS_DGPP } : s;
}

/** Lo que la DGPP dejó Verificado antes de existir la aprobación automática se aprueba al leerlo. */
function conAprobacionDelSistema(s: SolicitudClasificador): SolicitudClasificador {
  if (s.flujo !== 'dgpp' || s.estado !== ESTADO.VERIFICADO) return s;
  const aprobacion = aprobacionDelSistema(s.acciones?.at(-1)?.fecha ?? s.fecha);
  return { ...s, estado: aprobacion.estado, acciones: [...(s.acciones ?? []), aprobacion], historial: [...historialDeSolicitud(s), aprobacion] };
}

/** Lo guardado en el navegador; si no hay nada guardado todavía, los ejemplos. */
function leer(): SolicitudClasificador[] {
  try {
    const crudo = localStorage.getItem(CLAVE_SOLICITUDES_CLASIFICADOR);
    if (crudo === null) return SOLICITUDES_CLASIFICADOR_DE_EJEMPLO;
    const datos: unknown = JSON.parse(crudo);
    return Array.isArray(datos) ? conEjemplosRree((datos as SolicitudClasificador[]).map(conEstadosVigentes).map(conAprobacionDelSistema).map(conEjemploDgppVigente)) : [];
  } catch {
    return [];
  }
}

/**
 * Solicitudes del clasificador programático, guardadas en el navegador (no hay backend para este proceso): «Grabar» la
 * deja Elaborada (Borradores del creador), «Verificar y enviar» la pasa a Verificada (Enviados del creador y Recibidos
 * del aprobador; en Relaciones Exteriores, del revisor, y de ahí al evaluador y al aprobador) y «Eliminar» la manda a la Papelera. Arranca con solicitudes de ejemplo. Expone también
 * los contadores del menú de la Bandeja.
 */
@Injectable({ providedIn: 'root' })
export class ClasificadorSolicitudesService {
  private readonly lista = signal<SolicitudClasificador[]>(conBandejasAtendidas(leer()));

  readonly solicitudes = this.lista.asReadonly();

  private contar(estado: EstadoSolicitudClasificador) {
    return computed(() => this.lista().filter((s) => s.estado === estado).length);
  }

  readonly borradoresCount = this.contar(ESTADO.ELABORADO);
  /** Verificadas: son los Enviados del creador y los Recibidos del aprobador. */
  readonly verificadasCount = this.contar(ESTADO.VERIFICADO);
  readonly papeleraCount = this.contar(ESTADO.ELIMINADO);
  /** Con la respuesta del aprobador (Aprobado, Observado, Rechazado): Recibidos del creador y Enviados del aprobador. */
  readonly respuestasCount = computed(() => this.lista().filter((s) => (ESTADOS_RESPUESTA_APROBADOR as string[]).includes(s.estado)).length);

  buscar(id: string): SolicitudClasificador | undefined {
    return this.lista().find((s) => s.id === id);
  }

  /** Lo que cada rol ve en cada sección de la Bandeja. Cada recorrido ve solo sus solicitudes. */
  bandeja(rol: UserRole, entidadId: string | null | undefined, seccion: string): SolicitudClasificador[] {
    const flujo = flujoDe(rol, entidadId);
    const propias = this.lista().filter((s) => s.flujo === flujo);
    const en = (...estados: EstadoSolicitudClasificador[]) => propias.filter((s) => estados.includes(s.estado));
    const respondidas = en(...ESTADOS_RESPUESTA_APROBADOR);

    if (flujo === 'rree' && PENDIENTE_DE[rol]) {
      if (seccion !== 'Recibidos' && seccion !== 'Enviados') return [];
      return propias.filter((x) => estaEnBandejaRree(x, rol, seccion));
    }
    if (rol === 'approver') {
      if (seccion === 'Recibidos') return en(ESTADO.VERIFICADO);
      if (seccion === 'Enviados') return respondidas;
      return [];
    }
    if (seccion === 'Recibidos') return respondidas;
    // La DGPP conserva en «Enviados» lo que verificó, como lo envió, aunque el sistema ya lo haya aprobado.
    if (seccion === 'Enviados' && flujo === 'dgpp') {
      return en(ESTADO.VERIFICADO, ESTADO.APROBADO).map((s) => ({ ...s, estado: ESTADO.VERIFICADO }));
    }
    if (seccion === 'Enviados') return en(ESTADO.VERIFICADO, 'Revisado', 'Validado').filter((s) => !esEnvioSembrado(s, 'creator'));
    if (seccion === 'Borradores') return en(ESTADO.ELABORADO);
    if (seccion === 'Papelera') return en(ESTADO.ELIMINADO);
    return propias;
  }

  /** Cambia el estado y deja constancia de quién lo hizo. Verificar y enviar empieza una vuelta nueva. */
  registrarAccion(id: string, accion: AccionFlujo): void {
    this.actualizar(
      this.lista().map((s) =>
        s.id === id
          ? {
              ...s,
              estado: accion.estado,
              acciones: accion.estado === ESTADO.VERIFICADO ? [accion] : [...(s.acciones ?? []), accion],
              historial: [...historialDeSolicitud(s), accion],
            }
          : s,
      ),
    );
  }

  /** Siguiente correlativo: sigue al mayor ya usado, aunque esa solicitud esté en la Papelera. */
  siguienteNumero(): string {
    const mayor = this.lista().reduce((max, s) => Math.max(max, Number(s.numero) || 0), 0);
    return String(mayor + 1).padStart(4, '0');
  }

  /** Inserta la solicitud o, si ya existe, la actualiza. */
  guardar(solicitud: SolicitudClasificador): void {
    const existe = this.lista().some((s) => s.id === solicitud.id);
    this.actualizar(existe ? this.lista().map((s) => (s.id === solicitud.id ? { ...s, ...solicitud } : s)) : [solicitud, ...this.lista()]);
  }

  /** Con `quien`, el cambio queda en el historial. */
  cambiarEstado(id: string, estado: EstadoSolicitudClasificador, quien?: Pick<AccionFlujo, 'rol' | 'por' | 'fecha'>): void {
    this.actualizar(
      this.lista().map((s) =>
        s.id === id ? { ...s, estado, ...(quien ? { historial: [...historialDeSolicitud(s), { ...quien, estado }] } : {}) } : s,
      ),
    );
  }

  /** Vuelve a las solicitudes de ejemplo y olvida lo grabado. */
  reiniciar(): void {
    try {
      localStorage.removeItem(CLAVE_SOLICITUDES_CLASIFICADOR);
    } catch {
      // Sin almacenamiento disponible: basta con reponer lo que hay en memoria.
    }
    this.lista.set(conBandejasAtendidas(leer()));
  }

  /** Carga solicitudes solo en memoria, sin tocar el navegador (ejemplos del catálogo y pruebas). */
  cargarDeMuestra(solicitudes: SolicitudClasificador[]): void {
    this.lista.set(solicitudes);
  }

  private actualizar(cambiada: SolicitudClasificador[]): void {
    const lista = conBandejasAtendidas(cambiada);
    this.lista.set(lista);
    try {
      localStorage.setItem(CLAVE_SOLICITUDES_CLASIFICADOR, JSON.stringify(lista));
    } catch {
      // Sin almacenamiento disponible: la sesión sigue funcionando con lo que hay en memoria.
    }
  }
}
