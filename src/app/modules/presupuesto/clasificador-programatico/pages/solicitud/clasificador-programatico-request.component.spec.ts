import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';

import { PermissionService } from '../../../../../core/auth/permission.service';

import { NotificationsStateService } from '../../../../../core/realtime/notifications-state.service';
import { EstadoNotificacionesDeMuestra } from '../../../../../features/ui-kit/ejemplos/datos-de-muestra';
import { CLAVE_SOLICITUDES_CLASIFICADOR, ClasificadorSolicitudesService } from '../../../../../core/state/clasificador-solicitudes.service';
import { CADENAS_AC, CADENAS_AC_INVERSION, CADENAS_APNOP, CADENAS_APNOP_INVERSION, CADENAS_PP, CADENAS_PP_TODAS } from '../../models/cadenas-programaticas.mock';
import { ClasificadorProgramaticoRequestComponent } from './clasificador-programatico-request.component';

describe('ClasificadorProgramaticoRequestComponent · registro con PP', () => {
  let fixture: ComponentFixture<ClasificadorProgramaticoRequestComponent>;
  let pagina: ClasificadorProgramaticoRequestComponent;

  beforeEach(() => {
    localStorage.setItem(CLAVE_SOLICITUDES_CLASIFICADOR, '[]');
    TestBed.configureTestingModule({
      imports: [ClasificadorProgramaticoRequestComponent],
      providers: [provideRouter([]), { provide: NotificationsStateService, useClass: EstadoNotificacionesDeMuestra }],
    });
    fixture = TestBed.createComponent(ClasificadorProgramaticoRequestComponent);
    pagina = fixture.componentInstance;
    fixture.detectChanges();

    pagina.abrirPanel();
    pagina.marcarProceso('P', true);
    pagina.cambiarCategoria('PP');
  });

  it('el aviso del plazo de programación sale solo con Programación marcada', () => {
    const aviso = () =>
      Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('siaf-alert')).find((a) => a.textContent?.includes('plazo de programación')) ?? null;
    fixture.detectChanges();
    expect(aviso()).not.toBeNull();

    pagina.marcarProceso('P', false);
    pagina.marcarProceso('G', true);
    fixture.detectChanges();
    expect(aviso()).toBeNull();

    pagina.marcarProceso('P', true);
    fixture.detectChanges();
    expect(aviso()).not.toBeNull();
  });

  it('el bloque de la lupa dice «Seleccionar cadena» en PP y AC y «Seleccionar cadenas» en APNOP, con tres criterios', () => {
    const html = () => fixture.nativeElement as HTMLElement;
    const titulos = () => Array.from(html().querySelectorAll('h3')).map((h) => h.textContent?.trim());
    fixture.detectChanges();
    expect(titulos()).toContain('Seleccionar cadena');
    expect(titulos()).not.toContain('Buscar cadena');
    expect(html().querySelector('button[aria-label="Seleccionar cadena"]')).not.toBeNull();

    pagina.cambiarCategoria('AC');
    fixture.detectChanges();
    expect(titulos()).toContain('Seleccionar cadena');

    pagina.cambiarCategoria('APNOP');
    fixture.detectChanges();
    expect(titulos()).toContain('Seleccionar cadenas');
    expect(html().querySelector('button[aria-label="Seleccionar cadenas"]')).not.toBeNull();
    expect(pagina.opcionesCriterio.map((o) => o.label)).toEqual(['Seleccionar cadenas', 'Registrar cadena', 'Desde cadenas predeterminadas']);
    expect(pagina.criterio()).toBe('buscar');
  });

  describe('APNOP con «Registrar cadena»', () => {
    const html = () => fixture.nativeElement as HTMLElement;
    const titulos = () => Array.from(html().querySelectorAll('h3, h4')).map((h) => h.textContent?.trim());
    const boton = (nombre: string) => html().querySelector(`button[aria-label="${nombre}"]`) as HTMLButtonElement;
    const elegir = (panel: 'actividad' | 'finalidad' | 'funcional', id: string) => {
      pagina.abrirPanelRegistro(panel);
      pagina.elegirEnRegistro(
        (panel === 'actividad' ? pagina.actividadesRegistro : panel === 'finalidad' ? pagina.finalidadesRegistro : pagina.funcionalesRegistro).find((i) => i.id === id)!,
      );
      fixture.detectChanges();
    };

    beforeEach(() => {
      pagina.cambiarCategoria('APNOP');
      pagina.criterio.set('registrar');
      fixture.detectChanges();
    });

    it('muestra Actividad, la pregunta de finalidad y el clasificador funcional, con la lupa del funcional apagada', () => {
      expect(titulos()).toEqual(jasmine.arrayContaining(['Registrar cadena', 'Actividad', 'Clasificador funcional']));
      expect(titulos()).not.toContain('Finalidad');
      expect(html().textContent).toContain('No se ha seleccionado ningún tipo. Haga clic en el botón para realizar una selección.');
      expect(html().textContent).toContain('¿Seleccionar finalidad?');
      expect(boton('Seleccionar actividad').disabled).toBe(false);
      expect(boton('Seleccionar clasificador funcional').disabled).toBe(true);
      expect(pagina.puedeAceptar()).toBe(false);

      pagina.criterio.set('buscar');
      fixture.detectChanges();
      expect(titulos()).toContain('Seleccionar cadenas');
      expect(titulos()).not.toContain('Registrar cadena');
    });

    it('la actividad elegida queda en una card con código y nombre y apaga su lupa; la ✕ la quita', () => {
      elegir('actividad', 'rc-act-1');
      const tarjeta = html().querySelector('siaf-summary-card') as HTMLElement;
      expect(tarjeta.textContent).toContain('5003630');
      expect(tarjeta.textContent).toContain('DESARROLLO DE ACCIONES DE POLÍTICA EXTERIOR');
      expect(boton('Seleccionar actividad').disabled).toBe(true);
      expect(boton('Seleccionar clasificador funcional').disabled).toBe(false);

      (boton('Quitar actividad')).click();
      fixture.detectChanges();
      expect(html().querySelector('siaf-summary-card')).toBeNull();
      expect(boton('Seleccionar actividad').disabled).toBe(false);
      expect(boton('Seleccionar clasificador funcional').disabled).toBe(true);
    });

    it('el interruptor muestra el bloque Finalidad y, al apagarlo, descarta la finalidad elegida', () => {
      pagina.cambiarSeleccionarFinalidad(true);
      fixture.detectChanges();
      expect(titulos()).toContain('Finalidad');
      elegir('finalidad', 'rc-fin-1');
      expect(html().textContent).toContain('0041672');
      expect(boton('Seleccionar finalidad').disabled).toBe(true);

      pagina.cambiarSeleccionarFinalidad(false);
      fixture.detectChanges();
      expect(titulos()).not.toContain('Finalidad');
      expect(pagina.finalidadRegistro()).toBeNull();
    });

    it('Aceptar pide actividad, funcional y, con el interruptor encendido, la finalidad; agrega el registro', () => {
      elegir('actividad', 'rc-act-1');
      expect(pagina.puedeAceptar()).toBe(false);
      elegir('funcional', 'rc-fun-0');
      expect(html().textContent).toContain('02. RELACIONES EXTERIORES');
      expect(pagina.puedeAceptar()).toBe(true);

      pagina.cambiarSeleccionarFinalidad(true);
      expect(pagina.puedeAceptar()).toBe(false);
      elegir('finalidad', 'rc-fin-2');
      expect(pagina.puedeAceptar()).toBe(true);

      pagina.confirmarRegistro();
      const [registro] = pagina.registros();
      expect(registro.categoriaPresupuestaria).toBe('APNOP');
      expect(registro.estructura.actividad['codigo']).toBe('5003630');
      expect(registro.estructura.funcional['funcion']).toBe('02 Relaciones exteriores');
      expect(registro.finalidad?.['codigo']).toBe('0003305');
      expect(pagina.agregando()).toBe(false);
      expect(pagina.filasTabla()[0].finalidad).toBe('0003305');
      expect(pagina.filasTabla()[0].vigenciaGestion).toBe('Si');
    });
  });

  describe('APNOP con «Desde cadenas predeterminadas»', () => {
    const html = () => fixture.nativeElement as HTMLElement;
    const boton = (nombre: string) => html().querySelector(`button[aria-label="${nombre}"]`) as HTMLButtonElement;
    const elegir = (panel: 'actividad' | 'finalidad', id: string) => {
      pagina.abrirPanelRegistro(panel);
      pagina.elegirEnRegistro((panel === 'actividad' ? pagina.actividadesPredeterminadas : pagina.finalidadesPredeterminadas).find((i) => i.id === id)!);
      fixture.detectChanges();
    };

    beforeEach(() => {
      pagina.cambiarCategoria('APNOP');
      pagina.cambiarCriterio('predeterminadas');
      fixture.detectChanges();
    });

    it('vacío: Actividad predeterminada y Finalidad con su lupa, y el funcional con la lupa apagada', () => {
      expect(html().textContent).toContain('Registro desde cadena predeterminada');
      expect(html().textContent).toContain('No se ha seleccionado ningún registro. Haga clic en el botón para realizar una selección.');
      expect(html().textContent).not.toContain('¿Seleccionar finalidad?');
      expect(boton('Seleccionar actividad predeterminada').disabled).toBe(false);
      expect(boton('Seleccionar finalidad').disabled).toBe(false);
      expect(boton('Seleccionar clasificador funcional').disabled).toBe(true);
      expect(pagina.puedeAceptar()).toBe(false);
    });

    it('con datos: el funcional se asigna con la actividad, Aceptar agrega el registro y la ✕ de la actividad quita el funcional', () => {
      elegir('actividad', 'pd-act-1');
      expect(html().textContent).toContain('5000643');
      expect(html().textContent).toContain('02. RELACIONES EXTERIORES');
      expect(boton('Seleccionar actividad predeterminada').disabled).toBe(true);
      expect(pagina.puedeAceptar()).toBe(false);
      elegir('finalidad', 'pd-fin-1');
      expect(html().textContent).toContain('0043204');
      expect(pagina.puedeAceptar()).toBe(true);

      pagina.quitarDeRegistro('actividad');
      expect(pagina.funcionalRegistro()).toBeNull();
      expect(pagina.puedeAceptar()).toBe(false);

      elegir('actividad', 'pd-act-1');
      pagina.confirmarRegistro();
      const [registro] = pagina.registros();
      expect(registro.estructura.actividad['codigo']).toBe('5000643');
      expect(registro.finalidad?.['codigo']).toBe('0043204');
      expect(pagina.filasTabla()[0].finalidad).toBe('0043204');
    });

    it('cambiar de criterio descarta lo elegido', () => {
      elegir('actividad', 'pd-act-1');
      pagina.cambiarCriterio('buscar');
      expect(pagina.actividadRegistro()).toBeNull();
      expect(pagina.funcionalRegistro()).toBeNull();
    });
  });

  it('con el formulario de registro abierto, Cancelar, Grabar y Verificar y enviar quedan deshabilitados', () => {
    const botones = () =>
      ['Cancelar', 'Grabar', 'Verificar y enviar'].map((texto) => {
        const boton = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('siaf-solicitude-header button')).find((b) => b.textContent?.includes(texto));
        return (boton as HTMLButtonElement | undefined)?.disabled;
      });
    pagina.cerrarPanel();
    fixture.detectChanges();
    expect(botones()[0]).toBeFalse();

    pagina.abrirPanel();
    fixture.detectChanges();
    expect(botones()).toEqual([true, true, true]);

    pagina.cerrarPanel();
    fixture.detectChanges();
    expect(botones()[0]).toBeFalse();
  });

  describe('cambio de categoría presupuestaria', () => {
    const modal = () => (fixture.nativeElement as HTMLElement).querySelector('siaf-modal [role="dialog"], siaf-modal .siaf-modal-overlay');

    it('sin datos ingresados cambia directo, sin modal', () => {
      pagina.cambiarCategoria('PP');
      pagina.pedirCambioCategoria('AC');
      fixture.detectChanges();
      expect(pagina.categoria()).toBe('AC');
      expect(pagina.categoriaPendiente()).toBeNull();
      expect(modal()).toBeNull();
    });

    it('con datos pide confirmación: Cancelar conserva todo y Aceptar cambia y descarta', () => {
      pagina.cambiarCategoria('APNOP');
      pagina.elegirCadenas(CADENAS_PP.slice(0, 1));
      expect(pagina.hayDatosIngresados()).toBeTrue();

      pagina.pedirCambioCategoria('AC');
      fixture.detectChanges();
      expect(pagina.categoria()).toBe('APNOP');
      expect(pagina.categoriaPendiente()).toBe('AC');
      expect(modal()).not.toBeNull();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('¿Quieres cambiar la Categoría presupuestaria?');
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Perderá todos los datos posteriores ingresados.');

      pagina.cancelarCambioCategoria();
      fixture.detectChanges();
      expect(pagina.categoria()).toBe('APNOP');
      expect(pagina.cadenasElegidas().length).toBe(1);
      expect(pagina.categoriaPendiente()).toBeNull();

      pagina.pedirCambioCategoria('AC');
      pagina.confirmarCambioCategoria();
      fixture.detectChanges();
      expect(pagina.categoria()).toBe('AC');
      expect(pagina.cadenasElegidas().length).toBe(0);
      expect(pagina.categoriaPendiente()).toBeNull();
    });

    it('lo elegido en «Registrar cadena» también cuenta como datos', () => {
      pagina.cambiarCategoria('APNOP');
      pagina.cambiarCriterio('registrar');
      expect(pagina.hayDatosIngresados()).toBeFalse();
      pagina.abrirPanelRegistro('actividad');
      pagina.elegirEnRegistro(pagina.actividadesRegistro[0]);
      expect(pagina.hayDatosIngresados()).toBeTrue();
    });
  });

  it('la unidad ejecutora es la del Ministerio de Relaciones Exteriores', () => {
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('111110008001 MINISTERIO DE RELACIONES EXTERIORES - SECRETARÍA GENERAL');
  });

  it('Aceptar solo se activa con cadenas elegidas y sin filas marcadas en su tabla', () => {
    expect(pagina.puedeAceptar()).toBe(false);
    pagina.elegirCadenas(CADENAS_PP.slice(0, 2));
    expect(pagina.puedeAceptar()).toBe(true);
    pagina.cadenasMarcadas.set([CADENAS_PP[0].id]);
    expect(pagina.puedeAceptar()).toBe(false);
  });

  it('Aceptar agrega una fila por cadena, con códigos y finalidad «-»', () => {
    pagina.elegirCadenas(CADENAS_PP.slice(0, 2));
    pagina.confirmarRegistro();

    expect(pagina.agregando()).toBe(false);
    expect(pagina.filasTabla().map(({ id, ...fila }) => fila)).toEqual([
      { categoria: 'PP', programa: '0062', tipoProducto: 'PRODUCTO', producto: '3000144', tipoActividad: 'ACTIVIDAD', actividad: '5004339', finalidad: '-', funcion: '02', division: '002', grupo: '0002', vigenciaProgramacion: 'Si', vigenciaGestion: 'Si', vigenciaEvaluacion: 'Si', estado: 'Si', fechaDesde: '-' },
      { categoria: 'PP', programa: '0062', tipoProducto: 'PRODUCTO', producto: '3000260', tipoActividad: 'ACTIVIDAD', actividad: '5002719', finalidad: '-', funcion: '02', division: '002', grupo: '0002', vigenciaProgramacion: 'Si', vigenciaGestion: 'Si', vigenciaEvaluacion: 'Si', estado: 'Si', fechaDesde: '-' },
    ]);
    expect(pagina.cadenasElegidas()).toEqual([]);
    expect(pagina.saveDisabled()).toBe(false);
  });

  it('abre el detalle de un registro y la flecha vuelve a la solicitud con los registros intactos', () => {
    pagina.elegirCadenas(CADENAS_PP.slice(0, 2));
    pagina.confirmarRegistro();
    const id = pagina.filasTabla()[1].id;

    pagina.abrirDetalleRegistro(id);
    expect(pagina.registroDetalle()?.cadenaId).toBe(CADENAS_PP[1].id);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('siaf-registro-detalle')).not.toBeNull();

    pagina.cerrarDetalleRegistro();
    fixture.detectChanges();
    expect(pagina.registroDetalle()).toBeNull();
    expect(pagina.filasTabla().length).toBe(2);
  });

  describe('Creación: aviso y «Ver clasificador programático»', () => {
    const html = () => fixture.nativeElement as HTMLElement;
    const guardarOtraSolicitud = () =>
      TestBed.inject(ClasificadorSolicitudesService).guardar({
        id: 'otra', numero: '0001', tipoDocumento: 'Solicitud de clasificador programático', tipoAccion: 'Creación', estado: 'Elaborado',
        fecha: '15/06/2026', entidadCodigo: '0001', entidad: 'Ministerio de Economía y Finanzas',
      });

    it('con la primera solicitud de creación muestra «Apertura del clasificador programático» y no la tarjeta para ver el clasificador', () => {
      fixture.detectChanges();
      const aviso = html().querySelector('siaf-alert')?.textContent;
      expect(aviso).toContain('Apertura del clasificador programático');
      expect(aviso).toContain('esta primera solicitud de creación se generará');
      expect(html().textContent).not.toContain('Ver clasificador programático');
    });

    it('si ya hay otra solicitud guardada muestra «Administración del clasificador» y la tarjeta para ver el clasificador', () => {
      guardarOtraSolicitud();
      fixture.detectChanges();
      expect(html().querySelector('siaf-alert')?.textContent).toContain('Administración del clasificador');
      expect(html().textContent).toContain('Ver clasificador programático');
    });

    it('al grabar esta solicitud sigue siendo la primera: el aviso no cambia', () => {
      pagina.abrirPanel();
      pagina.marcarProceso('P', true);
      pagina.cambiarCategoria('PP');
      pagina.elegirCadenas(CADENAS_PP.slice(0, 1));
      pagina.confirmarRegistro();
      pagina.onConfirmarGrabar();
      fixture.detectChanges();
      expect(pagina.esPrimeraCreacion).toBeTrue();
    });

    it('la × cierra el aviso y la tarjeta se queda', () => {
      guardarOtraSolicitud();
      fixture.detectChanges();
      pagina.avisoCreacionVisible.set(false);
      fixture.detectChanges();
      expect(html().textContent).not.toContain('Administración del clasificador');
      expect(html().textContent).toContain('Ver clasificador programático');
    });

    it('la flecha abre el panel «Ver clasificador programático» sin salir de la solicitud', () => {
      const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      expect(pagina.verClasificadorAbierto()).toBe(false);
      pagina.verClasificador();
      expect(pagina.verClasificadorAbierto()).toBe(true);
      expect(navegar).not.toHaveBeenCalled();
    });
  });

  describe('bandejas', () => {
    let solicitudes: ClasificadorSolicitudesService;

    beforeEach(() => {
      solicitudes = TestBed.inject(ClasificadorSolicitudesService);
      spyOn(pagina, 'regresar');
      pagina.elegirCadenas(CADENAS_PP.slice(0, 1));
      pagina.confirmarRegistro();
    });

    it('Grabar deja la solicitud Elaborada, con número 0001 y Creación', () => {
      pagina.onConfirmarGrabar();
      expect(solicitudes.solicitudes().map((s) => [s.numero, s.tipoAccion, s.estado])).toEqual([['0001', 'Creación', 'Elaborado']]);
      expect(solicitudes.borradoresCount()).toBe(1);
    });

    it('Editar y volver a grabar actualiza la misma solicitud, sin otro número', () => {
      pagina.onConfirmarGrabar();
      pagina.editar();
      pagina.onConfirmarGrabar();
      expect(solicitudes.solicitudes().length).toBe(1);
      expect(pagina.numeroDocumento()).toBe('0001');
    });

    it('Verificar y enviar deja la solicitud abierta, en solo lectura y con «Verificado por»', () => {
      pagina.onConfirmarGrabar();
      pagina.onConfirmarVerificar();
      fixture.detectChanges();
      expect(pagina.regresar).not.toHaveBeenCalled();
      expect(pagina.headerState()).toBe('verified');
      const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(texto).toContain('Verificado por');
      expect(texto).toContain('Elaborado por');
      expect(texto).toContain('Verificado');
      expect(texto).not.toContain('Verificar y enviar');
    });

    it('Eliminar una solicitud elaborada abre el modal y, al aceptar, la deja en pantalla como Eliminado', () => {
      pagina.onConfirmarGrabar();
      fixture.detectChanges();
      expect(pagina.headerState()).toBe('elaborated');
      const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(texto()).toContain('Eliminar');
      expect(texto()).toContain('Editar');
      expect(texto()).toContain('Verificar y enviar');

      pagina.modalEliminar.set(true);
      fixture.detectChanges();
      expect(texto()).toContain('¿Eliminar solicitud?');

      pagina.onConfirmarEliminar();
      fixture.detectChanges();
      expect(pagina.regresar).not.toHaveBeenCalled();
      expect(pagina.headerState()).toBe('deleted');
      expect(solicitudes.solicitudes()[0].estado).toBe('Eliminado');
      expect(solicitudes.papeleraCount()).toBe(1);
      expect(texto()).toContain('Eliminado');
      expect(texto()).not.toContain('Verificar y enviar');
      expect(texto()).not.toContain('Editar');
    });

    it('Verificar y enviar la pasa a Verificada y Eliminar, a la Papelera', () => {
      pagina.onConfirmarGrabar();
      pagina.onConfirmarVerificar();
      expect(solicitudes.verificadasCount()).toBe(1);
      expect(solicitudes.borradoresCount()).toBe(0);

      pagina.onConfirmarEliminar();
      expect(solicitudes.papeleraCount()).toBe(1);
    });
  });

  describe('borrar registros', () => {
    beforeEach(() => {
      pagina.elegirCadenas(CADENAS_PP.slice(0, 3));
      pagina.confirmarRegistro();
    });

    it('quita los registros marcados y limpia las marcas', () => {
      const [primero, , tercero] = pagina.filasTabla();
      pagina.marcarFila(primero.id, true);
      pagina.marcarFila(tercero.id, true);
      pagina.borrarRegistrosMarcados();

      expect(pagina.filasTabla().map((f) => f.actividad)).toEqual(['5002719']);
      expect(pagina.filasMarcadas()).toEqual([]);
      expect(pagina.saveDisabled()).toBe(false);
    });

    it('al borrar todos desactiva Grabar y vacía el buscador', () => {
      pagina.buscarRegistros('0062');
      pagina.marcarTodas(true);
      pagina.borrarRegistrosMarcados();

      expect(pagina.filasTabla()).toEqual([]);
      expect(pagina.saveDisabled()).toBe(true);
      expect(pagina.busquedaRegistros()).toBe('');
    });

    it('la cadena de un registro borrado se puede volver a agregar', () => {
      pagina.marcarFila(pagina.filasTabla()[0].id, true);
      pagina.borrarRegistrosMarcados();

      pagina.abrirPanel();
      pagina.marcarProceso('P', true);
      pagina.cambiarCategoria('PP');
      pagina.elegirCadenas([CADENAS_PP[0]]);
      pagina.confirmarRegistro();

      expect(pagina.filasTabla().map((f) => f.actividad)).toEqual(['5002719', '5006182', '5004339']);
    });

    it('la papelera no aparece con la solicitud Elaborada', () => {
      const papelera = () => (fixture.nativeElement as HTMLElement).querySelector('siaf-table-controls button[aria-label="Borrar"]');
      pagina.marcarFila(pagina.filasTabla()[0].id, true);
      fixture.detectChanges();
      expect(papelera()).not.toBeNull();

      pagina.elaborado.set(true);
      fixture.detectChanges();
      expect(papelera()).toBeNull();
    });
  });

  it('con AC también agrega una fila por cadena, con «-» en Programa e Inversión', () => {
    pagina.cambiarCategoria('AC');
    pagina.elegirCadenas(CADENAS_AC.slice(0, 2));
    expect(pagina.puedeAceptar()).toBe(true);
    pagina.confirmarRegistro();

    expect(pagina.filasTabla().map(({ id, ...fila }) => fila)).toEqual([
      { categoria: 'AC', programa: '-', tipoProducto: '-', producto: '-', tipoActividad: 'ACTIVIDAD', actividad: '5000001', finalidad: '-', funcion: '02', division: '006', grupo: '0005', vigenciaProgramacion: 'Si', vigenciaGestion: 'Si', vigenciaEvaluacion: 'Si', estado: 'Si', fechaDesde: '-' },
      { categoria: 'AC', programa: '-', tipoProducto: '-', producto: '-', tipoActividad: 'ACTIVIDAD', actividad: '5000002', finalidad: '-', funcion: '02', division: '006', grupo: '0007', vigenciaProgramacion: 'Si', vigenciaGestion: 'Si', vigenciaEvaluacion: 'Si', estado: 'Si', fechaDesde: '-' },
    ]);
  });

  it('la tabla mezcla registros de PP, AC y APNOP, en el orden en que se agregan', () => {
    const agregar = (categoria: string, cadenas: typeof CADENAS_PP) => {
      pagina.abrirPanel();
      pagina.marcarProceso('P', true);
      pagina.cambiarCategoria(categoria);
      expect(pagina.usaCadenas()).toBe(true);
      pagina.elegirCadenas(cadenas);
      pagina.confirmarRegistro();
    };
    const inversionPp = CADENAS_PP_TODAS.filter((c) => c.tipo === 'inversion').slice(0, 2);

    agregar('PP', CADENAS_PP.slice(0, 2));
    agregar('PP', inversionPp);
    agregar('AC', CADENAS_AC.slice(0, 2));
    agregar('AC', CADENAS_AC_INVERSION.slice(0, 2));
    agregar('APNOP', CADENAS_APNOP.slice(0, 1));
    agregar('APNOP', CADENAS_APNOP_INVERSION.slice(0, 1));

    expect(pagina.filasTabla().map((f) => [f.categoria, f.programa, f.producto, f.actividad, f.funcion, f.division, f.grupo].join(' '))).toEqual([
      'PP 0062 3000144 5004339 02 002 0002',
      'PP 0062 3000260 5002719 02 002 0002',
      'PP 0133 2732524 0000420 02 002 0002',
      'PP 0133 2732524 0000426 02 002 0002',
      'AC - - 5000001 02 006 0005',
      'AC - - 5000002 02 006 0007',
      'AC - 2355382 0000420 03 006 0010',
      'AC - 2355382 0000424 03 006 0010',
      'APNOP - - 5000643 02 002 0002',
      'APNOP - 2355896 0000158 17 054 0123',
    ]);
  });

  it('con APNOP, Aceptar se activa con una cadena elegida', () => {
    pagina.cambiarCategoria('APNOP');
    expect(pagina.puedeAceptar()).toBe(false);
    pagina.elegirCadenas(CADENAS_APNOP.slice(0, 1));
    expect(pagina.puedeAceptar()).toBe(true);
  });

  it('volver a buscar suma las cadenas a las ya elegidas, sin repetir', () => {
    pagina.elegirCadenas(CADENAS_PP.slice(0, 2));
    pagina.elegirCadenas([CADENAS_PP[1], CADENAS_PP[3]]);
    expect(pagina.cadenasElegidas().map((c) => c.id)).toEqual([CADENAS_PP[0].id, CADENAS_PP[1].id, CADENAS_PP[3].id]);
  });

  it('no repite las cadenas que ya están en la tabla', () => {
    pagina.elegirCadenas(CADENAS_PP.slice(0, 2));
    pagina.confirmarRegistro();

    pagina.abrirPanel();
    pagina.marcarProceso('P', true);
    pagina.cambiarCategoria('PP');
    pagina.elegirCadenas([CADENAS_PP[0], CADENAS_PP[3]]);
    pagina.confirmarRegistro();

    expect(pagina.filasTabla().map((f) => f.actividad)).toEqual(['5004339', '5002719', '5005219']);
  });
});

