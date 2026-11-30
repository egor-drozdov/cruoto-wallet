import { Buffer } from 'buffer';

if (typeof (globalThis as Record<string, unknown>).Buffer === 'undefined') {
  (globalThis as Record<string, unknown>).Buffer = Buffer;
}
if (typeof window !== 'undefined' && typeof (window as unknown as Record<string, unknown>).Buffer === 'undefined') {
  (window as unknown as Record<string, unknown>).Buffer = Buffer;
}
