import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ESPERA_AL_SALIR_MS } from '../tooltip/tooltip.directive';
import { DocumentsRecordsTableComponent } from './documents-records-table.component';
import type { DocumentsRecordsColumn, DocumentsRecordsRow } from '../../types/documents-records.types';

/** N° de documento largo: el formato real del sistema, que se corta en la columna. */
const NUMERO_LARGO = 'SCMPC-SPC-0001-2026-MEF-DGCP-UNIDAD-EJECUTORA-DE-PRUEBA-MUY-LARGA';

describe('DocumentsRecordsTableComponent — tooltip de textos truncados', () => {
  let fixture: ComponentFixture<DocumentsRecordsTableComponent>;

  const columns: DocumentsRecordsColumn[] = [
    { key: 'document', label: 'N° Documento', visibility: 'visible', group: 'default', widthClass: 'w-[440px]', kind: 'document-link' },
    { key: 'entidad', label: 'Entidad', visibility: 'visible', group: 'default' }
  ];

  const rows: DocumentsRecordsRow[] = [{ number: '1', document: NUMERO_LARGO, entidad: NUMERO_LARGO }];

  beforeEach(async () => {
    // El tooltip por hover solo actúa en dispositivos con hover real, y un
    // Chrome headless sin puntero (el del CI en Linux) reporta `hover: none`.
    // Forzamos la consulta para que estos specs no dependan del entorno.
    spyOn(window, 'matchMedia').and.returnValue({ matches: true } as MediaQueryList);

    await TestBed.configureTestingModule({
      imports: [DocumentsRecordsTableComponent],
      providers: [provideRouter([]), provideHttpClient()]
    }).compileComponents();

    fixture = TestBed.createComponent(DocumentsRecordsTableComponent);
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput('rows', rows);
    fixture.componentRef.setInput('documentRoute', () => '/');
    // El host debe estar en el layout real para que scrollWidth/clientWidth midan.
    fixture.nativeElement.style.width = '320px';
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
  });

  afterEach(() => {
    document.querySelectorAll('[role="tooltip"]').forEach((t) => t.remove());
    fixture.nativeElement.remove();
  });

  function tooltipVisible(): HTMLElement | null {
    return document.body.querySelector('[role="tooltip"]');
  }

  it('muestra el N° de documento completo al pasar el mouse sobre el enlace truncado', () => {
    const enlace: HTMLElement = fixture.nativeElement.querySelector('a');
    expect(enlace.scrollWidth).toBeGreaterThan(enlace.clientWidth);

    enlace.dispatchEvent(new MouseEvent('mouseenter'));

    expect(tooltipVisible()?.textContent).toBe(NUMERO_LARGO);
  });

  it('muestra el contenido completo de una celda de texto truncada', () => {
    // La tabla usa table-layout automático: la celda solo se trunca si algo
    // le pone tope de ancho (como el max-w del enlace de documento).
    const celda: HTMLElement = fixture.nativeElement.querySelector('tbody span.truncate');
    (celda.closest('td') as HTMLElement).style.maxWidth = '80px';

    celda.dispatchEvent(new MouseEvent('mouseenter'));

    expect(tooltipVisible()?.textContent).toBe(NUMERO_LARGO);
  });

  it('no muestra tooltip cuando el texto entra completo', () => {
    fixture.componentRef.setInput('rows', [{ number: '1', document: 'A-1', entidad: 'B' }]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('a').dispatchEvent(new MouseEvent('mouseenter'));

    expect(tooltipVisible()).toBeNull();
  });

  it('oculta el tooltip al salir el mouse, tras la espera que permite llevar el puntero al globo', fakeAsync(() => {
    const enlace: HTMLElement = fixture.nativeElement.querySelector('a');

    enlace.dispatchEvent(new MouseEvent('mouseenter'));
    enlace.dispatchEvent(new MouseEvent('mouseleave'));
    tick(ESPERA_AL_SALIR_MS);

    expect(tooltipVisible()).toBeNull();
  }));
});

describe('DocumentsRecordsTableComponent — cabecera agrupada y casillas en Registros', () => {
  let fixture: ComponentFixture<DocumentsRecordsTableComponent>;

  const columnas: DocumentsRecordsColumn[] = [
    { key: 'a', label: 'A', visibility: 'visible', group: 'default', grupo: 'Estructura' },
    { key: 'b', label: 'B', visibility: 'visible', group: 'default', grupo: 'Estructura' },
    { key: 'c', label: 'C', visibility: 'visible', group: 'default', grupo: 'Funcional' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DocumentsRecordsTableComponent],
      providers: [provideRouter([]), provideHttpClient()]
    }).compileComponents();
    fixture = TestBed.createComponent(DocumentsRecordsTableComponent);
    fixture.componentRef.setInput('activeTab', 'records');
    fixture.componentRef.setInput('columns', columnas);
    fixture.componentRef.setInput('rows', [{ recordId: '1', a: '1', b: '2', c: '3' }]);
    fixture.componentRef.setInput('recordTrackKey', 'recordId');
  });

  it('con columnas con `grupo` pinta una fila de bloques con el colspan de cada uno', () => {
    fixture.detectChanges();
    const bloques = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('thead tr:first-child th')).filter((th) => th.hasAttribute('colspan'));
    expect(bloques.map((th) => [th.textContent!.trim(), th.getAttribute('colspan')])).toEqual([['Estructura', '2'], ['Funcional', '1']]);
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('thead tr').length).toBe(2);
  });

  it('sin `grupo` mantiene una sola fila de cabecera', () => {
    fixture.componentRef.setInput('columns', columnas.map(({ grupo, ...c }) => c));
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('thead tr').length).toBe(1);
  });

  it('las casillas de Registros solo aparecen con `selectable`', () => {
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('tbody input[type=checkbox]')).toBeNull();
    fixture.componentRef.setInput('selectable', true);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('tbody input[type=checkbox]')).not.toBeNull();
  });

  it('una columna con `encabezadoDoble` ocupa las dos filas de la cabecera y no se repite en la segunda', () => {
    fixture.componentRef.setInput('columns', [...columnas, { key: 'd', label: 'Estado', visibility: 'visible', group: 'default', encabezadoDoble: true }]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const doble = Array.from(el.querySelectorAll('thead tr:first-child th')).find((th) => th.textContent!.trim() === 'Estado');
    expect(doble?.getAttribute('rowspan')).toBe('2');
    expect(Array.from(el.querySelectorAll('thead tr:nth-child(2) th')).some((th) => th.textContent!.trim() === 'Estado')).toBe(false);
  });

  it('con `grupoFilas` pinta la fila de grupo y el chevron oculta y muestra los registros', () => {
    fixture.componentRef.setInput('selectable', true);
    fixture.componentRef.setInput('grupoFilas', 'UE Secretaría General');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.querySelector('tbody tr')!.textContent).toContain('UE Secretaría General');

    (el.querySelector('tbody button[aria-expanded]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.querySelector('tbody button[aria-expanded]')!.getAttribute('aria-expanded')).toBe('false');
  });

  it('con `mayusculas` el cuerpo de la tabla va en mayúsculas y las etiquetas de estado conservan su estilo', () => {
    const el = fixture.nativeElement as HTMLElement;
    const tbody = () => el.querySelector('tbody') as HTMLElement;
    expect(tbody().classList.contains('uppercase')).toBe(false);
    fixture.componentRef.setInput('mayusculas', true);
    fixture.detectChanges();
    expect(tbody().classList.contains('uppercase')).toBe(true);
    expect(getComputedStyle(tbody()).textTransform).toBe('uppercase');
    expect(tbody().className).toContain('normal-case');
  });
});
