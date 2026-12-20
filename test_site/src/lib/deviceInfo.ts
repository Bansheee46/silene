type NavigatorExtras = Navigator & {
  deviceMemory?: number;
  getBattery?: () => Promise<{ level: number; charging: boolean; chargingTime: number; dischargingTime: number }>;
  connection?: { effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean };
  userAgentData?: { getHighEntropyValues?: (hints: string[]) => Promise<Record<string, string>> };
  crossOriginIsolated?: boolean;
};

function parseBrowser(ua: string) {
  const patterns: Array<[string, RegExp]> = [
    ['Edge', /Edg\/([\d.]+)/],
    ['Chrome', /Chrome\/([\d.]+)/],
    ['Firefox', /Firefox\/([\d.]+)/],
    ['Safari', /Version\/([\d.]+).*Safari/],
    ['Opera', /OPR\/([\d.]+)/],
  ];
  for (const [name, regex] of patterns) {
    const match = ua.match(regex);
    if (match) return `${name} ${match[1]}`;
  }
  return 'Unknown';
}

function parseOS(ua: string) {
  if (/Windows NT 10/.test(ua)) return 'Windows 10/11';
  if (/Windows NT/.test(ua)) return 'Windows (legacy)';
  if (/Android (\d+)/.test(ua)) return `Android ${ua.match(/Android (\d+)/)?.[1]}`;
  if (/iPhone OS (\d+)_/.test(ua)) return `iOS ${ua.match(/iPhone OS (\d+)_/)?.[1]?.replace('_', '.')}`;
  if (/Mac OS X (\d+)_(\d+)/.test(ua)) return `macOS ${ua.match(/Mac OS X (\d+)_(\d+)/)?.[1]}.${ua.match(/Mac OS X (\d+)_(\d+)/)?.[2]}`;
  if (/Linux/.test(ua)) return 'Linux';
  return 'Unknown';
}

