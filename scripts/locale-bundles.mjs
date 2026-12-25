import fs from 'node:fs';
import path from 'node:path';

// Keep the two editable catalogs. Move each historical literal into the same
// chunk as its caller, so a lazy panel needs no extra request or async lookup.
const historical = /\.[a-f0-9]{12}$/;
const calls = /\b(webMessage|coreMessage)\(\s*(['"])((?:web|core)\.[\w.-]+\.[a-f0-9]{12})\2(?=\s*[,\)])/g;

export function localeBundles() {
  let folder;
  const entries = new Map();
  const catalogs = new Map();
  function refresh() {
    entries.clear();
    catalogs.clear();
    for (const side of ['Web','Core']) {
      const file = path.join(folder, 'CairnMap.' + side + '.lang.json');
      const source = JSON.parse(fs.readFileSync(file, 'utf8'));
      for (const [key, row] of Object.entries(source.messages)) {
        if (!historical.test(key)) continue;
        if (!key.startsWith(side.toLowerCase() + '.') || entries.has(key) || !row.zh)
          throw Error('Invalid local message '+key);
        entries.set(key, row);
        delete source.messages[key];
      }
      catalogs.set(file, JSON.stringify(source));
    }
  }
  return {
    name:'cairn-local-language-bundles', enforce:'pre',
    configResolved(config) {
      folder = path.resolve(config.root,'src/i18n');
      refresh();
    },
    buildStart() {
      for (const file of catalogs.keys()) this.addWatchFile(file);
    },
    handleHotUpdate({file,server}) {
      if (!catalogs.has(path.resolve(file))) return;
      refresh();
      server.moduleGraph.invalidateAll();
      server.ws.send({type:'full-reload'});
      return [];
    },
    load(id) {
      if (!id.endsWith('.lang.json')) return;
      return catalogs.get(path.resolve(id));
    },
    transform(code, id) {
      if (!/\/src\/.*\.tsx?$/.test(id) || !code.includes('Message(')) return;
      const next=code.replace(calls, (_,fn,_quote,key)=>{
        const row=entries.get(key);
        if (!row || !key.startsWith(fn==='coreMessage'?'core.':'web.'))
          throw Error('Unknown local message '+key+' in '+id);
        return fn+'('+JSON.stringify(row);
      });
      if (next!==code) return {code:next,map:null};
    }
  };
}
