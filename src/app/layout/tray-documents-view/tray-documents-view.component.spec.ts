import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter , Router } from '@angular/router';

import { CurrentUserService } from '../../core/auth/current-user.service';
import { PermissionService } from '../../core/auth/permission.service';
import { ClasificadorSolicitudesService } from '../../core/state/clasificador-solicitudes.service';
import { SolicitudesStateService } from '../../core/state/solicitudes-state.service';
import { PROVEEDORES_SHELL_DE_MUESTRA, sembrarSesionDeMuestra } from '../../features/ui-kit/ejemplos/datos-de-muestra';
import { TrayDocumentsViewComponent } from './tray-documents-view.component';

/** La bandeja con la sesión y los documentos de muestra del catálogo: Borradores del creador (dos solicitudes de clasificador elaboradas). */
describe('TrayDocumentsViewComponent', () => {
  let fixture: ComponentFixture<TrayDocumentsViewComponent>;
  let bandeja: TrayDocumentsViewComponent;
  const el = (): HTMLElement => fixture.nativeElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TrayDocumentsViewComponent],
      providers: [...PROVEEDORES_SHELL_DE_MUESTRA, provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    sembrarSesionDeMuestra(TestBed.inject(CurrentUserService), TestBed.inject(PermissionService), TestBed.inject(SolicitudesStateService), TestBed.inject(ClasificadorSolicitudesService));
    fixture = TestBed.createComponent(TrayDocumentsViewComponent);
    bandeja = fixture.componentInstance;
    fixture.componentRef.setInput('title', 'Borradores');
    fixture.detectChanges();
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('el buscador es la barra de Documentos y registros, con Campos, Favorito y Más opciones proyectados', () => {
    const barra = el().querySelector('siaf-records-search-toolbar');
    expect(barra).not.toBeNull();
    const acciones = Array.from(barra!.querySelectorAll('button[aria-label]')).map((b) => b.getAttribute('aria-label'));
    expect(acciones).toEqual(jasmine.arrayContaining(['Campos', 'Favorito', 'Mas opciones']));
    expect(el().querySelectorAll('siaf-input').length).withContext('sin un campo de búsqueda armado a mano').toBe(1);
  });

  it('escribir no filtra; Enter aplica la búsqueda y vuelve a la primera página', () => {
    expect(bandeja.filteredRows.length).toBe(2);
    bandeja.page = 2;
    const campo = el().querySelector<HTMLInputElement>('siaf-records-search-toolbar input')!;

    campo.value = '0002';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(bandeja.filteredRows.length).withContext('solo escribir').toBe(2);

    campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(bandeja.searchTerm).toBe('0002');
    expect(bandeja.page).toBe(1);
    expect(bandeja.filteredRows.map((fila) => fila.number)).toEqual(['0002']);
  });

  it('Borradores muestra las solicitudes del clasificador como en el diseño: Presupuesto y Elaborado', () => {
    const fila = el().querySelector('tbody tr')!;
    const celdas = Array.from(fila.querySelectorAll('td')).map((td) => td.textContent!.trim());
    expect(celdas).toContain('Solicitud de clasificador programático');
    expect(celdas).toContain('Creación');
    expect(celdas).toContain('Presupuesto');
    expect(fila.querySelector('siaf-flow-status-tag')!.textContent).toContain('Elaborado');
  });

  it('bandejas del creador de Relaciones Exteriores: con Unidad ejecutora y en mayúsculas, salvo el estado', () => {
    const solicitudes = TestBed.inject(ClasificadorSolicitudesService);
    solicitudes.cargarDeMuestra([
      {
        id: 'clf-rree',
        numero: '0001',
        tipoDocumento: 'Solicitud de clasificador programático',
        tipoAccion: 'Creación',
        estado: 'Elaborado',
        fecha: '24/09/2025',
        entidadCodigo: '0008',
        entidad: 'Ministerio de Relaciones Exteriores',
        flujo: 'rree',
      },
    ]);
    TestBed.inject(PermissionService).setRole('creator');
    TestBed.inject(CurrentUserService).setUser({ name: 'Creador', office: '', entidadId: 'ent-rree' });
    fixture.componentRef.setInput('title', 'Borradores');
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const encabezados = Array.from(el().querySelectorAll('th')).map((th) => th.textContent!.trim()).filter(Boolean);
    expect(encabezados).toEqual(['Documento', 'Número', 'Tipo de acción', 'Estado', 'Sistema', 'Fecha de registro', 'Unidad ejecutora']);
    const fila = el().querySelector('tbody tr')!;
    expect(fila.classList).toContain('uppercase');
    expect(fila.textContent).toContain('Ministerio de Relaciones Exteriores');
    expect(fila.textContent).not.toContain('0008');
    expect(fila.querySelector('siaf-flow-status-tag')!.closest('td')!.classList).toContain('normal-case');
  });

  it('el icono de historial abre «Historial del documento» con los pasos de la solicitud', () => {
    TestBed.inject(ClasificadorSolicitudesService).cargarDeMuestra([
      {
        id: 'clf-h', numero: '0001', tipoDocumento: 'Solicitud de clasificador programático', tipoAccion: 'Creación',
        estado: 'Eliminado', fecha: '15/06/2026', entidadCodigo: '0001', entidad: 'Ministerio de Economía y Finanzas',
      },
    ]);
    TestBed.inject(PermissionService).setRole('creator');
    fixture.componentRef.setInput('title', 'Papelera');
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    el().querySelector<HTMLButtonElement>('button[aria-label="Historial"]')!.click();
    fixture.detectChanges();

    const panel = el().querySelector('siaf-document-history-panel [role="dialog"]')!;
    const estados = Array.from(panel.querySelectorAll('tbody tr siaf-flow-status-tag')).map((t) => t.textContent!.trim());
    expect(estados).toEqual(['Elaborado', 'Eliminado']);
  });

  it('clic en la fila abre la solicitud; la casilla y el historial no', () => {
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    TestBed.inject(ClasificadorSolicitudesService).cargarDeMuestra([
      {
        id: 'clf-f', numero: '0001', tipoDocumento: 'Solicitud de clasificador programático', tipoAccion: 'Creación',
        estado: 'Elaborado', fecha: '15/06/2026', entidadCodigo: '0001', entidad: 'Ministerio de Economía y Finanzas',
      },
    ]);
    TestBed.inject(PermissionService).setRole('creator');
    fixture.componentRef.setInput('title', 'Borradores');
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    el().querySelector<HTMLElement>('tbody tr td:first-child input')?.click();
    el().querySelector<HTMLButtonElement>('button[aria-label="Historial"]')!.click();
    expect(navegar).not.toHaveBeenCalled();

    el().querySelector<HTMLElement>('tbody tr td:nth-child(2)')!.click();
    expect(navegar).toHaveBeenCalledOnceWith(['/procesos/clasificador-programatico/solicitud'], { queryParams: { id: 'clf-f' } });
  });

  it('para quien aprueba: sin columna Sistema, número sin enlace y la fila se abre con Enter', () => {
    const solicitudes = TestBed.inject(ClasificadorSolicitudesService);
    solicitudes.cambiarEstado(bandeja.rowsForCurrentTray[0].id, 'Verificado');
    TestBed.inject(PermissionService).setRole('approver');
    fixture.componentRef.setInput('title', 'Recibidos');
    fixture.detectChanges();
    const titulos = Array.from(el().querySelectorAll('thead th'), (th) => th.textContent!.trim());
    expect(titulos).not.toContain('Sistema');
    const fila = el().querySelector<HTMLElement>('tbody tr')!;
    expect(fila.querySelector('button[aria-label^="Abrir solicitud"]')).toBeNull();
    const abrir = spyOn(bandeja, 'abrir');
    fila.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(abrir).toHaveBeenCalled();
  });
});