describe('ClasificadorProgramaticoRequestComponent · observaciones del Revisor', () => {
  it('observar un registro lo guarda y bloquea Revisar y Rechazar hasta quitarlo', () => {
    localStorage.removeItem(CLAVE_SOLICITUDES_CLASIFICADOR);
    TestBed.configureTestingModule({
      imports: [ClasificadorProgramaticoRequestComponent],
      providers: [
        provideRouter([]),
        { provide: NotificationsStateService, useClass: EstadoNotificacionesDeMuestra },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ id: 'clf-ejemplo-0006' }) } } },
      ],
    });
    TestBed.inject(PermissionService).setRole('reviewer');
    const fixture = TestBed.createComponent(ClasificadorProgramaticoRequestComponent);
    const pagina = fixture.componentInstance;
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(pagina.puedeRevisar()).toBeTrue();
    expect(el.querySelector('siaf-badge')?.textContent).toContain('Nuevo');
    expect(el.querySelector('button[aria-label="Descargar"]')).not.toBeNull();

    pagina.marcarFila('reg-1', true);
    pagina.observarMarcados();
    pagina.textoObservacion.set('La relación no es adecuada.');
    pagina.guardarObservacion();
    fixture.detectChanges();
    expect(pagina.bloqueadaPorObservaciones()).toBeTrue();
    expect(TestBed.inject(ClasificadorSolicitudesService).buscar('clf-ejemplo-0006')!.registros![0].observacion).toBe('La relación no es adecuada.');
    expect(el.querySelector('button[aria-label="Ver observación"]')).not.toBeNull();

    pagina.abrirObservarSolicitud();
    expect(pagina.comentario()).toBe('La relación no es adecuada.');
    pagina.cerrarModalesDeRespuesta();

    pagina.abrirObservacion('reg-1');
    pagina.quitarObservacion();
    expect(pagina.bloqueadaPorObservaciones()).toBeFalse();
    localStorage.removeItem(CLAVE_SOLICITUDES_CLASIFICADOR);
  });
});

