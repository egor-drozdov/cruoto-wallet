import React, { useState } from 'react';
import { coinIconUrl, MARKET_COINS } from '../services/blockchainRpc';

interface CoinIconProps {
  symbol: string;
  size?: number;
  /** Unverified (copycat) tokens get a red warning tile instead of a real logo. */
  verified?: boolean;
  className?: string;
}

/**
 * Round coin logo from the bundled icon set; falls back to a coloured letter tile
 * when a symbol has no icon file.
 */
export const CoinIcon: React.FC<CoinIconProps> = ({ symbol, size = 46, verified = true, className = '' }) => {
  const [failed, setFailed] = useState(false);
  const s = symbol.toUpperCase();
  const color = MARKET_COINS.find((c) => c.symbol === s)?.color ?? '#64748B';
  const radius = Math.round(size * 0.3);

  if (!verified) {
    return (
      <div
        className={`flex items-center justify-center font-bold shrink-0 ${className}`}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: 'color-mix(in srgb, var(--bad) 16%, transparent)',
          color: 'var(--bad)',
          fontSize: size * 0.4,
        }}
      >
        ?
      </div>
    );
  }

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center font-bold shrink-0 text-white ${className}`}
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, fontSize: size * 0.38 }}
      >
        {s.slice(0, 1)}
      </div>
    );
  }

  return (
    <img
      src={coinIconUrl(s)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`shrink-0 ${className}`}
      style={{ width: size, height: size, borderRadius: size / 2, objectFit: 'cover', backgroundColor: 'var(--surf)' }}
    />
  );
};
