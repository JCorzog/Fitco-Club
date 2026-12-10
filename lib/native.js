import { Capacitor } from '@capacitor/core';

/**
 * Detecta si la app corre dentro del contenedor nativo de Capacitor (Android / iOS).
 * Seguro en SSR y navegadores web (siempre devuelve false fuera de Capacitor).
 */
export function isNativeCapacitor() {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(Capacitor && Capacitor.isNativePlatform());
  } catch {
    return false;
  }
}

export function getNativePlatform() {
  if (!isNativeCapacitor()) return 'web';
  try {
    return Capacitor.getPlatform();
  } catch {
    return 'web';
  }
}

/**
 * Inicializa integraciones nativas de Capacitor:
 * - Botón físico "Atrás" de Android (navega hacia atrás en lugar de cerrar la app).
 * - Barra de estado acorde a la paleta crema (#FAF8F5) de Orza Guide.
 * - Ocultamiento limpio del SplashScreen al hidratar la vista.
 */
export function initNativeAppBridge() {
  if (!isNativeCapacitor()) {
    return () => {};
  }

  let disposed = false;
  let backListenerHandle = null;

  (async () => {
    try {
      const { App } = await import('@capacitor/app');
      if (disposed) return;

      backListenerHandle = await App.addListener('backButton', ({ canGoBack }) => {
        if (typeof window === 'undefined') return;
        const atHome = window.location.pathname === '/';
        if (!atHome && (canGoBack || window.history.length > 1)) {
          window.history.back();
        } else {
          App.exitApp();
        }
      });
    } catch {
      // Ignorar si el plugin no está disponible en el entorno actual
    }

    try {
      const { StatusBar, Style } = await import('@capacitor/status-bar');
      if (disposed) return;
      await StatusBar.setStyle({ style: Style.Dark });
      if (getNativePlatform() === 'android') {
        await StatusBar.setBackgroundColor({ color: '#FAF8F5' });
      }
    } catch {
      // Ignorar si StatusBar no aplica
    }

    try {
      const { SplashScreen } = await import('@capacitor/splash-screen');
      if (disposed) return;
      await SplashScreen.hide();
    } catch {
      // Ignorar si SplashScreen ya se ocultó
    }
  })();

  return () => {
    disposed = true;
    if (backListenerHandle && typeof backListenerHandle.remove === 'function') {
      backListenerHandle.remove().catch(() => {});
    }
  };
}

/**
 * Obtiene la ubicación puntual del usuario ("Cerca de mí" y check-in Passport de 200 m).
 * - En Capacitor nativo usa @capacitor/geolocation (solicitando permiso When In Use).
 * - En navegador web usa navigator.geolocation de forma transparente.
 */
export async function getCurrentPositionSafe(options = {}) {
  const enableHighAccuracy = options.enableHighAccuracy ?? true;
  const timeout = options.timeout ?? 10000;

  if (isNativeCapacitor()) {
    try {
      const { Geolocation } = await import('@capacitor/geolocation');
      const permStatus = await Geolocation.checkPermissions();
      const alreadyGranted =
        permStatus?.location === 'granted' ||
        permStatus?.coarseLocation === 'granted';

      if (!alreadyGranted) {
        const reqStatus = await Geolocation.requestPermissions({
          permissions: ['location'],
        });
        const grantedNow =
          reqStatus?.location === 'granted' ||
          reqStatus?.coarseLocation === 'granted';
        if (!grantedNow) {
          const deniedErr = new Error('Location permission denied');
          deniedErr.code = 'DENIED';
          throw deniedErr;
        }
      }

      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy,
        timeout,
      });

      return {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      };
    } catch (err) {
      if (err?.code === 'DENIED') throw err;
      const geoErr = new Error(err?.message || 'Unable to retrieve location');
      geoErr.code = 'DENIED';
      throw geoErr;
    }
  }

  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    const unsupportedErr = new Error('Geolocation not supported');
    unsupportedErr.code = 'UNSUPPORTED';
    throw unsupportedErr;
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
      },
      (err) => {
        const geoErr = new Error(err?.message || 'Location permission denied');
        geoErr.code = 'DENIED';
        reject(geoErr);
      },
      { enableHighAccuracy, timeout }
    );
  });
}
