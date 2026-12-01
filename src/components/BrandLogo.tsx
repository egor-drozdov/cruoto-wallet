import React from 'react';

/**
 * Cruoto brand mark: the letter C inside a shield on a lime rounded square (logo option 1, chosen Dec 2026).
 * Same artwork as public/logos/logo-1-shield.svg and public/icon.svg.
 */
export const BrandLogo: React.FC<{ size?: number; className?: string; title?: string }> = ({ size = 32, className, title }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 512 512"
    className={className}
    role={title ? 'img' : undefined}
    aria-hidden={title ? undefined : true}
    aria-label={title}
  >
    <rect width="512" height="512" rx="116" fill="#c8f03c" />
    <path d="M256 92 L384 140 V252 C384 336 330 392 256 424 C182 392 128 336 128 252 V140 Z" fill="#5b3f95" />
    <path d="M318 206 A72 72 0 1 0 318 306" fill="none" stroke="#c8f03c" strokeWidth="40" strokeLinecap="round" />
    <circle cx="256" cy="256" r="20" fill="#c8f03c" />
  </svg>
);
