/** Runtime settings must come from the current deployment, even with an older PWA installed. */
export async function loadStartupConfig<T extends object = Record<string, unknown>>(path: '/config.json' | '/brand.config.json'): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(path, {
        cache: 'no-store',
        headers: { 'ngsw-bypass': 'true' },
        redirect: 'error',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const value = await response.json();
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid settings');
      if (path === '/config.json' && (typeof value.projectName !== 'string' || typeof value.backendNodeUrl !== 'string')) {
        throw new Error('Missing application settings');
      }
      return value;
    } catch (error) {
      if (attempt > 0) throw error;
    } finally {
      clearTimeout(timer);
    }
    await new Promise(resolve => setTimeout(resolve, 350));
  }
}
