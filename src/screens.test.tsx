// @vitest-environment happy-dom
/**
 * Screen tests: the real App inside the real WalletProvider, with the network switched off.
 * They walk the main flows a user takes (first start, legal shield, import, unlock, tabs,
 * address book) and catch crashes and broken steps that service unit tests cannot see.
 */
import './polyfills';
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within, waitFor, act } from '@testing-library/react';
import App from './App';
import { WalletProvider } from './context/WalletContext';

// Public BIP-39 test vector. Its first EVM address (m/44'/60'/0'/0/0) is well known.
const TEST_PHRASE = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const TEST_EVM = '0x9858EfFD232B4033E47d90003D41EC34EcaEda94';
const PASSWORD = 'correct-horse-42';
const OTHER_EVM = '0x10a605be56f8142d73997bd70ff4bfb81b13725a';

const wait = (ms = 150) => act(() => new Promise((r) => setTimeout(r, ms)));

function mount() {
  return render(
    <WalletProvider>
      <App />
    </WalletProvider>,
  );
}

function skipGuides() {
  localStorage.setItem('cruoto_intro_v1', '1');
  localStorage.setItem('cruoto_guides_v1', JSON.stringify(['wallet', 'swap', 'earn', 'bonuses', 'cru']));
}

/** Legal shield, import of the test phrase, password twice. Ends on the unlocked wallet screen. */
async function importTestWallet() {
  fireEvent.click((await screen.findAllByText('Create wallet'))[0]);
  await wait();
  const confirm = screen.getByText('Confirm and continue').closest('button') as HTMLButtonElement;
  expect(confirm.disabled).toBe(true); // the shield is mandatory
  document.querySelectorAll('[role=checkbox]').forEach((c) => fireEvent.click(c));
  await wait();
  expect(confirm.disabled).toBe(false);
  fireEvent.click(confirm);
  await wait();
  fireEvent.click(screen.getByText('Import phrase'));
  await wait();
  fireEvent.change(document.querySelector('textarea')!, { target: { value: TEST_PHRASE } });
  fireEvent.click(screen.getByText('Validate & Set Security'));
  await screen.findByText('Encrypt and continue');
  fireEvent.change(screen.getByPlaceholderText('Enter a strong password...'), { target: { value: PASSWORD } });
  fireEvent.change(screen.getByPlaceholderText('Type it once more'), { target: { value: PASSWORD } });
  fireEvent.click(screen.getByText('Encrypt and continue'));
  await screen.findByText(/Total balance/i, {}, { timeout: 15000 });
}

beforeEach(() => {
  localStorage.clear();
  // No network in tests: every request fails like an offline phone.
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('offline (test)'))));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('first start', () => {
  it('shows the intro tour to a new user', async () => {
    mount();
    expect(await screen.findByRole('dialog', {}, { timeout: 3000 })).toBeTruthy();
  });

  it('without a wallet shows Explore mode with live markets, never a balance', async () => {
    skipGuides();
    mount();
    expect((await screen.findAllByText('Create wallet')).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Total balance/i)).toBeNull();
  });
});

describe('wallet import and unlock', () => {
  beforeEach(skipGuides);

  it('imports a phrase behind the legal shield, encrypts it and derives the right address', async () => {
    mount();
    await importTestWallet();
    const vault = localStorage.getItem('cruoto_vault_v1') ?? '';
    expect(vault.length).toBeGreaterThan(100);
    expect(vault).not.toContain('abandon'); // the phrase is stored only encrypted
    expect(localStorage.getItem('cruoto_ton_derivation_v1')).toBe('standard');
    expect((localStorage.getItem('cruoto_accounts_meta_v1') ?? '').toLowerCase()).toContain(TEST_EVM.toLowerCase());
  }, 30000);

  it('refuses a wrong password and unlocks with the right one', async () => {
    mount();
    await importTestWallet();
    // Lock from the header, then try to unlock.
    fireEvent.click(screen.getByLabelText(/lock/i));
    fireEvent.click(await screen.findByLabelText('Unlock wallet'));
    await wait();
    // The vault was made with a password, so unlock opens with a text field, not the PIN keypad.
    const field = await screen.findByPlaceholderText('Enter vault password');
    fireEvent.change(field, { target: { value: 'wrong-password-1' } });
    fireEvent.click(screen.getAllByText('Unlock', { selector: 'button' }).at(-1)!);
    expect(await screen.findByText(/Incorrect PIN or password \(4 attempts left\)/, {}, { timeout: 15000 })).toBeTruthy();
    fireEvent.change(field, { target: { value: PASSWORD } });
    fireEvent.click(screen.getAllByText('Unlock', { selector: 'button' }).at(-1)!);
    await waitFor(() => expect(screen.queryByPlaceholderText('Enter vault password')).toBeNull(), { timeout: 15000 });
  }, 40000);
});

