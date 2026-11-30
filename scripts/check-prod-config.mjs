/**
 * CI Production Guard (P0-3):
 * Ensures no zero or burn (0x...dEaD) addresses are accidentally configured as
 * fee recipients or Jetton Master when REQUIRE_PROD_CONFIG=true.
 */
const FORBIDDEN = new Set([
  'UQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJKZ',
  'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c',
  '0x000000000000000000000000000000000000dEaD',
  '0x0000000000000000000000000000000000000000',
]);

const vars = ['VITE_FEE_RECIPIENT_TON', 'VITE_FEE_RECIPIENT_EVM', 'VITE_CRU_JETTON_MASTER'];
let failed = false;

for (const name of vars) {
  const val = (process.env[name] || '').trim();
  if (val && FORBIDDEN.has(val)) {
    console.error(`❌ FATAL: ${name} is set to a burn/zero address (${val})!`);
    failed = true;
  }
  if (process.env.REQUIRE_PROD_CONFIG === 'true' && !val) {
    console.error(`❌ FATAL: ${name} must be set for mainnet production deployment!`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log('✅ Production address config check passed (no burn/zero addresses detected).');
