import React, { useState } from 'react';

/** Bundled logo files in public/protocols (protocol id -> file name without extension). TON protocols only. */
const ICON_FILE: Record<string, string> = {
  tonstakers: 'tonstakers',
  bemo: 'bemo',
  hipo: 'hipo',
};

const BRAND_COLOR: Record<string, string> = {
  kton: '#0098EA',
  evaa: '#1F6FEB',
  stonfi: '#0098EA',
  dedust: '#E8590C',
  affluent: '#7C3AED',
  storm: '#0F172A',
};

interface ProtocolIconProps {
  id: string;
  name: string;
  size?: number;
}

/**
 * Protocol logo from the bundled set. Protocols without a bundled logo get a coloured
 * monogram tile so the list always looks consistent.
 */
export const ProtocolIcon: React.FC<ProtocolIconProps> = ({ id, name, size = 46 }) => {
  const [failed, setFailed] = useState(false);
  const file = ICON_FILE[id];
  const base = import.meta.env.BASE_URL ?? './';

  if (file && !failed) {
    return (
      <img
        src={`${base}protocols/${file}.png`}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="shrink-0"
        style={{ width: size, height: size, borderRadius: Math.round(size * 0.3), objectFit: 'cover', backgroundColor: 'var(--surf)' }}
      />
    );
  }
  return (
    <div
      className="flex items-center justify-center font-bold text-white shrink-0"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.3),
        backgroundColor: BRAND_COLOR[id] ?? 'var(--ac2)',
        fontSize: size * 0.38,
      }}
    >
      {name.slice(0, 1)}
    </div>
  );
};
