// Shared by the browser suite and an isolated, network-free Android WebView.
// Always use the in-memory state below. Never attach these fixtures to a live dashboard.
window.checkRoomPanel=async function(capture,tap){
  if(document.querySelector('home-assistant')||window.HmiKiosk)throw Error('Use an isolated fixture');
  const checks=[],commands=[],levels=[];
  function check(condition,label){if(!condition)throw Error(label);checks.push(label);}
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const touch=async element=>{
    const r=element.getBoundingClientRect();
    await tap(Math.round(r.x+r.width/2),Math.round(r.y+r.height/2));
    await delay(110);
  };
  const state=(id,value,name,props={})=>({entity_id:id,state:value,attributes:{friendly_name:name,...props}});
  const hvac=state('climate.test','heat','Климат',{temperature:22.5,current_temperature:23.4,target_temp_step:.5,min_temp:5,max_temp:35,hvac_modes:['heat','off']});
  const fan=state('fan.test','off','Увлажнитель',{water_level:20,preset_modes:['Auto','Low','Mid','High'],preset_mode:null,mode:1});
  const lamp=state('light.test','off','Ночник');
  const entities=[hvac,fan,lamp,state('sensor.room','25.2','Температура'),state('sensor.rh','43','Влажность',{unit_of_measurement:'%'}),
    state('binary_sensor.glass','off','Окно',{device_class:'window'}),state('alarm_control_panel.test','armed_away','Охрана'),
    state('button.test','unknown','Кнопка'),state('input_button.test','unknown','Команда'),state('scene.test','unknown','Сцена'),
    state('humidifier.test','on','Увлажнитель',{available_modes:['0','1'],mode:1})];
  const record=async(domain,action,data)=>{commands.push({domain,action,...data});};
  const ha={connected:true,connection:{connected:true},config:{time_zone:'Europe/Moscow'},language:'ru',locale:{language:'ru'},
    states:Object.fromEntries(entities.map(s=>[s.entity_id,s])),callService:record,user:{id:'fixture',is_admin:true}};
  const cfg=customElements.get('hmi-room-panel').getStubConfig(ha);
  const bindings={climate:hvac.entity_id,heat:hvac.entity_id,humidity:'sensor.rh',nightlight:lamp.entity_id,humidifier:fan.entity_id,window:'binary_sensor.glass',co2:'binary_sensor.glass',voc:lamp.entity_id};
  for(const w of cfg.widgets){
    if(bindings[w.id])w.entity=bindings[w.id];
    if(w.type==='header')Object.assign(w,{label:'Тестовая комната',subtitle:'Проверка панели'});
    if(w.type==='thermostat'){w.content_align='center';delete w.temperature_entity;}
    if(['co2','voc'].includes(w.id))w.label='';
    if(w.id==='heat')w.label='Обогрев';
  }
  delete cfg.temperature;
  Object.assign(cfg,{day_brightness:72,night_brightness:4.5,background:'#101418',idle_seconds:60,accent_color:'#96c6ef',
    pages:[{id:'p2',title:'Свет',kind:'page',background:'#223344',widgets:[]}]});
  const card=document.createElement('hmi-room-panel');
  window.HmiKiosk={getState:()=>JSON.stringify({owner:true,locked:true,pinUiVersion:2}),setBrightness:n=>levels.push(n),endAdminSession:()=>{},
    requestSettings:()=>card.open('settings')};
  const refresh=()=>card.hass={...ha},q=s=>card.q(s),plus=()=>q('.gw-adjust [data-direction="1"]');
  const apply=c=>{card.setConfig(c);refresh();};
  let editor;
  try{
    apply(cfg);document.body.append(card);
    check(levels.at(-1)===.72,'initial brightness');
    card.previewClock();check(levels.at(-1)===.045&&q('[data-clock-temp]').textContent==='23,4','clock brightness and temperature');
    card.clockPreview=false;card.setClock(false);check(levels.at(-1)===.72,'wake brightness');
    apply({...cfg,day_brightness:61});check(levels.at(-1)===.61,'brightness after config change');
    apply({...cfg,day_brightness:100,night_brightness:1});card.previewClock();card.clockPreview=false;card.setClock(false);
    check(levels.slice(-3).join(',')==='0.9,0.035,0.9','native limits');
    apply(cfg);
    const a=hvac.attributes;
    await touch(plus());await card.serviceQueue;
    check(commands.length===1&&commands[0].temperature===23,'touch increases the target exactly once');
    a.temperature=23;refresh();await touch(q('.gw-adjust button'));await card.serviceQueue;
    check(commands.length===2&&commands[1].temperature===22.5,'touch decreases the target exactly once');
    a.temperature=22.5;commands.length=0;refresh();
    card.previewClock();await touch(plus());
    check(!card.clockShown&&commands.length===0,'first touch only wakes the clock');
    await delay(460);
    for(const bad of [null,'','  ',undefined,NaN,'20C',false]){
      a.temperature=bad;refresh();check(plus().disabled&&q('.gw-adjust button').disabled,'invalid target '+String(bad));
      card.widgetAction(cfg.widgets.find(w=>w.id==='climate'),'step',1);
    }
    check(commands.length===0,'no command for empty setpoint');
    Object.assign(a,{temperature:null,target_temp_low:18,target_temp_high:24});refresh();
    check(plus().disabled&&q('.gw-adjust b').textContent.includes('18,0–24,0'),'range is read only');
    delete a.target_temp_low;delete a.target_temp_high;
    a.temperature=22.5;hvac.state='unavailable';refresh();
    check(plus().disabled&&!q('.gw-thermostat').textContent.includes('23,4'),'no stale temperature');
    const withSensor=JSON.parse(JSON.stringify(cfg));withSensor.widgets.find(w=>w.id==='climate').temperature_entity='sensor.room';apply(withSensor);
    check(q('.gw-thermostat .gw-value').textContent.includes('25,2')&&plus().disabled,'independent sensor');
    hvac.state='heat';ha.callService=async(d,s,p)=>{await record(d,s,p);await delay(450);a.temperature=p.temperature;refresh();};
    apply(cfg);
    for(let i=0;i<3;i++){plus().click();await delay(35);}
    check(q('.gw-adjust b').getAttribute('aria-busy')==='true','pending target');
    await card.serviceQueue;
    check(commands.map(c=>c.temperature).join(',')==='23,23.5,24'&&q('.gw-adjust b').textContent==='24,0°','three quick taps');
    check(!card.targets.size,'confirmed target clears pending state');
    commands.length=0;ha.callService=async(...args)=>{await record(...args);throw Error('Тестовый отказ');};refresh();
    plus().click();plus().click();await card.serviceQueue;
    check(q('.gw-adjust b').textContent==='24,0°'&&commands.length===1,'rejected target and dependent request');
    q('.gw-humidifier .gw-device-label').click();q('[data-device-control=power]').click();await card.serviceQueue;
    check(q('[data-device-control=power]').getAttribute('aria-pressed')==='false','rejected power rolled back');card.close();
    ha.callService=record;apply(cfg);
    check(q('.gw-mode-label').textContent==='Режим','unknown numeric mode is not a preset');
    check(q('[data-widget-id=co2] .gw-value').textContent==='Закрыто'&&q('[data-widget-id=voc] .gw-value').textContent==='Выключен','binary labels');
    await capture('home');
    fan.attributes.mode='Low';refresh();await touch(q('.gw-mode'));
    check(!q('[data-overlay=grid-details]').hidden,'mode button opens with one touch');
    check(q('.gw-mode-label').textContent==='Тихо'&&q('.detail-option[aria-pressed=true]')?.dataset.choiceValue==='Low','matching option on both screens');
    await capture('modes');await touch(q('[data-overlay=grid-details] [data-close]'));
    check(q('[data-overlay=grid-details]').hidden,'back touch leaves mode unchanged');
    const numeric=JSON.parse(JSON.stringify(cfg));numeric.widgets.find(w=>w.id==='humidifier').entity='humidifier.test';apply(numeric);q('.gw-mode').click();
    check(q('.gw-mode-label').textContent==='1'&&q('.detail-option[aria-pressed=true]')?.dataset.choiceValue==='1','valid numeric option');card.close();
    const unavailable={...cfg,widgets:cfg.widgets.filter(w=>!['heat','window'].includes(w.id)).concat([{type:'sensor',id:'guard',entity:'alarm_control_panel.test',x:16,y:442,w:448,h:38,label_size:10,font_size:14}])};
    apply(unavailable);commands.length=0;plus().click();ha.connected=false;ha.connection.connected=false;refresh();
    check(!q('.offline').hidden&&q('.gw-power').disabled&&q('[data-widget-id=guard] .gw-value').textContent==='Недоступно','no stale alarm when offline');
    check(q('.offline').getBoundingClientRect().top>=q('[data-widget-id=guard]').getBoundingClientRect().bottom-.5,'offline banner reserves space');
    await capture('offline');q('.gw-settings button').click();
    check(!q('[data-overlay=settings]').hidden,'local menu remains available');card.close();
    ha.connected=true;ha.connection.connected=true;refresh();await delay(50);
    check(commands.length===0&&q('.offline').hidden&&!q('.gw-power').disabled,'reconnect without replay');
    const actions=['button.test','input_button.test','scene.test'].map((entity,i)=>({entity,type:'button',id:'run'+i,x:16,y:32+i*80,w:448,h:56}));
    apply({...cfg,widgets:actions});
    for(const b of card.all('.gw-button button'))b.click();
    await card.serviceQueue;
    check(commands.map(o=>o.action).join(',')==='press,press,turn_on','first run actions');
    check(q('.gw-button button').getAttribute('aria-pressed')==='true','momentary confirmation');
    ha.states['scene.test'].state='2026-01-03T11:01:05+00:00';ha.states['button.test'].state='unavailable';refresh();await delay(930);
    check(q('.gw-button button').disabled&&!q('.gw-button button[aria-pressed=true]'),'unavailable blocked and timestamp inactive');
    apply(cfg);
    editor=document.createElement('hmi-room-panel-editor');editor.hass=ha;editor.setConfig(cfg);document.body.append(editor);editor.launch();
    const field=s=>editor.dialog.querySelector(s);
    field('[data-page=p2]').click();
    const bg=field('[data-field=background]');check(bg.value==='#223344','second page initial colour');
    bg.value='#006688';bg.dispatchEvent(new Event('change',{bubbles:true}));
    check(editor.draft.background==='#101418'&&editor.draft.pages[0].background==='#006688','page colour isolation');
    editor.command('undo');check(editor.draft.pages[0].background==='#223344','undo colour');
    editor.command('redo');check(editor.draft.pages[0].background==='#006688','redo colour');
    field('[data-page=service]').click();field('[data-service-link=p2]').click();
    const layout=JSON.parse(JSON.stringify(editor.draft));
    field('[data-service-link=p2]').click();const unlinked=JSON.parse(JSON.stringify(editor.draft));editor.finish(false);
    apply(layout);await touch(q('.gw-settings button'));
    check(!q('[data-overlay=settings]').hidden,'gear touch opens local menu');
    const hits=s=>{const r=q(s).getBoundingClientRect();return card.shadowRoot.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('[data-action]')?.dataset.action;};
    check(hits('.gw-service_exit')==='service_exit'&&hits('.gw-service_links button')==='service_link','exit and link have separate touch areas');
    await capture('menu');await touch(q('.gw-service_links button'));
    check(card.activePage==='p2'&&q('[data-overlay=settings]').hidden,'touching link opens the correct page');
    const custom=JSON.parse(JSON.stringify(layout));
    const originalExit=custom.service_menu.widgets.find(w=>w.type==='service_exit');
    Object.assign(originalExit,{x:180,y:392,w:240});
    apply(custom);card.open('settings');
    check(hits('.gw-service_exit')==='service_exit'&&hits('.gw-service_links button')==='service_link'&&card._serviceWidgets.find(w=>w.type==='service_exit').y===392,'custom exit stays in place');card.close();
    apply(unlinked);card.open('settings');check(!q('.gw-service_links')&&hits('.gw-service_exit')==='service_exit','empty links cannot intercept exit');card.close();
    editor.launch();field('[data-add=text]').click();editor.dialog.dispatchEvent(new Event('cancel',{cancelable:true}));
    check(editor.exitDialog.open,'confirm unsaved exit');editor.exitDialog.querySelector('[data-keep]').click();
    editor.shadowRoot.querySelector('[data-recover]').click();check(editor.widgets.length===cfg.widgets.length+1&&editor.history.length,'restore draft and history');editor.finish(false);
    const many=Array.from({length:40},(_,i)=>({id:'s'+i,type:'sensor',entity:'sensor.rh',x:10+i%4*112,y:10+Math.floor(i/4)*44,w:104,h:40,label:'Полноразмерный макет для проверки обмена'}));
    editor.setConfig({...cfg,widgets:many,pages:Array.from({length:9},(_,i)=>({id:'p'+i,widgets:many}))});editor.launch();
    const file=new File([JSON.stringify(editor.draft,null,2)],'layout.json');
    editor.draft.room='changing';await editor.importFile(file);
    check(file.size>150000&&editor.draft.room!=='changing'&&editor.draft.pages.length===9&&editor.widgets.length===40,'large layout round trip');
    editor.command('duplicate');check(editor.widgets.length===40&&field('[data-cmd=duplicate]').disabled,'widget cap enforced');
    editor.finish(false);
    return {checks,targets:[23,23.5,a.temperature],levels:levels.slice(0,7),layoutBytes:file.size};
  }finally{editor?.remove();card.remove();delete window.HmiKiosk;}
};
