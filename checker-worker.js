/* 맞춤법 검사 작업자: 화면이 멈추지 않도록 따로 돌아가요 */
importScripts('./hunspell.js', './checker.js');
let speller = null, loading = null;
async function load() {
  if (speller) return;
  if (!loading) loading = (async () => {
    const [aff, dic, factory] = await Promise.all([
      fetch('./ko.aff.txt').then(r => { if (!r.ok) throw 'aff'; return r.arrayBuffer(); }),
      fetch('./ko.dic.txt').then(r => { if (!r.ok) throw 'dic'; return r.arrayBuffer(); }),
      HunspellAsm.loadModule()
    ]);
    const a = factory.mountBuffer(new Uint8Array(aff), 'ko.aff');
    const d = factory.mountBuffer(new Uint8Array(dic), 'ko.dic');
    speller = factory.create(a, d);
  })();
  try { await loading; } catch (e) { loading = null; throw e; }
}
self.onmessage = async e => {
  const { id, type } = e.data;
  try {
    if (type === 'init') { await load(); self.postMessage({ id, ok: true }); return; }
    if (type === 'check') {
      let sp = null;
      try { await load(); sp = speller; } catch (er) { sp = null; }
      const errors = KoChecker.check(e.data.text, sp, new Set(e.data.ignore || []));
      self.postMessage({ id, errors, dict: !!sp });
    }
  } catch (er) { self.postMessage({ id, error: String(er) }); }
};
