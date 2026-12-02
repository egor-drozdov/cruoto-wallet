import { describe, expect, it } from 'vitest';
import { csvCell, escapeHtml } from './soundAndExport';

describe('statement export safety', () => {
  it('escapes HTML in token names', () => {
    expect(escapeHtml('<img src=x onerror=alert(1)>')).toBe('&lt;img src=x onerror=alert(1)&gt;');
    expect(escapeHtml(`"'&`)).toBe('&quot;&#39;&amp;');
    expect(escapeHtml(undefined)).toBe('');
  });

  it('stops spreadsheet formulas in CSV cells', () => {
    expect(csvCell('=HYPERLINK("http://x")')).toBe(`"'=HYPERLINK(""http://x"")"`);
    expect(csvCell('+1+1')).toBe(`"'+1+1"`);
    expect(csvCell('@SUM(A1)')).toBe(`"'@SUM(A1)"`);
  });

  it('keeps ordinary values and negative numbers as they are', () => {
    expect(csvCell('USDT')).toBe('"USDT"');
    expect(csvCell(-1.5)).toBe('"-1.5"');
    expect(csvCell('a,b')).toBe('"a,b"');
  });
});
