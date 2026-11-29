const assert=require('node:assert/strict');
module.exports=async function(page,url){
  let checks=0;const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
  const browser=page.context().browser(),desktop=await browser.newPage({viewport:{width:1500,height:1100}});
  try{
    await desktop.goto(url);await desktop.waitForFunction(()=>window.alarmPreviewReady);
    await desktop.evaluate(()=>{
      alarmTest.card.openKeypad({id:'first',entity:'script.fake_validator',label:'Первая панель'});
      const c=document.createElement('hmi-room-panel'),entity='alarm_control_panel.second';c.id='second-alarm-card';
      c.setConfig({...alarmTest.card.config,widgets:[{id:'second',type:'alarm',entity,x:16,y:16,w:448,h:80}]});
      const state={entity_id:entity,state:'armed_home',attributes:{friendly_name:'Вторая панель',supported_features:7,code_format:null,code_arm_required:false}};
      window.otherAlarmCalls=[];const h={...alarmTest.hass,states:{[entity]:state},callService:async(domain,action,data)=>{otherAlarmCalls.push({domain,action,entity_id:data.entity_id});state.state='disarmed';c.hass={...h};}};
      c.hass=h;document.body.append(c);c.openAlarm(c.widgets[0]);
    });
    const first=desktop.locator('#panel>hmi-room-panel'),other=desktop.locator('#second-alarm-card');
    for(const d of '12')await first.locator(`[data-digit="${d}"]`).click();
    eq(await other.locator('.alarm-status strong').textContent(),'Охрана: дома','A second card has its own alarm state');
    await other.locator('[data-alarm-execute]').click();
    eq(await desktop.evaluate(()=>otherAlarmCalls),[{domain:'alarm_control_panel',action:'alarm_disarm',entity_id:'alarm_control_panel.second'}],'Commands target the selected card entity');
    eq(await first.locator('.pin-entry input').inputValue(),'12','A second card operation preserves the first PIN entry');
    await first.locator('[data-overlay="security"] [data-close]').click();
    eq(await other.locator('.alarm-status strong').textContent(),'Снята с охраны','Closing the first card leaves the second screen intact');
  }finally{await desktop.close();}
  const android=await browser.newPage({viewport:{width:480,height:480},hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36 Chrome/132.0 Mobile Safari/537.36'});
  try{
    const errors=[];android.on('pageerror',e=>errors.push(e.message));await android.goto(url);await android.waitForFunction(()=>window.alarmPreviewReady);
    const card=android.locator('hmi-room-panel');eq(await card.locator('dialog').evaluate(d=>d.open),true,'Android profile opens the fullscreen panel');
    await card.evaluate(()=>{alarmTest.state.state='armed_away';alarmTest.state.attributes.code_format='number';alarmTest.refresh();});await card.locator('[data-alarm-execute]').tap();
    eq(await card.evaluate(c=>{const screen=c.q('.screen').getBoundingClientRect(),keys=[...c.shadowRoot.querySelectorAll('[data-digit]')].map(e=>e.getBoundingClientRect()),button=c.q('[data-pin-submit]').getBoundingClientRect();return screen.left>=0&&screen.top>=0&&screen.right<=480.1&&screen.bottom<=480.1&&keys.every(k=>k.height>=40)&&button.top-Math.max(...keys.map(k=>k.bottom))>=3;}),true,'Touch targets and submit fit the Android 480x480 viewport');
    for(const d of '1234')await card.locator(`[data-digit="${d}"]`).tap();
    eq(await card.locator('.pin-entry input').inputValue(),'1234','Touch digits work on Android profile');
    await card.locator('[data-pin-submit]').tap();await android.waitForFunction(()=>alarmTest.state.state==='disarmed');eq(await card.locator('[data-pin-status]').getAttribute('data-valid'),'true','Touch confirmation follows the entity state');
    eq(errors,[],'Android profile has no runtime errors');
  }finally{await android.close();}
  return {checks};
};
