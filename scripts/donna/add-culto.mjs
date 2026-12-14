// uso: node add-culto.mjs <AAAA-MM-DD> "<música>|<tom>|<ministro>" ...  -> põe músicas num culto já criado (Opera via CDP 9222).
// Sem SAVE=1 é teste a seco. Se a música já está no culto, não duplica (só ajusta o tom). Fecha a aba.
const [,, data, ...itens] = process.argv;
const t = await (await fetch('http://127.0.0.1:9222/json/new?' + encodeURI('https://tp-flame-organization.vercel.app'), { method: 'PUT' })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => (ws.onopen = r));
await new Promise(r => setTimeout(r, 8000));
const expr = `(async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));const s=()=>window.storage;
for(let i=0;i<20&&!(s()&&s().getMusicas().length&&s().getCultos().length);i++) await sl(1500);
const live=a=>a.filter(x=>!x.Excluido_Em);const norm=x=>x.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().trim();
const cultos=live(s().getCultos()).filter(c=>c.Data.startsWith(${JSON.stringify(data)}));
if(cultos.length!==1) return 'cultos nessa data: '+cultos.length;
const c=cultos[0];const out=['CULTO '+c.Data+' '+(c.Nome||c.Titulo||'')];
const nomes=[...new Set(live(s().getRepertorio()).map(r=>r.Dirigente).filter(Boolean))];out.push('ministros já usados: '+nomes.join(', '));
for(const [nome,tom,min] of ${JSON.stringify(itens.map(i => i.split('|')))}){
  const m=live(s().getMusicas()).filter(m=>norm(m.Nome)===norm(nome));
  if(m.length!==1){out.push(nome+': músicas achadas '+m.length);continue;}
  const vs=live(s().getVersoes()).filter(v=>v.ID_Musica===m[0].ID);
  const dir=nomes.find(n=>norm(n).startsWith(norm(min)))||min;
  const ja=live(s().getRepertorio()).find(r=>r.ID_Culto===c.ID&&vs.some(v=>v.ID===r.ID_Versao));
  const v=ja?vs.find(x=>x.ID===ja.ID_Versao):vs[0];
  const tc=v.Tom===tom?'':tom;
  out.push(nome+': original '+v.Tom+' -> '+tom+', ministro '+(ja?ja.Dirigente:dir)+(ja?' (já estava no culto)':'')+' | versões '+vs.length);
  if(!${process.env.SAVE === '1'}) continue;
  const id=ja?ja.ID:s().addSongToRepertorio(c.ID,v.ID,dir).ID;
  s().setRepertorioTom(id,tc);
}
await sl(4000);
for(const r of live(s().getRepertorio()).filter(r=>r.ID_Culto===c.ID).sort((a,b)=>a.Ordem-b.Ordem)){
  const v=s().getVersoes().find(v=>v.ID===r.ID_Versao);
  out.push(r.Ordem+'. '+s().getMusicas().find(m=>m.ID===v.ID_Musica).Nome+' | '+(r.Tom_Culto||v.Tom)+' | '+r.Dirigente);
}
return out.join('\\n');})()`;
ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true, awaitPromise: true } }));
await new Promise(r => (ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id === 1) { console.log(m.result?.result?.value ?? JSON.stringify(m).slice(0, 600)); r(); } }));
await fetch('http://127.0.0.1:9222/json/close/' + t.id); process.exit(0);
