// Isolated disk storage with the Desktop FORTZONE contract, used by the Chromium tests.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = function progressFixture() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'fortzone-progress-'));
  const file = path.join(temp, 'battle-royale.json');
  const read = () => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  const allowed = ['br3d_binds','br3d_vol','br3d_stats','br3d_setup'];
  let puts = 0;
  function serve(u, req, res) {
    if (u === '/test-progress') {
      res.setHeader('Content-Type', 'text/html');
      res.end('<!doctype html><body><script src="/jarvis-progress.js" data-game="battle-royale"></script>');
      return true;
    }
    if (u !== '/api/games/progress/battle-royale') return false;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control','no-store');
    const reply = (code, value) => { res.writeHead(code); res.end(JSON.stringify(value)); };
    if (req.method === 'GET') reply(200, { snapshot: read() });
    else if (req.method === 'PUT') {
      let raw='';
      req.setEncoding('utf8');
      req.on('data', s => { raw+=s; });
      req.on('end', () => {
        try {
          const snapshot=JSON.parse(raw);
          assert(Number.isSafeInteger(snapshot.updatedAt) && snapshot.updatedAt>0);
          assert(raw.length<=8000000 && !Array.isArray(snapshot.entries));
          for (const [k,v] of Object.entries(snapshot.entries)) assert(allowed.includes(k) && typeof v==='string');
          if (read()?.updatedAt > snapshot.updatedAt) return reply(409,{ok:false});
          fs.writeFileSync(file,raw);
          puts++;
          reply(200,{ok:true,updatedAt:snapshot.updatedAt});
        } catch { reply(400,{ok:false}); }
      });
    } else reply(405,{ok:false});
    return true;
  }

  async function verify(browser, origin) {
    const page=await browser.newPage();
    try {
      const url=origin+'/test-progress';
      const ready=async()=>{await page.goto(url);await page.evaluate(()=>JarvisGameProgress.ready);};
      await ready();
      await page.evaluate(()=>{
        localStorage.setItem('jarvis.games.battle-royale',JSON.stringify({updatedAt:123,entries:{
          br3d_camera:'first',br3d_sensitivity:'117',br3d_stats:'{"wins":8}',br3d_vol:'0.5',
          br3d_setup:'{"mapId":"classic"}',br3d_binds:'{}'
        }}));
      });
      await ready();
      assert.deepEqual(await page.evaluate(()=>['br3d_camera','br3d_sensitivity','br3d_stats'].map(k=>localStorage.getItem(k))),['first','117','{"wins":8}']);
      await page.evaluate(async()=>{
        localStorage.setItem('br3d_sensitivity','125');
        localStorage.setItem('br3d_stats','{"wins":9}');
        await JarvisGameProgress.flush();
      });
      assert.equal(puts,1);
      assert.deepEqual(Object.keys(read().entries).sort(),allowed.slice().sort());
      assert.equal(read().entries.br3d_stats,'{"wins":9}');
      const disk=read();
      disk.updatedAt+=100;
      disk.entries.br3d_stats='{"wins":10}';
      fs.writeFileSync(file,JSON.stringify(disk));
      await ready();
      assert.deepEqual(await page.evaluate(()=>['br3d_camera','br3d_sensitivity','br3d_stats'].map(k=>localStorage.getItem(k))),['first','125','{"wins":10}']);
      let attempts=0;
      await page.route('**/api/games/progress/battle-royale',route=>{
        attempts++;
        return route.fulfill({status:404,body:'{}'});
      });
      await page.evaluate(async()=>{
        for(const n of [11,12]){
          localStorage.setItem('br3d_stats',JSON.stringify({wins:n}));
          await JarvisGameProgress.flush();
        }
      });
      assert.equal(attempts,1,'pause writes when the desktop route is unavailable');
      await page.unroute('**/api/games/progress/battle-royale');
      await ready();
      assert.equal(await page.evaluate(()=>localStorage.getItem('br3d_stats')),'{"wins":12}');
      await page.evaluate(async()=>{localStorage.setItem('br3d_vol','0.7');await JarvisGameProgress.flush();});
      assert.equal(read().entries.br3d_stats,'{"wins":12}');
      console.log('PASS: legacy saves, disk restore, local camera/sensitivity, offline fallback and recovery');
    } finally {
      await page.close();
      fs.rmSync(file,{force:true});
    }
  }
  return {serve, read, verify, close:()=>fs.rmSync(temp,{recursive:true,force:true})};
};
