/* Serve the exact HA loader and a second local copy of the card with a new
 * version string. No browser profile, Home Assistant connection or real device. */
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs/promises');
module.exports=async function(browser){
  let checks=0;
  const eq=(actual,expected,name)=>{assert.deepEqual(actual,expected,name);checks++;};
  const base=path.resolve(__dirname,'../custom_components/hmi_panel');
  const current=JSON.parse(await fs.readFile(path.join(base,'manifest.json'),'utf8')).version;
  const next=current.replace(/\d+$/,p=>String(+p+1));
  const loader=await fs.readFile(path.join(base,'www/hmi-panel-loader.js'),'utf8');
  const bundle=await fs.readFile(path.join(base,'www/hmi-room-card.js'),'utf8');
  const out=path.resolve(__dirname,'artifacts');
  await fs.mkdir(out,{recursive:true});
  async function setup(android=false,{staleShell=false,clock=false}={}){
    const page=await browser.newPage({viewport:android?{width:480,height:480}:{width:1550,height:1090},
      ...(android?{hasTouch:true,userAgent:'Android HmiKiosk/1.3.0'}:{}),locale:'ru-RU'});
    page.setDefaultTimeout(5000);
    if(clock)await page.clock.install();
    const errors=[],requested=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async r=>{
      const u=new URL(r.request().url()),v=u.searchParams.get('v');
      if(u.origin!=='https://panel.example.invalid')return r.abort();
      if(u.pathname==='/dashboard')return r.fulfill({contentType:'text/html; charset=utf-8',body:
        '<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#f8f8f8}#holder{width:480px}</style><main id="holder"></main><script type="module" src="/hmi_panel_static/hmi-panel-loader.js?v='+current+'"></script>'});
      if(u.pathname==='/hmi_panel_static/hmi-panel-loader.js')return r.fulfill({contentType:'application/javascript',body:loader});
      if(u.pathname==='/hmi_panel_static/hmi-room-card.js'&&[current,next].includes(v)){
        requested.push(v);
        if(v===next&&android&&!u.searchParams.has('retry'))return r.abort();
        const served=staleShell?next:v;
        return r.fulfill({contentType:'application/javascript',body:bundle.replace("static get version(){return '"+current+"';}","static get version(){return '"+served+"';}")});
      }
      errors.push(u.pathname);return r.abort();
    });
    await page.goto('https://panel.example.invalid/dashboard');
    await page.waitForFunction(()=>customElements.get('hmi-room-panel')!=null);
    await page.addScriptTag({path:path.resolve(__dirname,'fixture-icons.js')});
    await page.evaluate(({current,android})=>{
      window.serverVersion=current;window.calls=[];window.saved=[];window.boot=performance.timeOrigin;
      window.conn=new EventTarget();conn.connected=true;
      window.ready=()=>conn.dispatchEvent(new Event('ready'));
      window.ha={language:'ru',locale:{language:'ru'},config:{time_zone:'Europe/Moscow'},user:{is_admin:false},connected:true,connection:conn,
        callWS:async message=>{calls.push(message.type);if(!serverVersion)throw Error('offline');return {version:serverVersion};},
        callService:()=>{throw Error('No device commands expected');},
        states:{'sensor.demo':{state:'925',attributes:{friendly_name:'CO₂',device_class:'carbon_dioxide',unit_of_measurement:'ppm'}}}};
      const C=customElements.get('hmi-room-panel');
      window.cfg=C.getStubConfig(ha);
      const co2=cfg.widgets.find(w=>w.id==='co2');co2.entity='sensor.demo';
      cfg.pages=[{id:'other',kind:'page',title:'Показатели',widgets:[{...co2,id:'second'}]}];
      if(android){
        window.brightness=[];
        window.HmiKiosk={setBrightness:x=>brightness.push(x),getState:()=>'{}'};
        cfg.night_start='00:00';cfg.night_end='00:00';cfg.idle_seconds=60;
      }
      window.card=document.createElement('hmi-room-panel');card.setConfig(cfg);card.hass=ha;document.querySelector('#holder').append(card);
      if(!android){
        window.ed=C.getConfigElement();ed.hass=ha;ed.setConfig(cfg);document.body.append(ed);
        ed.addEventListener('config-changed',e=>saved.push(e.detail.config));
      }
    },{current:staleShell?next:current,android});
    return {page,requested,errors};
  }
  const {page,requested,errors}=await setup();
  try{
    const ed=page.locator('hmi-room-panel-editor'),badge=ed.locator('.topbar .build-version');
    const capture=async name=>ed.locator('.topbar').screenshot({path:path.join(out,'version-'+name+'.png')});
    eq(await page.evaluate(()=>calls),['hmi_panel/version'],'Shared initial check for card and editor');
    eq(await page.evaluate(()=>customElements.get('hmi-room-panel').version),current,'Loaded version');
    eq(await ed.locator('.intro .build-version').textContent(),'v'+current,'Intro version');
    eq(await page.evaluate(()=>card.getCardSize()),8,'Card API preserved');
    await ed.locator('[data-launch]').click();
    await ed.locator('[data-select=co2]').click();
    eq(await badge.textContent(),'v'+current,'Title carries actual version');
    await ed.locator('[data-range-enable]').check();
    await capture('current');
    await page.evaluate(()=>{window.original=ed.view;card.view.lastTouch=Date.now()-4000;card.view.navigate('other');serverVersion='../../untrusted';ready();});
    eq(requested,[current],'Reject malformed version without importing a URL');
    await page.evaluate(()=>{serverVersion=null;ready()});
    eq(await badge.textContent(),'v'+current,'Server unavailable leaves page working');
    await page.evaluate(v=>{serverVersion=v;ready();},next);
    await page.waitForFunction(v=>card.build.version===v,next);
    eq(await badge.textContent(),'v'+current+' → v'+next,'Open editor shows pending version');
    eq(await page.evaluate(()=>ed.view===original&&ed.view.dialog.open),true,'No forced interruption');
    eq(await page.evaluate(()=>card.view.activePage),'other','Card keeps the selected screen');
    eq(await page.evaluate(()=>card.view.q('.gw-value').textContent),'925ppm','New render retains real config and updates');
    eq(await page.evaluate(()=>ed.view.widget.thresholds.enabled),true,'Pending edits retained');
    await capture('pending');
    await ed.locator('[data-cmd=cancel]').click();
    await ed.locator('[data-keep]').click();
    await page.waitForTimeout(1100);
    eq(await page.evaluate(()=>ed.view===original&&!!ed.view.recovery),true,'Closed draft retained');
    await ed.locator('[data-recover]').click();
    eq(await ed.locator('[data-range-enable]').isChecked(),true,'Recovered edited checkbox');
    eq(await page.evaluate(()=>ed.view.history.length>0),true,'Undo history restored');
    await ed.locator('[data-cmd=apply]').click();
    await page.waitForFunction(v=>ed.build.version===v,next);
    eq(await page.evaluate(()=>saved.length),1,'Single HA config event');
    eq(await page.evaluate(()=>ed.view._config.widgets.find(w=>w.id==='co2').thresholds.enabled),true,'Applied config after editor upgrade');
    await ed.locator('[data-launch]').click();
    eq(await badge.textContent(),'v'+next,'New editor version when reopened');
    await ed.locator('[data-language]').selectOption('en');
    eq(await badge.getAttribute('title'),'Loaded builder version','Translated version');
    eq(await page.evaluate(()=>performance.timeOrigin===boot),true,'Document never reloaded');
    eq(requested,[current,next],'One import per version');
    eq(await page.evaluate(()=>calls.every(t=>t==='hmi_panel/version')),true,'Version only');
    eq(await page.evaluate(()=>window.customCards.filter(c=>c.type==='hmi-room-panel').length),1,'Single entry in HA picker');
    eq(errors,[],'No errors during upgrade');
    eq(await page.evaluate(async()=>{ed.remove();card.remove();const n=calls.length;ready();return calls.length===n;}),true,'Ready listener detached');
  }finally{await page.close();}
  const kiosk=await setup(true);
  try{
    const p=kiosk.page;
    eq(await p.evaluate(()=>!!card.view.q('dialog[open]')),true,'Android full screen');
    await p.evaluate(v=>{card.view.open('settings');serverVersion=v;ready();},next);
    await p.waitForFunction(()=>calls.length>=2);
    await p.waitForTimeout(350);
    eq(await p.evaluate(()=>card.build.version),current,'Transient download failure leaves previous version working');
    await p.evaluate(()=>ready());
    await p.waitForFunction(v=>customElements.get('hmi-room-panel').version===v,next);
    eq(await p.evaluate(()=>card.build.version),current,'No replacement over the service menu');
    await p.evaluate(()=>{card.view.close();card.view.lastTouch=Date.now()-70000;card.view.tick();});
    eq(await p.evaluate(()=>!card.view.q('.clock').hidden&&card.view.clockShown),true,'Clock active before swap');
    await p.waitForFunction(v=>card.build.version===v,next);
    eq(await p.evaluate(()=>card.view.q('dialog[open]')!=null),true,'Kiosk remains in full screen');
    eq(await p.evaluate(()=>!card.view.q('.clock').hidden&&card.view.clockShown),true,'Clock stays visible after upgrade');
    eq(await p.evaluate(()=>performance.timeOrigin===boot),true,'No Android page reload');
    eq(kiosk.requested,[current,next,next],'Failed module retried with fresh URL');
    eq(kiosk.errors,[],'No uncaught errors on Android');
  }finally{await kiosk.page.close();}
  // An old HA document may request the previous URL after HA has already
  // replaced the JS on disk. Use the version in the file that actually ran.
  const cached=await setup(false,{staleShell:true});
  try{
    eq(await cached.page.evaluate(()=>card.build.version),next,'Current card despite stale loader URL');
    eq(await cached.page.locator('.intro .build-version').textContent(),'v'+next,'Actual build on the cached page');
    eq(cached.requested,[current],'No loop importing the stale URL');
    eq(cached.errors,[],'No errors on an outdated HA page');
  }finally{await cached.page.close();}
  // Simulate a restart without the ready event, then a late response from
  // the old connection. No real five-minute delay is needed.
  const background=await setup(false,{clock:true});
  try{
    const p=background.page;
    await p.evaluate(v=>{window.initialDocument=document;serverVersion=v;},next);
    await p.clock.fastForward(300001);
    await p.waitForFunction(v=>ed.build.version===v&&card.build.version===v,next);
    eq(await p.evaluate(()=>calls.length),2,'Five-minute fallback when reconnect was missed');
    eq(await p.evaluate(()=>window.initialDocument===document),true,'No forced refresh at the interval');
    await p.evaluate(()=>{
      const request=ha.callWS;
      ha.callWS=()=>new Promise(resolve=>{window.finishOld=resolve;});
      ready();
      ha.callWS=request;
      conn.connected=false;
      card.hass=ha;
      conn.connected=true;
      card.hass=ha;
    });
    await p.evaluate(v=>finishOld({version:v}),current);
    eq(await p.evaluate(()=>calls.length),3,'Hass reconnection without ready is detected');
    eq(await p.evaluate(()=>customElements.get('hmi-room-panel').version),next,'Old connection cannot roll back the loaded version');
    eq(background.errors,[],'No timer or reconnection errors');
  }finally{await background.page.close();}
  return {checks};
};
if(require.main===module)(async()=>{
  const browser=await require('playwright').chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
  try{console.log(await module.exports(browser));}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
