/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { exportToCSV } from '../lib/csv';

describe('csv utility - exportToCSV', () => {
  let capturedBlob: Blob | null = null;
  let capturedDownload = '';
  let clickSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    capturedBlob = null;
    capturedDownload = '';
    clickSpy = vi.fn();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (URL as any).createObjectURL = vi.fn((blob: Blob) => {
      capturedBlob = blob;
      return 'blob:mock-url';
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (URL as any).revokeObjectURL = vi.fn();

    const origCreate = document.createElement.bind(document);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
      if (tag === 'a') {
        const el = origCreate('a');
        el.click = clickSpy;
        Object.defineProperty(el, 'download', {
          set(v: string) { capturedDownload = v; },
          get() { return capturedDownload; },
        });
        return el;
      }
      return origCreate(tag);
    }) as typeof document.createElement);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a CSV with semicolons and correct content', async () => {
    exportToCSV('test.csv', ['Nome', 'Valor'], [['Foo', 'Bar'], ['Baz', 'Qux']]);
    expect(capturedBlob).not.toBeNull();
    const text = await capturedBlob!.text();
    const cleaned = text.replace(/^\uFEFF/, '');
    expect(cleaned).toContain('"Nome";"Valor"');
    expect(cleaned).toContain('"Foo";"Bar"');
    expect(cleaned).toContain('"Baz";"Qux"');
  });

  it('properly escapes quotes in values', async () => {
    exportToCSV('test.csv', ['Col'], [['He said "hello"']]);
    const text = await capturedBlob!.text();
    expect(text).toContain('"He said ""hello"""');
  });

  it('sets proper download filename', () => {
    exportToCSV('inventario-2026-03-24.csv', ['A'], [['1']]);
    expect(capturedDownload).toBe('inventario-2026-03-24.csv');
  });

  it('triggers download and cleans up', () => {
    exportToCSV('test.csv', ['A'], [['1']]);
    expect(clickSpy).toHaveBeenCalledOnce();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });

  it('handles numeric values', async () => {
    exportToCSV('test.csv', ['Qtd'], [[42]]);
    const text = await capturedBlob!.text();
    expect(text).toContain('"42"');
  });
});
