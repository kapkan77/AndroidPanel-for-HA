/* Editing an icon must affect the saved runtime as well as the builder preview. */
const assert=require('node:assert/strict');
module.exports=async function(page,url){
  let checks=0;const eq=(a,b,message)=>{assert.deepEqual(a,b,message);checks++;};
  await page.goto(url);await page.waitForFunction(()=>window.previewReady);
  await page.evaluate(()=>window.makeEditor({type:'custom:hmi-room-panel',room:'Комната',widgets:[{id:'main_header',type:'header',x:16,y:16,w:448,h:40,label:'Комната',subtitle:'',show_settings:false}],pages:[{id:'security',kind:'page',title:'Экран 2',widgets:[{id:'security_header',type:'header',x:16,y:16,w:448,h:40,label:'Безопасность',subtitle:'',font_size:22,show_settings:false}]},{id:'maintenance',kind:'menu',title:'Обслуживание',widgets:[]}],service_menu:{links:['security','maintenance']}}).launch());
  const editor=page.locator('hmi-room-panel-editor'),header=editor.locator('[data-widget-id="security_header"]');
  const field=key=>editor.locator(`[data-field="${key}"]`);
  const change=async(key,value)=>{await field(key).fill(value);await field(key).press('Tab');};
  await editor.locator('[data-page="security"]').click();await editor.locator('[data-select="security_header"]').click();
  eq(await header.locator('ha-icon').count(),0,'An unset header icon leaves no placeholder');
  await change('icon','mdi:security');eq(await header.locator('ha-icon').getAttribute('icon'),'mdi:security','Selecting a header icon displays it immediately on a second screen');
  eq(await header.locator('strong').textContent(),'Безопасность','Selecting an icon preserves the title');
  eq(await header.evaluate(el=>{const icon=el.querySelector('ha-icon').getBoundingClientRect(),text=el.querySelector('.gw-title').getBoundingClientRect();return icon.right<=text.left&&icon.width>0&&icon.height>0;}),true,'Header icon is visible to the left of the text');
  await editor.locator('[data-cmd="undo"]').click();eq(await header.locator('ha-icon').count(),0,'Undo removes the newly selected icon');
  await editor.locator('[data-cmd="redo"]').click();eq(await header.locator('ha-icon').count(),1,'Redo restores the icon');
  await change('icon_size','32');await change('icon_color','#80e7ff');
  eq(await header.locator('ha-icon').evaluate(el=>getComputedStyle(el).color),'rgb(128, 231, 255)','Configured icon colour is applied');
  eq(await header.locator('ha-icon').evaluate(el=>Math.round(el.getBoundingClientRect().width/el.closest('.canvas').getBoundingClientRect().width*480)),32,'Configured icon size uses logical panel pixels');
  await editor.locator('[data-cmd="apply"]').click();
  await editor.evaluate(e=>{window.iconSavedConfig=JSON.parse(JSON.stringify(e._config));const card=document.createElement('hmi-room-panel');card.id='icon-runtime';card.setConfig(window.iconSavedConfig);card.hass=window.demoHass;document.querySelector('aside').append(card);card.navigate('security');});
  const runtime=page.locator('#icon-runtime');
  eq(await runtime.locator('.gw-header ha-icon').getAttribute('icon'),'mdi:security','Saved header icon is displayed outside the editor');
  await editor.evaluate(e=>e.launch());await editor.locator('[data-page="security"]').click();await editor.locator('[data-select="security_header"]').click();
  eq(await field('icon').inputValue(),'mdi:security','Reopening the builder retains the selected icon');
  await change('icon','');eq(await header.locator('ha-icon').count(),0,'Clearing the icon removes it from the preview');
  await editor.locator('[data-cmd="undo"]').click();eq(await header.locator('ha-icon').getAttribute('icon'),'mdi:security','Undo restores a cleared icon');
  await change('label','Безопасность и наблюдение: очень длинное название экрана');
  eq(await header.evaluate(el=>{const box=el.getBoundingClientRect(),icon=el.querySelector('ha-icon').getBoundingClientRect(),title=el.querySelector('.gw-title').getBoundingClientRect();return icon.width>0&&title.right<=box.right+1&&icon.right<=title.left;}),true,'A long title stays within the header and leaves the icon visible');
  await editor.locator('[data-page="main"]').click();eq(await editor.locator('.gw-header ha-icon').count(),0,'An unrelated header without an icon stays unchanged');
  await editor.locator('[data-page="service"]').click();
  for(const type of ['service_title','service_status','service_schedule']){
    await editor.evaluate((e,type)=>{e.selected=e.widgets.find(w=>w.type===type).id;e.renderSelection();},type);await change('icon','mdi:security');
    eq(await editor.locator(`.gw-${type} ha-icon`).getAttribute('icon'),'mdi:security',type+' honours its icon selection');
  }
  await editor.locator('[data-add="service_links"]').click();await change('icon','mdi:security');eq(await editor.locator('.gw-service_links ha-icon').count(),2,'Menu links display the selected icon next to each destination');
  await editor.locator('[data-cmd="apply"]').click();await editor.evaluate(e=>{const card=document.querySelector('#icon-runtime');card.setConfig(e._config);card.hass=window.demoHass;card.open('settings');});
  eq(await runtime.locator('.service-grid .gw-service_title ha-icon').getAttribute('icon'),'mdi:security','Service title icon is visible in the runtime menu');
  await runtime.evaluate(c=>c.close());await runtime.evaluate(c=>c.remove());
  await editor.evaluate(e=>{customElements.define('ha-form',class extends HTMLElement{});e.launch();e.editPage='security';e.selected='security_header';e.renderSelection();const form=e.dialog.querySelector('.ha-selectors ha-form');form.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...form.data,icon:'mdi:shield-home-outline'}}}));});
  eq(await header.locator('ha-icon').getAttribute('icon'),'mdi:shield-home-outline','The HA icon selector event also updates the header');
  await editor.locator('.ha-selectors ha-form').evaluate(form=>form.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...form.data,icon:''}}})));
  eq(await header.locator('ha-icon').count(),0,'Clearing the HA selector removes the header icon');
  await editor.locator('[data-cmd="undo"]').click();eq(await header.locator('ha-icon').getAttribute('icon'),'mdi:shield-home-outline','Undo restores an icon cleared through the HA selector');
  await editor.locator('[data-cmd="cancel"]').click();
  return {checks};
};
