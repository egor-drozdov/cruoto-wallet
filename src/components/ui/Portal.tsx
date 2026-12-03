import { createPortal } from 'react-dom';
import type React from 'react';

/**
 * Renders a full-screen overlay into document.body. Overlays opened from inside a tab must not live under the
 * animated tab wrapper: a transform on any ancestor turns position:fixed into "fixed to that ancestor".
 */
export const Portal: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  typeof document === 'undefined' ? <>{children}</> : createPortal(children, document.body);
