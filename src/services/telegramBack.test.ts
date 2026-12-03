// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { bindTelegramBack } from './telegramApp';

function fakeTelegram(version: string) {
  const bb = { show: vi.fn(), hide: vi.fn(), onClick: vi.fn(), offClick: vi.fn() };
  (window as unknown as { Telegram: unknown }).Telegram = {
    WebApp: { initData: 'x', isVersionAtLeast: (v: string) => Number(version) >= Number(v), BackButton: bb },
  };
  return bb;
}

afterEach(() => {
  delete (window as unknown as { Telegram?: unknown }).Telegram;
});

describe('Telegram Back button', () => {
  it('shows while a sheet is open, calls back, and hides on cleanup', () => {
    const bb = fakeTelegram('7.0');
    const onBack = vi.fn();
    const cleanup = bindTelegramBack(true, onBack);
    expect(bb.show).toHaveBeenCalled();
    bb.onClick.mock.calls[0][0]();
    expect(onBack).toHaveBeenCalledTimes(1);
    cleanup();
    expect(bb.offClick).toHaveBeenCalledWith(onBack);
    expect(bb.hide).toHaveBeenCalled();
  });

  it('hides when nothing is open', () => {
    const bb = fakeTelegram('7.0');
    bindTelegramBack(false, vi.fn());
    expect(bb.hide).toHaveBeenCalled();
    expect(bb.show).not.toHaveBeenCalled();
  });

  it('does nothing on old Telegram or outside Telegram', () => {
    const bb = fakeTelegram('6.0');
    bindTelegramBack(true, vi.fn());
    expect(bb.show).not.toHaveBeenCalled();
    delete (window as unknown as { Telegram?: unknown }).Telegram;
    expect(() => bindTelegramBack(true, vi.fn())()).not.toThrow();
  });
});
