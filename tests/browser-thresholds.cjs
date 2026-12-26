/* Threshold editor and numeric indicators. In-memory HA state only. */
const path=require('node:path');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
module.exports=async function(browser){
  let checks=0;
  const eq=(actual,expected,label)=>{assert.deepEqual(actual,expected,label);checks++;};
  const page=await browser.newPage({viewport:{width:1630,height:1120},locale:'ru-RU'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const output=path.resolve(__dirname,'artifacts');
  const screenshot=async (locator,name)=>locator.screenshot({path:path.join(output,'threshold-'+name+'.png')});
  try{
    await fs.mkdir(output,{recursive:true});
    await page.route('**/*',r=>r.abort());
    await page.setContent('<meta charset="utf-8"><style>body{margin:0;background:#111923}#panel{width:480px}</style><div id="panel"></div>');
    for(const file of ['../custom_components/hmi_panel/www/hmi-room-card.js','fixture-icons.js'])await page.addScriptTag({path:path.resolve(__dirname,file)});
    await page.evaluate(()=>{
      const state=(id,value,friendly,unit,attrs={})=>({entity_id:id,state:value,attributes:{friendly_name:friendly,unit_of_measurement:unit,...attrs}});
      const states=[state('sensor.co2','724','CO₂','ppm',{device_class:'carbon_dioxide'}),state('sensor.voc','385','VOC','ppb'),
        state('sensor.humidity','46','Влажность','%'),state('input_number.any','-2.75','Поправка','°C'),state('sensor.temp','23.6','Комната','°C'),
        state('climate.test','heat','Сейчас в комнате','',{current_temperature:23.6,temperature:23,target_temp_step:.5}),
        state('light.bed','off','Ночник',''),state('binary_sensor.glass','off','Окно','',{device_class:'window'}),
        state('fan.water','on','Увлажнитель','',{water_level:67,preset_modes:['Auto','Low'],preset_mode:'Low'})];
      window.actions=[];
      window.ha={states:Object.fromEntries(states.map(s=>[s.entity_id,s])),connected:true,connection:{connected:true},language:'ru',
        user:{is_admin:true,id:'qa'},config:{time_zone:'Europe/Moscow'},callService:async(...a)=>actions.push(a),callWS:async(...a)=>actions.push(a)};
      window.cfg=customElements.get('hmi-room-panel').getStubConfig(ha);
      const ids={co2:'sensor.co2',voc:'sensor.voc',humidity:'sensor.humidity',nightlight:'light.bed',humidifier:'fan.water',climate:'climate.test',heat:'climate.test',window:'binary_sensor.glass'};
      for(const w of cfg.widgets){
        if(ids[w.id])w.entity=ids[w.id];
        if(w.type==='header')Object.assign(w,{label:'Спальня',subtitle:'Климат и комфорт'});
        if(w.id==='heat')w.label='Обогрев';
        if(w.id==='climate')w.content_align='center';
      }
      window.card=document.createElement('hmi-room-panel');card.setConfig(cfg);card.hass=ha;document.querySelector('#panel').append(card);
      window.editor=document.createElement('hmi-room-panel-editor');editor.hass=ha;editor.setConfig(cfg);document.body.append(editor);
      editor.addEventListener('config-changed',e=>{window.saved=e.detail.config;card.setConfig(saved);card.hass=ha;});
      window.refresh=n=>{ha.states['sensor.co2'].state=String(n);card.hass={...ha};};
      editor.launch();
    });
    const ed=page.locator('hmi-room-panel-editor'),card=page.locator('hmi-room-panel');
    const ui=s=>ed.locator(s),set=async(s,value)=>{const el=ui(s);await el.fill(String(value));await el.press('Tab');};
    const choose=id=>ui('[data-select='+id+']').click(),cmd=id=>ui('[data-cmd='+id+']').click();
    const range=n=>ui('[data-range-from="'+n+'"]'),toggle=ui('[data-range-enable]');
    const test=()=>ed.evaluate(e=>e.widget.thresholds);
    const active=()=>ui('.canvas [data-widget-id=co2]').getAttribute('data-range');
    await choose('climate');eq(await toggle.count(),0,'No threshold UI on a thermostat control');
    await choose('co2');eq(await toggle.isChecked(),false,'Old configurations are opt-in');
    eq(await active(),null,'Unconfigured indicators unchanged');
    await toggle.check();
    eq((await test()).ranges.map(r=>r.from),[null,800,1200],'CO2 example boundaries');
    eq(await active(),'0','Low band on activation');
    for(const key of ['icon','background','border'])await ui('[data-range-target='+key+']').check();
    eq((await test()).targets,['value','icon','background','border'],'Independent targets can be combined');
    for(const [i,caption] of ['Низкий','Средний','Высокий'].entries())await set('[data-range-label="'+i+'"]',caption);
    await ui('[data-range-color="2"]').evaluate(el=>{el.value='#ff776d';el.dispatchEvent(new Event('change',{bubbles:true}));});
    eq((await test()).ranges[2].color,'#ff776d','User colour');
    await cmd('undo');eq((await test()).ranges[2].color,'#ff8078','Undo colour');
    await cmd('redo');eq((await test()).ranges[2].color,'#ff776d','Redo colour');
    await ui('[data-range-add]').click();eq((await test()).ranges.length,4,'Add band');
    await ui('[data-range-remove="3"]').click();eq((await test()).ranges.length,3,'Remove band');
    await range(2).fill('800');await range(2).press('Tab');
    eq(await ui('.range-error').isVisible(),true,'Duplicate rejected');
    await cmd('apply');eq(await ed.evaluate(e=>e.dialog.open),true,'Cannot apply bad limits');
    await range(2).fill('700');await range(2).press('Tab');eq((await test()).ranges[2].from,1200,'Cannot reverse limits');
    await range(2).fill('1200');await range(2).press('Tab');
    eq(await ui('.range-error').isVisible(),false,'Correction clears error');
    const before=await ed.evaluate(e=>[JSON.stringify(e.draft),e.history.length]);
    await ui('[data-range-slider]').evaluate(el=>{el.value='1250';el.dispatchEvent(new Event('input',{bubbles:true}));});
    eq(await active(),'2','Slider drives the canvas');
    await page.evaluate(()=>editor.hass={...ha});
    eq(await active(),'2','Preview survives HA refresh');
    await set('[data-range-exact]','799,99');eq(await active(),'0','Unrounded value with decimal comma');
    await set('[data-range-exact]','800');eq(await active(),'1','Preview includes lower limit');
    await set('[data-range-exact]','1200');eq(await active(),'2','Second limit included');
    eq(await ed.evaluate(e=>[JSON.stringify(e.draft),e.history.length]),before,'Preview creates no edit or history');
    await ui('.thresholds').evaluate(el=>el.scrollIntoView({block:'center'}));
    await screenshot(ui('.thresholds'),'settings');
    await screenshot(ui('.builder'),'builder');
    await ui('[data-range-live]').click();eq(await active(),'0','Reset to HA value');
    await toggle.uncheck();eq(await active(),null,'Disable resets colour');
    await toggle.check();eq((await test()).ranges[2].label,'Высокий','Options retained when disabled');
    await choose('voc');eq(await toggle.isChecked(),false,'Per-indicator switch');
    await choose('co2');await set('[data-range-exact]','1350');await cmd('apply');
    const tile=card.locator('[data-widget-id=co2]');
    eq(await tile.getAttribute('data-range'),'0','Saved card uses actual reading');
    eq(await tile.locator('.range-caption').textContent(),'Низкий','Caption stays visible');
    eq(await card.locator('[data-widget-id=voc]').getAttribute('data-range'),null,'Adjacent widget untouched');
    eq(await page.evaluate(()=>JSON.stringify(saved).includes('thresholdTest')),false,'No test state in config');
    for(const [v,i] of [[-2,0],[0,0],[799.99,0],[800,1],[1199.99,1],[1200,2],[9999,2],['unknown',null],['unavailable',null],['',null],['on',null],['Infinity',null],['0xFF',null]]){
      await page.evaluate(n=>refresh(n),v);eq(await tile.getAttribute('data-range'),i===null?null:String(i),'Live band '+v);
    }
    await page.evaluate(()=>refresh(1280));
    const appearance=()=>tile.evaluate(el=>({bg:getComputedStyle(el).backgroundColor,ink:getComputedStyle(el.querySelector('.gw-value')).color,
      border:getComputedStyle(el.querySelector('.gw-content')).boxShadow,dot:!!el.querySelector('.range-dot')}));
    const all=await appearance();
    eq(all.ink,'rgb(255, 119, 109)','Chosen colour on reading');
    eq(all.dot,true,'Dot when no icon');
    eq(all.border.includes('255, 119, 109'),true,'Inset border');
    eq(all.bg!=='rgb(28, 34, 40)',true,'Tinted background');
    await page.evaluate(()=>{ha.connected=false;card.hass={...ha};});
    eq(await tile.getAttribute('data-range'),null,'No threshold when disconnected');
    await page.evaluate(()=>{ha.connected=true;card.hass={...ha};});
    eq(await tile.getAttribute('data-range'),'2','Restore after reconnect');
    await page.evaluate(()=>{editor.launch();});await choose('co2');
    eq((await test()).ranges.map(r=>r.label),['Низкий','Средний','Высокий'],'Reopen retains labels');
    await page.evaluate(async()=>{const f=new File([JSON.stringify(editor.draft)],'layout.json');editor.draft.widgets.find(w=>w.id==='co2').thresholds.enabled=false;await editor.importFile(f);});
    await choose('co2');eq(await toggle.isChecked(),true,'Import keeps thresholds');
    await ui('[data-language]').selectOption('en');
    eq((await ui('.range-enable').textContent()).includes('Colour thresholds'),true,'English labels');
    await page.evaluate(()=>editor.finish(false));
    const setCard=async opt=>page.evaluate(opts=>{
      const c=structuredClone(saved),w=c.widgets.find(w=>w.id==='co2');
      Object.assign(w,opts.widget||{});Object.assign(w.thresholds,opts.thresholds||{});
      card.setConfig(c);card.hass={...ha};
    },opt);
    await setCard({thresholds:{targets:['icon']},widget:{icon:'mdi:lamp-outline'}});
    eq(await tile.locator('ha-icon').evaluate(el=>getComputedStyle(el).color),all.ink,'Selected icon has threshold colour');
    eq((await appearance()).ink!==all.ink,true,'Icon-only keeps original value colour');
    await setCard({thresholds:{targets:['border']}});
    const edge=await appearance();eq(edge.dot,false,'Border alone has no dot');eq(edge.ink!==all.ink&&edge.border.includes('255, 119, 109'),true,'Border alone');
    await setCard({thresholds:{targets:['background']}});eq((await appearance()).bg,all.bg,'Background alone');
    await setCard({thresholds:{ranges:[{from:null,color:'#ffffff'},{from:10,color:'red;display:none'}]}});
    eq(await tile.getAttribute('data-range'),null,'Invalid imported colour ignored');
    await setCard({thresholds:{ranges:[{from:null,color:'#ffffff'},{from:-2.75,color:'#afff8a',label:'<b>Новый</b>'}]},widget:{entity:'input_number.any',decimals:2}});
    eq(await tile.getAttribute('data-range'),'1','Any numeric HA entity and negative decimals');
    eq(await tile.locator('.range-caption').textContent(),'<b>Новый</b>','Caption escaped');
    eq(await tile.locator('.range-caption b').count(),0,'Caption treated as text');
    await page.evaluate(()=>{
      const c=structuredClone(saved);
      const opts=c.widgets.find(w=>w.id==='co2').thresholds;
      for(const w of c.widgets.filter(w=>w.type==='sensor')){
        w.thresholds=structuredClone(opts);
        if(w.id==='humidity'){w.thresholds.ranges[1].from=50;w.thresholds.ranges[2].from=80;w.thresholds.ranges.forEach(r=>r.label='');}
        if(w.id==='voc'){w.thresholds.ranges[1].from=300;w.thresholds.ranges[2].from=700;w.thresholds.ranges.forEach(r=>r.label='');}
      }
      card.setConfig(c);card.hass={...ha};
    });
    eq(await card.locator('[data-range]').evaluateAll(els=>els.map(e=>e.dataset.range)),['0','2','1'],'Independent ranges in the same row');
    eq(await card.locator('[data-range]').evaluateAll(els=>els.every(e=>[...e.querySelectorAll('small,strong')].every(n=>n.getBoundingClientRect().bottom<=e.getBoundingClientRect().bottom+1&&n.scrollWidth<=n.clientWidth+1))),true,'No overflow on 144x64 indicators');
    await screenshot(card.locator('.screen'),'examples');
    eq(await page.evaluate(()=>actions),[],'No device calls');
    eq(errors,[],'No script errors');
    return {checks};
  }finally{await page.close();}
};
if(require.main===module)(async()=>{
  const b=await require('playwright').chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
  try{console.log(await module.exports(b));}finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
