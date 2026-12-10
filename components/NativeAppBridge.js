'use client';

import { useEffect } from 'react';
import { initNativeAppBridge } from '../lib/native';

export default function NativeAppBridge() {
  useEffect(() => {
    const cleanup = initNativeAppBridge();
    return () => {
      if (typeof cleanup === 'function') cleanup();
    };
  }, []);

  return null;
}