describe('main tabs', () => {
  beforeEach(skipGuides);

  it('opens every tab of the bottom bar without crashing', async () => {
    const errors: unknown[] = [];
    const onError = (e: ErrorEvent) => errors.push(e.error);
    window.addEventListener('error', onError);
    mount();
    await screen.findAllByText('Create wallet');
    const nav = screen.getByRole('navigation');
    const buttons = ['Wallet', 'Swap', 'Earn', 'Bonuses', 'CRU'].map((n) => within(nav).getByRole('button', { name: n }));
    for (const b of buttons) {
      await act(async () => {
        fireEvent.click(b);
        await new Promise((r) => setTimeout(r, 50));
      });
      expect(document.querySelector('main')?.textContent?.length ?? 0).toBeGreaterThan(20);
    }
    window.removeEventListener('error', onError);
    expect(errors).toEqual([]);
  });
});

describe('address book', () => {
  beforeEach(skipGuides);

  it('adds, refuses a duplicate in another spelling and a broken checksum, renames and deletes', async () => {
    mount();
    await importTestWallet();
    fireEvent.click(screen.getByText('Tools'));
    fireEvent.click(await screen.findByText('Address book', { selector: 'span' }));

    // Empty book opens straight into the form.
    fireEvent.change(await screen.findByPlaceholderText('Name'), { target: { value: 'Alice' } });
    fireEvent.change(screen.getByLabelText('Address'), { target: { value: OTHER_EVM } });
    expect(await screen.findByText(/EVM \(0x\)/)).toBeTruthy();
    fireEvent.click(screen.getByText('Save'));
    await screen.findByText('Alice');
    expect(JSON.parse(localStorage.getItem('cruoto_contacts_v1') || '[]')).toHaveLength(1);

    // Same address in capitals is the same contact.
    fireEvent.click(screen.getByText('Add contact'));
    fireEvent.change(await screen.findByPlaceholderText('Name'), { target: { value: 'Alice 2' } });
    fireEvent.change(screen.getByLabelText('Address'), { target: { value: '0x' + OTHER_EVM.slice(2).toUpperCase() } });
    expect(await screen.findByText('Already saved as Alice.')).toBeTruthy();
    expect((screen.getByText('Save').closest('button') as HTMLButtonElement).disabled).toBe(true);

    // A mistyped TON address (checksum broken) is refused.
    fireEvent.change(screen.getByLabelText('Address'), {
      target: { value: 'UQC7_4OSaysroQ6OfNt6vWDIR_LG-NIGqz_eNLtvsxQm_JYb' },
    });
    expect(await screen.findByText(/checksum does not match/)).toBeTruthy();
    fireEvent.click(screen.getByText('Cancel'));

    // Rename.
    fireEvent.click(screen.getByText('Alice'));
    fireEvent.click(screen.getByText('Rename'));
    const input = screen.getByDisplayValue('Alice');
    fireEvent.change(input, { target: { value: 'Bob' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(await screen.findByText('Bob')).toBeTruthy();

    // Send from the book opens Send with the address and ETH.
    fireEvent.click(within(screen.getByText('Bob').closest('.cru-card') as HTMLElement).getByText('Send'));
    expect(await screen.findByDisplayValue(OTHER_EVM)).toBeTruthy();
    expect(screen.getByText('✓ Bob')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Close'));

    // Delete asks first.
    fireEvent.click(await screen.findByText('Address book', { selector: 'span' }));
    fireEvent.click(await screen.findByText('Bob'));
    fireEvent.click(screen.getByText('Delete'));
    fireEvent.click(screen.getByText('Yes, delete'));
    await waitFor(() => expect(JSON.parse(localStorage.getItem('cruoto_contacts_v1') || '[]')).toHaveLength(0));
    expect(await screen.findByText(/No contacts yet/)).toBeTruthy();
  }, 40000);
});
