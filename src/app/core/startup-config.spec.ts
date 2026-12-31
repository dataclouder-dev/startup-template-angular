import { loadStartupConfig } from './startup-config';

describe('Runtime configuration before bootstrap', () => {
  const config = { projectName: 'Demo', backendNodeUrl: '' };

  it('accepts the same-origin configuration and requests the current deployment', async () => {
    const fetchSpy = spyOn(window, 'fetch').and.resolveTo(Response.json(config));
    expect(await loadStartupConfig('/config.json')).toEqual(config);
    expect(fetchSpy).toHaveBeenCalledOnceWith('/config.json', jasmine.objectContaining({
      cache: 'no-store', headers: { 'ngsw-bypass': 'true' }, redirect: 'error',
    }));
  });

  it('recovers after a 504 with an empty body', async () => {
    const fetchSpy = spyOn(window, 'fetch').and.returnValues(
      Promise.resolve(new Response(null, { status: 504 })),
      Promise.resolve(Response.json(config)),
    );
    expect(await loadStartupConfig('/config.json')).toEqual(config);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('gives control back to the recovery screen after two failed requests', async () => {
    const fetchSpy = spyOn(window, 'fetch').and.resolveTo(new Response(null, { status: 504 }));
    await expectAsync(loadStartupConfig('/config.json')).toBeRejectedWithError('HTTP 504');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('does not bootstrap with HTML or an incomplete object', async () => {
    spyOn(window, 'fetch').and.returnValues(
      Promise.resolve(new Response('<html>Sign in</html>')),
      Promise.resolve(Response.json({})),
    );
    await expectAsync(loadStartupConfig('/config.json')).toBeRejectedWithError('Missing application settings');
  });

  it('allows partial brand settings', async () => {
    spyOn(window, 'fetch').and.resolveTo(Response.json({ brandName: 'Demo' }));
    expect(await loadStartupConfig('/brand.config.json')).toEqual({ brandName: 'Demo' });
  });
});
