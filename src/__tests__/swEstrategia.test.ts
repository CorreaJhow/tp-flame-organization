// @vitest-environment node
import fs from 'fs';
import vm from 'vm';
import { describe, it, expect } from 'vitest';

/** Roda o sw.js real com caches e rede de mentira. */
function carregar(rede: (url: string) => Promise<Response>) {
  const loja = new Map<string, Response>();
  const chave = (r: any) => new URL(typeof r === 'string' ? r : r.url, 'https://app.test').pathname;
  const cache = { put: async (r: any, res: Response) => void loja.set(chave(r), res), addAll: async () => {} };
  const ouvintes: Record<string, any> = {};
  vm.runInNewContext(fs.readFileSync('public/sw.js', 'utf8'), {
    self: { location: { origin: 'https://app.test' }, addEventListener: (n: string, f: any) => (ouvintes[n] = f), skipWaiting() {}, clients: { claim() {} } },
    caches: { open: async () => cache, match: async (r: any) => loja.get(chave(r))?.clone(), keys: async () => [], delete: async () => true },
    fetch: (r: any) => rede(r.url), URL, Response, Headers, setTimeout, clearTimeout, Promise
  });
  const pedir = (url: string, mode = 'cors') => {
    let resposta: Promise<Response> | undefined;
    ouvintes.fetch({ request: { url, method: 'GET', mode, headers: new Headers() }, respondWith: (p: any) => (resposta = p), waitUntil() {} });
    return resposta;
  };
  return { loja, pedir };
}

const nuncaResponde = () => new Promise<Response>(() => {});

describe('service worker', () => {
  it('arquivo com hash já guardado sai do cache sem esperar a rede', async () => {
    const { loja, pedir } = carregar(nuncaResponde);
    loja.set('/assets/index-abc.js', new Response('js'));
    expect(await (await pedir('https://app.test/assets/index-abc.js'))!.text()).toBe('js');
  });

  it('em rede fraca, abre a página pelo cache depois de poucos segundos', async () => {
    const { loja, pedir } = carregar(nuncaResponde);
    loja.set('/', new Response('pagina'));
    expect(await (await pedir('https://app.test/', 'navigate'))!.text()).toBe('pagina');
  }, 8000);

  it('não intercepta outros domínios (Firestore, login)', () => {
    const { pedir } = carregar(nuncaResponde);
    expect(pedir('https://firestore.googleapis.com/x')).toBeUndefined();
  });
});
