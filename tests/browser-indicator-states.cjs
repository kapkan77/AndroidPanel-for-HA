/* A read-only indicator accepts any HA entity; alarm control remains a separate widget. */
const assert=require('node:assert/strict');
module.exports=async function(page,url){
  let checks=0;const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
  await page.goto(url);await page.waitForFunction(()=>window.previewReady);
  await page.evaluate(()=>{
    demoHass.states['alarm_control_panel.demo']={entity_id:'alarm_control_panel.demo',state:'disarmed',attributes:{friendly_name:'Охрана',supported_features:7,code_format:'number'}};
    window.indicatorCalls=[];demoHass.callService=async(...args)=>indicatorCalls.push(args);demoHass.callWS=async(...args)=>indicatorCalls.push(args);
    makeEditor({type:'custom:hmi-room-panel',language:'ru',widgets:[{id:'read-only',type:'sensor',x:16,y:16,w:160,h:64,label:'',font_size:22}]}).launch();
  });
  const editor=page.locator('hmi-room-panel-editor'),select=editor.locator('[data-fallback=entity]');
  eq(await select.locator('option[value="alarm_control_panel.demo"]').count(),1,'The fallback indicator selector offers alarm entities');
  eq(await select.locator('option[value="climate.demo"]').count(),1,'The read-only selector also permits other entity domains');
  await select.selectOption('alarm_control_panel.demo');
  eq(await editor.locator('.gw-sensor .gw-value').textContent(),'Снята с охраны','The builder shows a human-readable alarm state');
  eq(await editor.locator('.gw-sensor small').first().textContent(),'Охрана','The indicator follows the HA friendly name');
  await editor.locator('[data-cmd=apply]').click();
  await editor.evaluate(e=>{const card=document.querySelector('#panel>hmi-room-panel');card.preview=false;card.setConfig(e._config);card.hass=demoHass;window.indicatorCard=card;});
  const card=page.locator('#panel>hmi-room-panel'),value=card.locator('.gw-sensor .gw-value');
  const update=async state=>page.evaluate(state=>{demoHass.states['alarm_control_panel.demo'].state=state;indicatorCard.hass={...demoHass};},state);
  const fits=()=>card.locator('.gw-sensor').evaluate(tile=>{const box=tile.getBoundingClientRect(),value=tile.querySelector('.gw-value'),range=document.createRange();range.selectNodeContents(value);const r=range.getBoundingClientRect();return r.left>=box.left&&r.right<=box.right+.5&&r.top>=box.top&&r.bottom<=box.bottom+.5;});
  for(const [state,title] of Object.entries({disarmed:'Снята с охраны',armed_home:'Охрана: дома',armed_away:'Охрана: никого нет',armed_night:'Ночная охрана',armed_vacation:'Охрана: отпуск',armed_custom_bypass:'Особая охрана',arming:'Постановка на охрану',pending:'Ожидание',triggered:'Тревога',disarming:'Снятие с охраны'})){
    await update(state);eq(await value.textContent(),title,'Alarm state is translated: '+state);eq(await fits(),true,'Alarm text fits a compact indicator: '+state);
  }
  await card.locator('.gw-sensor').click();eq(await card.locator('[data-overlay]:visible').count(),0,'Tapping a status indicator opens no alarm controls');
  eq(await page.evaluate(()=>indicatorCalls),[],'Choosing, updating and tapping the indicator send no commands');
  await card.evaluate(c=>{c.setConfig({...c.config,language:'en'});c.hass={...demoHass};});await update('disarmed');eq(await value.textContent(),'Disarmed','Explicit English translates the alarm state');
  await update('unavailable');eq(await value.textContent(),'Unavailable','Unavailable alarm entities have a clear read-only status');
  await update('custom_integration_state');eq(await value.textContent(),'custom_integration_state','An integration-specific state remains visible');
  await update('<img src=x onerror=alert(1)>');eq(await value.locator('img').count(),0,'Entity state text cannot inject markup');
  await card.evaluate(c=>{demoHass.states['sensor.numeric']={entity_id:'sensor.numeric',state:'23.4',attributes:{friendly_name:'Температура',unit_of_measurement:'°C'}};c.setConfig({...c.config,language:'ru',widgets:[{...c.config.widgets[0],entity:'sensor.numeric',decimals:2,unit:''}]});c.hass={...demoHass};});
  eq(await value.textContent(),'23,40°C','Numeric formatting and HA units remain intact');
  await card.evaluate(c=>{demoHass.states['sensor.text']={entity_id:'sensor.text',state:'Фильтр заменён',attributes:{friendly_name:'Состояние фильтра'}};c.setConfig({...c.config,widgets:[{...c.config.widgets[0],entity:'sensor.text'}]});c.hass={...demoHass};});
  eq(await value.textContent(),'Фильтр заменён','Ordinary text sensors remain supported');
  await editor.evaluate(e=>e.launch());await editor.locator('[data-cmd=cancel]').click();
  await page.evaluate(()=>{
    if(!customElements.get('ha-form'))customElements.define('ha-form',class extends HTMLElement{});
    makeEditor({type:'custom:hmi-room-panel',widgets:[{id:'status-ha',type:'sensor',entity:'alarm_control_panel.demo',x:16,y:16,w:448,h:80}]}).launch();
  });
  eq(await editor.locator('.ha-selectors ha-form').evaluate(f=>f.schema.find(s=>s.name==='entity').selector.entity),{},'The native HA selector permits every entity domain too');
  await editor.locator('.ha-selectors ha-form').evaluate(f=>f.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...f.data,entity:'climate.demo'}}})));
  eq(await editor.evaluate(e=>e.widget.entity),'climate.demo','The native selector updates a read-only binding normally');
  await editor.locator('[data-cmd=undo]').click();eq(await editor.evaluate(e=>e.widget.entity),'alarm_control_panel.demo','Undo restores the indicator alarm binding');
  await editor.locator('[data-cmd=cancel]').click();
  eq(await page.evaluate(()=>indicatorCalls),[],'Native selection and history do not invoke HA services');
  return {checks};
};