export async function collectDeviceInfo(): Promise<Record<string, string>> {
  const nav = navigator as NavigatorExtras;
  const ua = nav.userAgent;
  const info: Record<string, string> = {
    'USER AGENT': ua.slice(0, 180),
    BROWSER: parseBrowser(ua),
    OS: parseOS(ua),
    PLATFORM: nav.platform || 'n/a',
    VENDOR: nav.vendor || 'n/a',
    ARCHITECTURE: 'n/a',
    BITNESS: 'n/a',
    MODEL: 'n/a',
    'PLATFORM VERSION': 'n/a',
    'LOGICAL CORES': String(nav.hardwareConcurrency ?? 'n/a'),
    'DEVICE MEMORY': nav.deviceMemory ? `${nav.deviceMemory} GB` : 'n/a',
    'SCREEN RESOLUTION': `${screen.width} × ${screen.height}`,
    'AVAILABLE SCREEN': `${screen.availWidth} × ${screen.availHeight}`,
    'COLOR DEPTH': `${screen.colorDepth} bit`,
    'PIXEL DEPTH': `${screen.pixelDepth} bit`,
    'DEVICE PIXEL RATIO': String(window.devicePixelRatio.toFixed(2)),
    'CSS VIEWPORT': `${window.innerWidth} × ${window.innerHeight}`,
    'TOUCH POINTS': String(nav.maxTouchPoints ?? 0),
    LANGUAGE: nav.language,
    'ALL LANGUAGES': nav.languages?.join(', ') || 'n/a',
    TIMEZONE: Intl.DateTimeFormat().resolvedOptions().timeZone || 'n/a',
    ONLINE: nav.onLine ? 'YES' : 'NO',
    COOKIES: nav.cookieEnabled ? 'ENABLED' : 'DISABLED',
    'DO NOT TRACK': nav.doNotTrack || 'UNSPECIFIED',
    'NETWORK TYPE': nav.connection?.effectiveType ?? 'n/a',
    DOWNLINK: nav.connection?.downlink ? `${nav.connection.downlink} Mb/s` : 'n/a',
    RTT: nav.connection?.rtt != null ? `${nav.connection.rtt} ms` : 'n/a',
    'DATA SAVER': nav.connection?.saveData ? 'ON' : 'OFF',
    VISIBILITY: document.visibilityState,
    ORIENTATION: String((screen as Screen & { orientation?: { type?: string } }).orientation?.type ?? 'n/a'),
    'BACKDROP FILTER': CSS.supports('backdrop-filter', 'blur(4px)') ? 'SUPPORTED' : 'NO',
    'CSS GRID': CSS.supports('display', 'grid') ? 'SUPPORTED' : 'NO',
    WEBGL: 'NO',
    'WEBGL VENDOR': 'n/a',
    'WEBGL RENDERER': 'n/a',
    'UNMASKED VENDOR': 'n/a',
    'UNMASKED RENDERER': 'n/a',
    'MAX TEXTURE SIZE': 'n/a',
    'MAX RENDERBUFFER': 'n/a',
    'WEBGL EXTENSIONS': 'n/a',
    'WEBGL SHADING LANGUAGE': 'n/a',
    'WEBGL2 AVAILABLE': 'NO',
    'MAX VERTEX ATTRIBS': 'n/a',
    'MAX VARYING VECTORS': 'n/a',
    'MAX FRAGMENT UNIFORMS': 'n/a',
    'MAX COMBINED TEXTURES': 'n/a',
    'MAX CUBE TEXTURE': 'n/a',
    'DEPTH BITS': 'n/a',
    'STENCIL BITS': 'n/a',
    'ALIASED LINE RANGE': 'n/a',
    'ALIASED POINT RANGE': 'n/a',
    'CANVAS 2D': CSS.supports('background', 'red') ? 'YES' : 'NO',
    'OFFSCREEN CANVAS': typeof OffscreenCanvas !== 'undefined' ? 'YES' : 'NO',
    'WEB WORKER': typeof Worker !== 'undefined' ? 'YES' : 'NO',
    'SERVICE WORKER': 'serviceWorker' in nav ? 'YES' : 'NO',
    WEBASSEMBLY: typeof WebAssembly !== 'undefined' ? 'YES' : 'NO',
    WEBGPU: 'gpu' in nav ? 'YES' : 'NO',
    'SHARED MEMORY': nav.crossOriginIsolated ? 'ISOLATED' : 'NOT ISOLATED',
    'LOCAL STORAGE': 'localStorage' in window ? 'YES' : 'NO',
    'SESSION STORAGE': 'sessionStorage' in window ? 'YES' : 'NO',
    INDEXEDDB: 'indexedDB' in window ? 'YES' : 'NO',
    'CACHE API': 'caches' in window ? 'YES' : 'NO',
    CLIPBOARD: 'clipboard' in nav ? 'YES' : 'NO',
    GEOLOCATION: 'geolocation' in nav ? 'YES' : 'NO',
    VIBRATION: 'vibrate' in nav ? 'YES' : 'NO',
    'MEDIA DEVICES': 'mediaDevices' in nav ? 'YES' : 'NO',
    'PERFORMANCE MEMORY': 'memory' in performance ? 'YES' : 'NO',
    'LONG TASK OBSERVER': 'PerformanceObserver' in window ? 'YES' : 'NO',
    'PAINT TIMING': 'getEntriesByType' in performance ? 'YES' : 'NO',
    'RESIZE OBSERVER': typeof ResizeObserver !== 'undefined' ? 'YES' : 'NO',
    'INTERSECTION OBSERVER': typeof IntersectionObserver !== 'undefined' ? 'YES' : 'NO',
    'MUTATION OBSERVER': typeof MutationObserver !== 'undefined' ? 'YES' : 'NO',
    'REDUCED MOTION': matchMedia('(prefers-reduced-motion: reduce)').matches ? 'ON' : 'OFF',
    'COLOR SCHEME': matchMedia('(prefers-color-scheme: dark)').matches ? 'DARK' : 'LIGHT',
    'FORCED COLORS': matchMedia('(forced-colors: active)').matches ? 'ON' : 'OFF',
    'HIGH CONTRAST': matchMedia('(prefers-contrast: more)').matches ? 'ON' : 'OFF',
    'COLOR GAMUT P3': matchMedia('(color-gamut: p3)').matches ? 'YES' : 'NO',
    'HIGH DYNAMIC RANGE': matchMedia('(dynamic-range: high)').matches ? 'YES' : 'NO',
    'HOVER CAPABLE': matchMedia('(hover: hover)').matches ? 'YES' : 'NO',
    'FINE POINTER': matchMedia('(pointer: fine)').matches ? 'YES' : 'NO',
    'ORIENTATION ANGLE': String((screen as Screen & { orientation?: { angle?: number } }).orientation?.angle ?? 0),
    'OUTER WINDOW': `${window.outerWidth} × ${window.outerHeight}`,
    'VISUAL VIEWPORT': `${Math.round(window.visualViewport?.width ?? window.innerWidth)} × ${Math.round(window.visualViewport?.height ?? window.innerHeight)}`,
    'VIEWPORT SCALE': (window.visualViewport?.scale ?? 1).toFixed(2),
    'BATTERY LEVEL': 'n/a',
    'BATTERY STATE': 'n/a',
  };

  try {
    const entropy = await Promise.race<Record<string, string>>([
      nav.userAgentData?.getHighEntropyValues?.(['architecture', 'bitness', 'model', 'platformVersion']) ?? Promise.resolve<Record<string, string>>({}),
      new Promise<Record<string, string>>((resolve) => window.setTimeout(() => resolve({}), 350)),
    ]);
    if (entropy.architecture) info.ARCHITECTURE = entropy.architecture;
    if (entropy.bitness) info.BITNESS = `${entropy.bitness}-bit`;
    if (entropy.model) info.MODEL = entropy.model;
    if (entropy.platformVersion) info['PLATFORM VERSION'] = entropy.platformVersion;
  } catch { /* unavailable */ }

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') as WebGLRenderingContext | null;
    if (gl) {
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      info.WEBGL = `YES / ${gl.getParameter(gl.VERSION)}`;
      info['WEBGL VENDOR'] = String(gl.getParameter(gl.VENDOR));
      info['WEBGL RENDERER'] = String(gl.getParameter(gl.RENDERER));
      if (debug) {
        info['UNMASKED VENDOR'] = String(gl.getParameter(debug.UNMASKED_VENDOR_WEBGL));
        info['UNMASKED RENDERER'] = String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
      }
      info['MAX TEXTURE SIZE'] = `${gl.getParameter(gl.MAX_TEXTURE_SIZE)} px`;
      info['MAX RENDERBUFFER'] = `${gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)} px`;
      info['WEBGL EXTENSIONS'] = String(gl.getSupportedExtensions()?.length ?? 0);
      info['WEBGL SHADING LANGUAGE'] = String(gl.getParameter(gl.SHADING_LANGUAGE_VERSION));
      info['MAX VERTEX ATTRIBS'] = String(gl.getParameter(gl.MAX_VERTEX_ATTRIBS));
      info['MAX VARYING VECTORS'] = String(gl.getParameter(gl.MAX_VARYING_VECTORS));
      info['MAX FRAGMENT UNIFORMS'] = String(gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS));
      info['MAX COMBINED TEXTURES'] = String(gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS));
      info['MAX CUBE TEXTURE'] = `${gl.getParameter(gl.MAX_CUBE_MAP_TEXTURE_SIZE)} px`;
      info['DEPTH BITS'] = String(gl.getParameter(gl.DEPTH_BITS));
      info['STENCIL BITS'] = String(gl.getParameter(gl.STENCIL_BITS));
      info['ALIASED LINE RANGE'] = String(gl.getParameter(gl.ALIASED_LINE_WIDTH_RANGE));
      info['ALIASED POINT RANGE'] = String(gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE));
      info.WEBGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext ? 'YES' : 'NO';
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch { /* unavailable */ }

  try {
    const battery = await Promise.race([
      nav.getBattery?.() ?? Promise.resolve(null),
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 350)),
    ]);
    if (battery) {
      info['BATTERY LEVEL'] = `${Math.round(battery.level * 100)}%`;
      info['BATTERY STATE'] = battery.charging ? 'CHARGING' : 'DISCHARGING';
    }
  } catch { /* unavailable */ }

  return info;
}
