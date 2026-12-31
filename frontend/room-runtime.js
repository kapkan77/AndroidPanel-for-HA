/* Local Home Assistant room panel. No third-party assets or stored credentials. */
(() => {
  const TAG = 'hmi-room-panel';
  const ICONS = { settings:'cog-outline', minus:'minus', plus:'plus', light:'lamp-outline', water:'air-humidifier', power:'power', down:'chevron-down', heat:'fire', window:'window-closed-variant', back:'arrow-left', shield:'shield-lock-outline', auto:'auto-mode', moon:'weather-night', wind:'weather-windy', waves:'waves', clock:'clock-outline' };
  const icon = name => `<ha-icon icon="mdi:${ICONS[name] || name}"></ha-icon>`;
  const isValid = state => state && !['unknown','unavailable'].includes(state.state);
  const timezoneFor = (config,hass) => config.timezone || hass?.config?.time_zone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  function inNight(date, start, end, timezone) {
    const t=key=>tr({},null,key);
    const parts = new Intl.DateTimeFormat('en-GB', {timeZone:timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);
    const n = Number(parts.find(p=>p.type==='hour').value)*60+Number(parts.find(p=>p.type==='minute').value);
    const minutes = time => Number(time.split(':')[0])*60+Number(time.split(':')[1]);
    const a=minutes(start), b=minutes(end);
    return a===b || (a<b ? n>=a && n<b : n>=a || n<b);
  }
  // Compute an absolute deadline using HA's time zone, even when Android is
  // set to another zone. Recheck the offset across a daylight-saving change.
  function morningDeadline(now,end,timezone){
    const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3,5));
    const left=(minutes(end)-minutes(fmt.format(now))+1440)%1440||1440;
    let ms=Math.floor(now.getTime()/60000)*60000+left*60000;
    const shift=(minutes(end)-minutes(fmt.format(ms))+2160)%1440-720;
    if(shift&&fmt.format(ms+shift*60000)===end)ms+=shift*60000;
    return ms;
  }
  /* @grid-i18n */
  /* @grid-core */
  /* @grid-visuals */
  /* @grid-thresholds */
  /* @grid-align */
  /* @grid-templates */
  /* @grid-device-controls */
  /* @grid-alarm */
  /* @grid-provisioner */
  class HmiRoomPanel extends HTMLElement {
    static get version(){return '0.8.0';}
    get updateBlocked(){
      return !!(this.busy||this.targets.size||this.gesture||this.alarmRequest||this.clockPreview||this.nightBlank||
        this.q('[data-overlay]:not([hidden])')||this.currentPage?.kind==='menu'||
        (!this.preview&&Date.now()-this.lastTouch<2000));
    }
    constructor() {
      super(); this.attachShadow({mode:'open'}); this.lastTouch=Date.now(); this.clockPreview=false; this.clockShown=false; this.busy=false;
      this.targets=new Map();this.completed=new Map();this.epoch=0;
      this.onNativeAdmin=()=>this.open('settings'); this.onNativeState=()=>{this.refreshNativeState();this.applyBrightness(true);};
      this.onNativeWake=()=>{
        if(this.preview||!this.config)return;
        this.gesture=null;this.lastTouch=this.wokeAt=Date.now();this.clockPreview=false;
        this.setClock(false);this.applyBrightness(true);
      };
      this.onSleepFailed=()=>{
        if(!this.nightBlank)return;
        this.nightBlank=false;this.q('.clock')?.classList.remove('screen-off');
        this.notice(this.t("Не удалось выключить экран. Оставлены часы."));
      };
      this.shadowRoot.addEventListener('pointerdown',e=>{this.swipeClickPending=false;if(this.preview)return;if(this.clockShown){this.clockPreview=false;this.lastTouch=Date.now();this.wokeAt=Date.now();this.setClock(false);e.preventDefault();e.stopImmediatePropagation();}else this.lastTouch=Date.now();},true);
      this.shadowRoot.addEventListener('click',e=>{if(this.preview||this.swipeClickPending||Date.now()-(this.wokeAt||0)<450){this.swipeClickPending=false;e.preventDefault();e.stopImmediatePropagation();}},true);
      this.shadowRoot.addEventListener('pointerdown',e=>this.beginSwipe(e),true);
      this.shadowRoot.addEventListener('pointermove',e=>this.moveSwipe(e),{capture:true,passive:false});
      this.shadowRoot.addEventListener('pointerup',e=>this.endSwipe(e),true);
      this.shadowRoot.addEventListener('pointercancel',()=>this.gesture=null,true);
    }
    static getConfigElement(){return document.createElement('hmi-room-panel-editor');}
    static getStubConfig(hass){return panelTemplate('climate-comfort',tr({},hass,'Новая комната'));}
    get preview(){return !!this._preview;}
    set preview(value){const changed=this._preview!==!!value;this._preview=!!value;if(changed&&this.config){this.build();this.update();}}
    setConfig(config) {
      this.resetCommands();
      const legacy=!config.widgets&&['heating','temperature','humidity','co2','voc','nightlight','humidifier','window'].every(key=>/^[a-z_]+\.[a-z0-9_]+$/.test(config[key]||''));
      this.config={room:this.t("Комната"),night_start:'00:00',night_end:'08:00',idle_seconds:60,...config};
      this.config.pages=normalizePages(config.pages||[],this.config);this.activePage='main';this.menuHistory=[];
      if(config.widgets)this.config.widgets=splitHeaderWidgets(config.widgets,this.config);
      else if(!legacy||this.config.pages.length){this.config.widgets=initialWidgets(this.config);if(config.design||config.theme)applyDesign(this.config,config.design||'calm',config.theme||'dark');}
      if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(this.config.night_start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(this.config.night_end))throw new Error(this.t("Укажите время в формате ЧЧ:ММ"));
      new Intl.DateTimeFormat(localeFor(this.config,this._hass),{timeZone:timezoneFor(this.config,this._hass)});
      this.config.idle_seconds=clamp(finite(this.config.idle_seconds,60),10,3600);
      this.build(); if(this._hass) this.update(); if(this.isConnected)this.tick();
    }
    set hass(hass) {
      const before=this._language;this.sourceHass=hass;this.syncConnection();
      if(this.config){if(before&&before!==languageFor(this.config,hass)){this.close();this.build();}this.update();}
    }
    get online(){const h=this.sourceHass;return !!h&&h.connected!==false&&h.connection?.connected!==false;}
    resetCommands(){
      this.epoch++;this.targets.clear();this.completed.clear();this.serviceQueue=null;this.busy=false;
    }
    syncConnection(){
      const h=this.sourceHass,offline=!!h&&!this.online;
      if(offline!==!!this.offline){
        this.resetCommands();this.offline=offline;
        if(offline&&this.q('.screen')&&(this.deviceDetails||this.securityWidget||this.alarmView))this.close();
      }
      // Preserve names while discarding old readings, alarm state and device attributes.
      this._hass=offline?{...h,states:new Proxy({}, {get:(_,id)=>{
        const s=h.states?.[id];return s?{entity_id:id,state:'unavailable',attributes:{friendly_name:s.attributes?.friendly_name}}:undefined;
      }})}:h;
    }
    runtimeConfig(){return {...this.config,_offline:this.offline,_targets:this.targets,_completed:this.completed};}
    clockReading(){
      if(this.config.temperature)return this.number('temperature',1);
      const w=this.config.widgets?.find(w=>w.type==='thermostat'&&w.visible&&w.entity);
      const temp=this._hass?.states?.[w?.temperature_entity],heat=this._hass?.states?.[w?.entity];
      const n=w?.temperature_entity?(isValid(temp)?temp.state:null):isValid(heat)?heat.attributes.current_temperature:null;
      return isNumber(n)?formatNumber(n,1,this.config,this._hass):'—';
    }
    applyBrightness(force=false){
      if(this.preview||!this.config||!this.isConnected||!window.HmiKiosk?.setBrightness)return;
      const value=panelBrightness(this.config,this.clockShown)/100;
      if(!force&&value===this.appliedBrightness)return;
      try{window.HmiKiosk.setBrightness(value);this.appliedBrightness=value;}catch(_){}
    }
    t(key,values){return tr(this.config,this._hass,key,values);}
    getCardSize() {return 8;}
    connectedCallback() {
      this.timer=setInterval(()=>this.tick(),1000);
      window.addEventListener('hmi-admin',this.onNativeAdmin); window.addEventListener('hmi-kiosk-state',this.onNativeState);
      window.addEventListener('hmi-kiosk-wake',this.onNativeWake);
      window.addEventListener('hmi-kiosk-sleep-failed',this.onSleepFailed);
      this.ensureDialog(); this.tick(); this.refreshNativeState();
    }
    disconnectedCallback(){clearInterval(this.timer);this.resetCommands();this.appliedBrightness=null;window.removeEventListener('hmi-admin',this.onNativeAdmin);window.removeEventListener('hmi-kiosk-state',this.onNativeState);window.removeEventListener('hmi-kiosk-wake',this.onNativeWake);window.removeEventListener('hmi-kiosk-sleep-failed',this.onSleepFailed);this.shadowRoot.querySelector('dialog')?.close();}
    ensureDialog(){const d=this.shadowRoot.querySelector('dialog');if(d&&this.isConnected&&!d.open){try{d.showModal();}catch(_){requestAnimationFrame(()=>this.ensureDialog());}}}
    q(s){return this.shadowRoot.querySelector(s);}
    all(s){return this.shadowRoot.querySelectorAll(s);}
    build(){
      this.deviceDetails=null;this.deviceDrafts={};this._language=languageFor(this.config,this._hass);this.lang=this._language;
      const android=!this.preview&&/Android|HmiKiosk/.test(navigator.userAgent);
      this.shadowRoot.innerHTML=`<style>${CSS}${GRID_CSS}${VISUAL_UI_CSS}${THRESHOLD_CSS}</style>${android?ownedHtml("<dialog aria-label=\"Панель умного дома\">",key=>this.t(key)):'<div class="desktop">'}<main class="screen"><div class="legacy-main">
        <header><div><strong class="room"></strong><small>${esc(this.t("Климат и комфорт"))}</small></div><button class="icon" data-settings aria-label="${esc(this.t("Служебное меню"))}">${icon('settings')}</button></header>
        <section class="thermostat"><span class="muted current-label">${esc(this.t("Сейчас в комнате"))}</span><div class="temperature"><span data-current>—</span><small data-temperature-unit>°C</small></div><div class="adjust"><button data-step="-1" aria-label="${esc(this.t("Уменьшить температуру"))}">${icon('minus')}</button><div><small>${esc(this.t("Желаемая"))}</small><strong data-target>—</strong></div><button data-step="1" aria-label="${esc(this.t("Увеличить температуру"))}">${icon('plus')}</button></div></section>
        <section class="air"><div><small>${esc(this.t("Влажность"))}</small><strong><span data-humidity>—</span><em data-unit="humidity">%</em></strong></div><div><small>CO₂</small><strong><span data-co2>—</span><em data-unit="co2">ppm</em></strong></div><div><small>VOC</small><strong><span data-voc>—</span><em data-unit="voc">ppb</em></strong></div></section>
        <section class="device"><button class="device-label" data-open="light">${icon('light')}<span><strong>${esc(this.t("Ночник"))}</strong><small data-light-status>—</small></span></button><button class="power" data-light aria-label="${esc(this.t("Включить или выключить ночник"))}" aria-pressed="false">${icon('power')}</button></section>
        <section class="device"><button class="device-label" data-open="humidifier">${icon('water')}<span><strong>${esc(this.t("Увлажнитель"))}</strong><small data-water>—</small></span></button><button class="mode" data-open="modes"><span data-mode>—</span>${icon('down')}</button><button class="power" data-humidifier aria-label="${esc(this.t("Включить или выключить увлажнитель"))}" aria-pressed="false">${icon('power')}</button></section>
        <footer><button class="heat" data-heat aria-pressed="false">${icon('heat')}<span>${esc(this.t("Обогрев"))}</span></button><span class="window">${icon('window')}<span data-window>—</span></span><ha-icon class="protection" icon="mdi:shield-lock-outline" aria-label="${esc(this.t("Состояние защиты"))}"></ha-icon></footer>
        </div><div class="free-grid" hidden></div><nav class="page-dots" hidden aria-label="${esc(this.t("Экраны панели"))}"></nav><div class="menu-chrome" hidden><button data-page-back aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong data-page-title></strong></div><section class="overlay" data-overlay="grid-details" hidden><header><button class="icon" data-close aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong data-grid-title></strong></header><div class="overlay-content" data-grid-details></div></section>
        <section class="overlay" data-overlay="modes" hidden><header><button class="icon" data-close aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong>${esc(this.t("Режим увлажнителя"))}</strong></header><div class="overlay-content mode-list"></div></section>
        <section class="overlay" data-overlay="humidifier" hidden><header><button class="icon" data-close aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong>${esc(this.t("Увлажнитель"))}</strong></header><div class="overlay-content">${icon('water')}<strong data-humidifier-name>${esc(this.t("Увлажнитель"))}</strong><div class="details"><div><small>${esc(this.t("Вода"))}</small><strong data-detail-water>—</strong></div><div><small>${esc(this.t("Цель"))}</small><strong data-detail-target>—</strong></div></div><button class="wide" data-open="modes">${esc(this.t("Режим:"))} <span data-mode>—</span></button></div></section>
        <section class="overlay" data-overlay="light" hidden><header><button class="icon" data-close aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong>${esc(this.t("Ночник"))}</strong></header><div class="overlay-content">${icon('light')}<strong data-light-name>${esc(this.t("Свет"))}</strong><button class="wide" data-light>${icon('power')}<span data-light-action>${esc(this.t("Включить"))}</span></button></div></section>
        <section class="overlay service-overlay" data-overlay="settings" hidden><div class="legacy-settings" hidden><header><button class="icon" data-close aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong>${esc(this.t("Служебное меню"))}</strong></header><div class="overlay-content settings"><label class="switch"><span>${esc(this.t("Защита от детей"))}</span><input type="checkbox" data-child-lock><span class="track"></span></label><small data-native-status>${esc(this.t("Киоск ещё не подключён"))}</small><p>${esc(this.t("Ночные часы:"))} <span data-schedule></span><br>${esc(this.t("После минуты без касаний"))}</p><button class="wide" data-preview>${icon('clock')}${esc(this.t("Показать часы"))}</button><button class="wide" data-exit hidden>${esc(this.t("Выйти из киоска"))}</button></div></div><div class="free-grid service-grid"></div></section>
        <section class="overlay security-overlay" data-overlay="security" hidden><header><button class="icon" data-close aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong data-security-title></strong></header><div data-security-content></div></section>
        <section class="clock" hidden aria-label="${esc(this.t("Ночная заставка"))}"><time data-clock></time><div data-date></div><div class="clock-temperature"><span data-clock-temp>—</span>°<small>${esc(this.t("В комнате"))}</small></div></section>
        <div class="offline" role="status" hidden></div>
        <div class="notice" hidden role="status" aria-live="polite"></div>
      </main>${android?'</dialog>':'</div>'}`;
      this.q('.room').textContent=this.config.room;
      this.q('[data-schedule]').textContent=`${this.config.night_start}–${this.config.night_end}`;
      this.q('[data-schedule]').parentElement.lastChild.textContent=this.t("После {0} с без касаний",{0:this.config.idle_seconds});
      this.q('dialog')?.addEventListener('cancel',e=>e.preventDefault()); this.ensureDialog();
      this.all('[data-step]').forEach(b=>b.addEventListener('click',()=>this.adjust(Number(b.dataset.step))));
      this.all('[data-light]').forEach(b=>b.addEventListener('click',()=>this.toggle('nightlight','light')));
      this.q('[data-humidifier]').addEventListener('click',()=>this.toggle('humidifier','fan'));
      this.q('[data-heat]').addEventListener('click',()=>{const s=this.entity('heating');this.service('climate','set_hvac_mode',{entity_id:this.config.heating,hvac_mode:s?.state==='off'?'heat':'off'});});
      this.all('[data-open]').forEach(b=>b.addEventListener('click',()=>this.open(b.dataset.open)));
      this.all('[data-close]').forEach(b=>b.addEventListener('click',()=>{const back=b.closest('[data-overlay=security]')&&this.alarmReturn;if(back)this.openAlarm(back);else this.close();}));
      this.q('[data-settings]').addEventListener('click',()=>{if(window.HmiKiosk)window.HmiKiosk.requestSettings();else this.open('settings');});
      this.q('[data-child-lock]').addEventListener('change',e=>{if(window.HmiKiosk)window.HmiKiosk.setChildLock(e.target.checked);this.refreshNativeState();});
      this.q('[data-exit]').addEventListener('click',()=>window.HmiKiosk?.exitKiosk());
      this.q('[data-preview]').addEventListener('click',()=>this.previewClock());
      const grid=this.q('.free-grid');grid.hidden=!this.config.widgets;this.q('.screen').classList.toggle('grid-mode',!!this.config.widgets);
      const size=panelSize(this.config);this.style.setProperty('--panel-aspect',`${size.width} / ${size.height}`);this.style.setProperty('--panel-ratio',size.width/size.height);this.style.setProperty('--panel-max',Math.max(640,size.width)+'px');
      themeStyle(this.q('.screen'),this.config);this.q('.screen').style.setProperty('--bg',color(this.config.background,palette(this.config).bg));
      grid.addEventListener('click',e=>{const b=e.target.closest('[data-action]'),w=this.widgets.find(w=>w.id===b?.closest('[data-widget-id]')?.dataset.widgetId);if(w&&b&&!b.disabled)this.widgetAction(w,b.dataset.action,Number(b.dataset.direction));});
      this.q('.service-grid').addEventListener('click',e=>{const b=e.target.closest('[data-action]'),w=this._serviceWidgets?.find(w=>w.id===b?.closest('[data-widget-id]')?.dataset.widgetId);if(w&&b&&!b.disabled)this.widgetAction(w,b.dataset.action,Number(b.dataset.direction),b.dataset.target);});
      this.q('[data-page-back]').onclick=()=>this.navigate('back');
      this.q('.page-dots').addEventListener('click',e=>{const b=e.target.closest('[data-page-id]');if(b)this.navigate(b.dataset.pageId);});
      const details=this.q('[data-grid-details]');
      details.addEventListener('input',e=>{if(e.target.matches('input[type=range][data-device-control]'))this.detailInput(e.target,false);});
      details.addEventListener('change',e=>{if(e.target.matches('input[data-device-control],select[data-device-control]'))this.detailInput(e.target,true);});
      details.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.choiceKey)this.chooseDeviceOption(b.dataset.choiceKey,b.dataset.choiceValue);else if(b.dataset.choiceOpen)this.openDeviceChoice(b.dataset.choiceOpen);else if(b.dataset.colorHue!=null)this.applyDeviceControl('color',[Number(b.dataset.colorHue),100]);else if(b.dataset.deviceControl)this.applyDeviceControl(b.dataset.deviceControl);});
      details.addEventListener('pointerdown',e=>{if(e.target.matches('input[type=range]'))this.detailsEditing=e.target.dataset.deviceControl;});
      details.addEventListener('pointercancel',()=>{if(this.detailsEditing)delete this.deviceDrafts[this.detailsEditing];this.detailsEditing=null;this.refreshDeviceDetails();});
      this.renderServiceMenu();this.renderGrid();
      this.refreshNativeState();
    }
    entity(key){return this._hass?.states[this.config[key]];}
    number(key,decimals=0){const s=this.entity(key);const n=Number(s?.state);return isValid(s)&&Number.isFinite(n)?formatNumber(n,decimals,this.config,this._hass):'—';}
    update(){
      if(!this.q('.screen'))return;
      const offline=this.q('.offline');offline.hidden=!this.offline;offline.textContent=this.offline?this.t('Нет связи с Home Assistant'):'';
      this.q('.screen').classList.toggle('is-offline',!!this.offline);
      for(const [id,p] of this.targets){
        const actual=setpoint(this._hass?.states?.[id]);
        if(actual==null||(!p.count&&actual===p.value))this.targets.delete(id);
      }
      const heat=this.entity('heating'), light=this.entity('nightlight'), hum=this.entity('humidifier');
      this.q('[data-current]').textContent=this.number('temperature',1);this.q('[data-clock-temp]').textContent=this.clockReading();
      const target=setpoint(heat),pending=this.targets.get(this.config.heating);
      this.q('[data-target]').textContent=target!=null?formatNumber(pending?.value??target,1,this.config,this._hass)+'°':'—';
      this.q('[data-target]').setAttribute('aria-busy',String(!!pending));
      this.q('[data-temperature-unit]').textContent=this.entity('temperature')?.attributes.unit_of_measurement||this._hass?.config?.unit_system?.temperature||'°C';
      for(const key of ['humidity','co2','voc']){this.q('[data-'+key+']').textContent=this.number(key,0);this.q('[data-unit="'+key+'"]').textContent=this.entity(key)?.attributes.unit_of_measurement||'';}
      this.all('[data-light]').forEach(b=>b.setAttribute('aria-pressed',String(light?.state==='on')));
      this.q('[data-light-status]').textContent=isValid(light)?(light.state==='on'?this.t("Включён"):this.t("Выключен")):this.t("Недоступен");
      this.q('[data-light-action]').textContent=light?.state==='on'?this.t("Выключить"):this.t("Включить");
      this.q('[data-humidifier]').setAttribute('aria-pressed',String(hum?.state==='on'));
      this.q('[data-heat]').setAttribute('aria-pressed',String(isValid(heat)&&heat.state!=='off'));
      this.q('[data-humidifier-name]').textContent=hum?.attributes.friendly_name||this.t("Увлажнитель");this.q('[data-light-name]').textContent=light?.attributes.friendly_name||this.t("Свет");
      this.q('.legacy-main [data-open=light] strong').textContent=entityLabel({entity:this.config.nightlight,type:'light'},this._hass,this.config);this.q('.legacy-main [data-open=humidifier] strong').textContent=entityLabel({entity:this.config.humidifier,type:'humidifier'},this._hass,this.config);
      const water=Number(hum?.attributes.water_level), goal=Number(hum?.attributes.target_humidity);
      this.q('[data-water]').textContent=isValid(hum)&&Number.isFinite(water)?this.t("Вода ")+water+'%':this.t("Нет данных");
      this.q('[data-detail-water]').textContent=Number.isFinite(water)?water+'%':'—';this.q('[data-detail-target]').textContent=Number.isFinite(goal)?goal+'%':'—';
      const mode=isValid(hum)&&selectedDeviceControls({entity:this.config.humidifier},this._hass,true,this.config)[0]?.value;this.all('[data-mode]').forEach(e=>e.textContent=mode?modeLabel(mode,this.config,this._hass):this.t("Режим"));
      const win=this.entity('window');this.q('[data-window]').textContent=isValid(win)?(win.state==='on'?this.t("Окно открыто"):this.t("Окно закрыто")):this.t("Окно: нет данных");
      this.all('[data-step]').forEach(b=>b.disabled=target==null);
      this.q('[data-heat]').disabled=this.busy||!isValid(heat);
      this.all('[data-light]').forEach(b=>b.disabled=this.busy||!isValid(light));this.q('[data-humidifier]').disabled=this.busy||!isValid(hum);
      const modes=hum?.attributes.preset_modes||[];const list=this.q('.mode-list');if(list.dataset.modes!==JSON.stringify(modes)){list.textContent='';modes.forEach(value=>{const b=document.createElement('button');b.textContent=({Auto:this.t("Авто"),Low:this.t("Тихо"),Mid:this.t("Средний"),High:this.t("Максимальный")})[value]||value;b.dataset.preset=value;b.addEventListener('click',()=>{this.service('fan','set_preset_mode',{entity_id:this.config.humidifier,preset_mode:value});this.close();});list.append(b);});list.dataset.modes=JSON.stringify(modes);}list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===mode)));
      this.renderGrid();this.renderServiceMenu();this.refreshDeviceDetails();if(this.securityWidget)this.q('[data-security-title]').textContent=widgetLabel(this.securityWidget,this._hass,this.config);this.refreshAlarmStatus();this.refreshAlarmView();
    }
    get currentPage(){return this.config.pages?.find(p=>p.id===this.activePage);}
    get widgets(){return this.currentPage?.widgets||this.config.widgets||[];}
    pageList(){return [{id:'main',title:this.config.main_title||this.t("Главный")},...(this.config.pages||[]).filter(p=>p.kind==='page')];}
    renderGrid(){
      if(!this.q('.free-grid')||!this.config.widgets)return;
      patchMarkup(this.q('.free-grid'),this.widgets.map(w=>widgetMarkup(w,this._hass,this.runtimeConfig())).join(''));
      this.q('.free-grid').style.setProperty('--bg',color(this.currentPage?.background,color(this.config.background,palette(this.config).bg)));
      const menu=this.currentPage?.kind==='menu',list=this.pageList(),dots=this.q('.page-dots');dots.hidden=menu||list.length<2;
      patchMarkup(dots,list.map(p=>`<button data-page-id="${esc(p.id)}" class="${p.id===this.activePage?'active':''}" title="${esc(p.title)}" aria-label="${esc(p.title)}" aria-current="${p.id===this.activePage}"></button>`).join(''));
      this.q('.menu-chrome').hidden=!menu;this.q('[data-page-title]').textContent=this.currentPage?.title||'';
    }
    navigate(id){
      if(this.preview)return;
      if(id==='service'){if(window.HmiKiosk)window.HmiKiosk.requestSettings();else this.open('settings');return;}
      if(id==='back')id=this.menuHistory.pop()||'main';
      else if(id!=='main'&&!this.config.pages?.some(p=>p.id===id)){this.notice(this.t("Выберите экран или меню в конструкторе"));return;}
      else if(this.config.pages?.find(p=>p.id===id)?.kind==='menu')this.menuHistory.push(this.activePage||'main');else this.menuHistory=[];
      this.close();this.activePage=id;this.renderGrid();
    }
    beginSwipe(e){
      this.gesture=null;if(this.preview||this.clockShown||this.config.swipe===false||this.currentPage?.kind==='menu'||this.pageList().length<2||e.isPrimary===false)return;
      if(!e.target.closest?.('.free-grid')||[...this.all('[data-overlay]')].some(el=>!el.hidden))return;
      this.gesture={id:e.pointerId,x:e.clientX,y:e.clientY,time:Date.now(),scale:480/this.q('.screen').getBoundingClientRect().width};
    }
    moveSwipe(e){const g=this.gesture;if(!g||g.id!==e.pointerId)return;const dx=(e.clientX-g.x)*g.scale,dy=(e.clientY-g.y)*g.scale;if(Math.abs(dx)>20&&Math.abs(dx)>Math.abs(dy)*1.5){g.moved=true;this.swipeClickPending=true;e.preventDefault();}}
    endSwipe(e){const g=this.gesture;this.gesture=null;if(!g||g.id!==e.pointerId)return;const dx=(e.clientX-g.x)*g.scale,dy=(e.clientY-g.y)*g.scale;if(g.moved)this.swipeClickPending=true;if(Math.abs(dx)<60||Math.abs(dy)>Math.abs(dx)*.5||Date.now()-g.time>1200)return;const pages=this.pageList(),index=pages.findIndex(p=>p.id===(this.activePage||'main')),next=pages[index+(dx<0?1:-1)];if(next){e.preventDefault();this.swipeClickPending=true;this.navigate(next.id);}}
    renderServiceMenu(){
      const grid=this.q('.service-grid');if(!grid)return;
      this._serviceWidgets=serviceWidgets(this.config);
      const options={...this.runtimeConfig(),_native:this.nativeState,_serviceMenu:true};
      patchMarkup(grid,this._serviceWidgets.map(w=>widgetMarkup(w,this._hass,options)).join(''));
      grid.style.setProperty('--bg',color(this.config.service_menu?.background,color(this.config.background,palette(this.config).bg)));
      // Older custom menus may have deleted the schedule. Keep the switch
      // accessible in a separate row without writing over their coordinates.
      const fallback=this.config.allow_night_screen_off===true&&!this._serviceWidgets.some(w=>w.type==='service_schedule'&&w.visible);
      let dock=this.q('.night-dock');
      grid.classList.toggle('with-night-dock',fallback);
      if(!fallback){dock?.remove();return;}
      if(!dock){
        dock=document.createElement('div');dock.className='night-dock free-grid';
        dock.onclick=e=>{if(e.target.closest('[data-action="service_night"]:not(:disabled)'))this.widgetAction({},'service_night');};
        grid.after(dock);
      }
      const w=styleWidget(normalizeWidget({id:'night_dock',type:'service_schedule',x:0,y:0,w:480,h:480,font_size:15}),options);
      patchMarkup(dock,widgetMarkup(w,this._hass,{...options,panel_width:480,panel_height:480}));
    }
    previewClock(){this.close();this.clockPreview=true;this.previewUntil=Date.now()+120000;this.setClock(true);this.tick();}
    service(domain,service,data,{guard,done}={}){
      if(this.preview||!this.online)return Promise.resolve(false);
      const epoch=this.epoch;
      const run=async()=>{
        if(this.epoch!==epoch||!this.online||guard&&!guard())return false;
        this.busy=true;this.update();let ok=false;
        try{
          const payload=typeof data==='function'?data():data;
          if(!actionable(payload.entity_id,this._hass.states?.[payload.entity_id]))return false;
          await this._hass.callService(domain,service,payload);ok=true;
        }catch(e){if(this.epoch===epoch)this.notice(this.t("Не удалось выполнить: ")+(e.message||this.t("нет связи")));}
        finally{if(this.epoch===epoch){this.busy=false;done?.(ok);this.update();}}
        return ok;
      };
      this.serviceQueue=(this.serviceQueue||Promise.resolve()).then(run,run);return this.serviceQueue;
    }
    adjustTarget(id,direction){
      if(!this.online||this.preview||!id?.startsWith('climate.'))return;
      const s=this._hass.states[id],base=setpoint(s);if(base==null)return;
      const a=s.attributes,step=Number(a.target_temp_step)>0&&isNumber(a.target_temp_step)?Number(a.target_temp_step):.1;
      const min=isNumber(a.min_temp)?Number(a.min_temp):5,max=isNumber(a.max_temp)?Number(a.max_temp):35;
      if(min>max||base<min||base>max)return;
      const p=this.targets.get(id)||{value:base,count:0};
      const value=Math.round(clamp(p.value+(direction<0?-step:step),min,max)*100)/100;
      if(p.value===value)return;
      p.value=value;p.count++;p.until=Date.now()+10000;this.targets.set(id,p);this.update();
      this.service('climate','set_temperature',{entity_id:id,temperature:value},{
        guard:()=>this.targets.get(id)===p&&setpoint(this._hass.states[id])!=null,
        done:ok=>{
          if(this.targets.get(id)!==p)return;
          if(!ok)this.targets.delete(id);
          else {p.count--;p.until=Date.now()+10000;}
        }
      });
    }
    widgetAction(w,action,direction,target){
      if(this.preview)return;
      if(action.startsWith('service_')){
        if(this.q('[data-overlay="settings"]').hidden)return;
        if(action==='service_back')this.close();
        else if(action==='service_clock')this.previewClock();
        else if(action==='service_night'&&this.config.allow_night_screen_off===true&&this.nativeState?.nightScreenSupported===true){
          window.HmiKiosk?.setNightScreenOff?.(!this.nativeState.nightScreenOff);
          this.refreshNativeState();
        }
        else if(action==='service_exit')window.HmiKiosk?.exitKiosk();
        else if(action==='service_pin'){if(typeof window.HmiKiosk?.openPinSettings==='function')window.HmiKiosk.openPinSettings();else this.notice(this.t("Обновите приложение киоска для настройки PIN"));}
        else if(action==='service_lock'){window.HmiKiosk?.setChildLock(!this.nativeState?.locked);this.refreshNativeState();}
        else if(action==='service_link')this.navigate(target);return;
      }
      const state=this._hass?.states[w.entity],domain=w.entity?.split('.')[0];
      if(action==='navigate'){this.navigate(w.target||'');return;}
      if(action==='settings'){if(window.HmiKiosk)window.HmiKiosk.requestSettings();else this.open('settings');return;}
      if(!this.online)return;
      if(action==='alarm'){this.openAlarm(w);return;}
      if(action==='keypad'){this.openKeypad(w);return;}
      if(action==='details'||action==='modes'){this.widgetDetails(w,action==='modes');return;}
      if(!actionable(w.entity,state))return;
      if(action==='step'){
        this.adjustTarget(w.entity,direction);
      }else if(action==='toggle'){
        if(domain==='climate'){const modes=state.attributes.hvac_modes||['heat','off'];if(modes.includes('off'))this.service(domain,'set_hvac_mode',{entity_id:w.entity,hvac_mode:state.state==='off'?(modes.includes('heat')?'heat':modes.find(m=>m!=='off')):'off'});}
        else if(['light','fan','humidifier','switch','input_boolean'].includes(domain))this.service(domain,state.state==='on'?'turn_off':'turn_on',{entity_id:w.entity});
        else if(oneShot(w.entity)){
          const id=w.entity,action=['scene','script'].includes(domain)?'turn_on':'press';
          this.service(domain,action,{entity_id:id},{done:ok=>{
            if(!ok)return;
            const marker=Date.now();this.completed.set(id,marker);
            setTimeout(()=>{if(this.completed.get(id)===marker){this.completed.delete(id);this.update();}},800);
          }});
        }
      }
    }
    widgetDetails(w,onlyModes){
      this.open('grid-details');applyWidgetVisualTheme(this.q('[data-overlay="grid-details"]'),w,this.config);this.deviceDetails={widget:w,onlyModes:!!onlyModes};this.deviceDrafts={};this.refreshDeviceDetails();if(onlyModes&&this.deviceChoiceControl('mode')?.control.options.length>4)this.openDeviceChoice('mode');
    }
    refreshDeviceDetails(){
      const info=this.deviceDetails,box=this.q('[data-grid-details]');if(!info||!box||this.q('[data-overlay="grid-details"]').hidden)return;
      const w=info.widget,state=this._hass?.states[w.entity],a=state?.attributes||{},valid=isValid(state),controls=selectedDeviceControls(w,this._hass,info.onlyModes,this.config);
      const extras=info.onlyModes?[]:detailExtras(w).map(item=>({item,control:extraControl(w,item,this._hass,this.config)}));
      for(const [key,draft] of Object.entries(this.deviceDrafts))if(key!==this.detailsEditing&&Date.now()-draft.time>5000)delete this.deviceDrafts[key];
      for(const c of [...controls,...extras.map(x=>x.control)]){
        const draft=this.deviceDrafts[c.key];if(draft&&c.key!==this.detailsEditing&&(Date.now()-draft.time>5000||JSON.stringify(c.value)===JSON.stringify(draft.value)))delete this.deviceDrafts[c.key];
      }
      this.q('[data-grid-title]').textContent=widgetLabel(w,this._hass,this.config);
      const status=valid?(info.onlyModes?this.t("Выберите режим"):this.t("Состояние: {0}{1}{2}",{0:state.state==='on'?this.t("включён"):state.state==='off'?this.t("выключен"):state.state,1:a.water_level!=null?this.t(" · Вода ")+a.water_level+'%':'',2:a.current_humidity!=null?this.t(" · Влажность ")+a.current_humidity+'%':''})):this.t("Устройство недоступно");
      const extraHtml=extras.map(({item,control:c})=>c.kind==='read'?`<section class="detail-control detail-read" data-control-id="${esc(c.key)}"><span>${esc(c.label)}</span><strong>${esc(c.value)}</strong></section>`:detailControlMarkup(c,!extraAvailable(item.entity,this._hass),this.deviceDrafts,this.config,this._hass)).join('');
      const showStatus=!valid||info.onlyModes||!controls.some(c=>c.key==='power')||a.water_level!=null||a.current_humidity!=null;
      patchMarkup(box,`${showStatus?`<p class="device-summary" role="status">${esc(status)}</p>`:''}${controls.map(c=>detailControlMarkup(c,!valid,this.deviceDrafts,this.config,this._hass)).join('')}${extraHtml}${!controls.length&&!extras.length?ownedHtml("<p class=\"device-summary\">Параметры не выбраны или недоступны для этого устройства.</p>",key=>this.t(key)):''}`);
      box.querySelectorAll('input[data-value],select[data-value]').forEach(input=>{if(input.dataset.deviceControl!==this.detailsEditing)input.value=input.dataset.value;});
      this.refreshDeviceChoice();
    }
    detailInput(input,commit){
      if(!this.deviceDetails)return;const key=input.dataset.deviceControl,value=input.type==='range'?Number(input.value):input.value;
      this.deviceDrafts[key]={value,time:Date.now()};this.lastTouch=Date.now();
      if(commit){this.detailsEditing=null;this.applyDeviceControl(key,value);}else{this.detailsEditing=key;this.refreshDeviceDetails();}
    }
    applyDeviceControl(key,value){
      if(!this.online||this.preview||!this.deviceDetails)return;const w=this.deviceDetails.widget,state=this._hass?.states[w.entity],domain=w.entity?.split('.')[0];
      let c=selectedDeviceControls(w,this._hass,this.deviceDetails.onlyModes,this.config).find(c=>c.key===key||c.key==='color'&&['color_hue','color_sat'].includes(key));
      let target=w.entity,targetDomain=domain;
      if(key.startsWith('extra:')){const item=detailExtras(w).find(i=>'extra:'+i.entity===key);if(!item)return;target=item.entity;targetDomain=target.split('.')[0];c=extraControl(w,item,this._hass,this.config);}
      if(!c||!(key.startsWith('extra:')?extraAvailable(target,this._hass):isValid(this._hass?.states[target]))){delete this.deviceDrafts[key];this.detailsEditing=null;this.refreshDeviceDetails();return;}
      const data={entity_id:target};let action;
      if(c.kind==='range'){
        const numeric=Number(value);if(!Number.isFinite(numeric))return;
        const step=c.step,rounded=Math.round((clamp(numeric,c.min,c.max)-c.min)/step)*step+c.min,valueSafe=Math.round(clamp(rounded,c.min,c.max)*1000)/1000;
        this.deviceDrafts[key]={value:valueSafe,time:Date.now()};
        const mapping={brightness:['turn_on','brightness_pct'],color_temp:['turn_on','color_temp_kelvin'],humidity:['set_humidity','humidity'],percentage:['set_percentage','percentage']};
        const [service,field]=key.startsWith('extra:')?['set_value','value']:mapping[key]||[];if(!service)return;action=service;data[field]=valueSafe;
      }else if(c.kind==='select'){
        if(!c.options.includes(value))return;this.deviceDrafts[key]={value,time:Date.now()};
        if(key.startsWith('extra:')){action='select_option';data.option=value;}
        else if(key==='effect'){action='turn_on';data.effect=value;}
        else if(key==='direction'){action='set_direction';data.direction=value;}
        else{action=domain==='fan'?'set_preset_mode':'set_mode';data[domain==='fan'?'preset_mode':'mode']=value;}
      }else if(c.kind==='color'){
        const pair=key==='color'&&Array.isArray(value)?value:[this.deviceDrafts.color_hue?.value??c.value[0],this.deviceDrafts.color_sat?.value??c.value[1]];
        if(!pair.every(n=>Number.isFinite(Number(n))))return;data.hs_color=[clamp(Number(pair[0]),0,360),clamp(Number(pair[1]),0,100)];action='turn_on';this.deviceDrafts.color_hue={value:data.hs_color[0],time:Date.now()};this.deviceDrafts.color_sat={value:data.hs_color[1],time:Date.now()};
      }else if(c.kind==='toggle'){
        const on=this.deviceDrafts[key]?.value??c.value;const next=!on;this.deviceDrafts[key]={value:next,time:Date.now()};
        if(key==='oscillating'){action='oscillate';data.oscillating=next;}else action=next?'turn_on':'turn_off';
      }else if(key==='white'){action='turn_on';data.white=255;}
      else if(c.kind==='button'&&key.startsWith('extra:'))action='press';
      if(!action)return;
      const drafts=this.deviceDrafts;
      const entries=(action==='turn_on'&&data.hs_color?['color_hue','color_sat']:[key]).map(k=>[k,drafts[k]]);
      this.refreshDeviceDetails();
      this.service(targetDomain,action,data,{done:ok=>{
        if(ok||drafts!==this.deviceDrafts)return;
        for(const [k,draft] of entries)if(drafts[k]===draft)delete drafts[k];
      }});
    }
    toggle(key,domain){const e=this.entity(key);if(isValid(e))this.service(domain,e.state==='on'?'turn_off':'turn_on',{entity_id:this.config[key]});}
    adjust(direction){this.adjustTarget(this.config.heating,direction);}
    close(){this.dismissDeviceChoice(false);const settings=this.q('[data-overlay="settings"]');if(!this.preview&&settings&&!settings.hidden){try{window.HmiKiosk?.endAdminSession();}catch(_){}}this.deviceDetails=null;this.deviceDrafts={};this.detailsEditing=null;this.securityToken=(this.securityToken||0)+1;this.alarmView=null;this.alarmReturn=null;this.alarmMessage='';this.alarmRequest=null;this.securityWidget=null;const security=this.q('[data-security-content]');if(security){security.textContent='';delete security._markup;}this.all('[data-overlay]').forEach(e=>e.hidden=true);this.lastTouch=Date.now();}
    open(name){if(['light','humidifier','modes'].includes(name)){const key=name==='light'?'nightlight':'humidifier';if(this.config[key])return this.widgetDetails({id:key,type:name==='light'?'light':'humidifier',entity:this.config[key],label:''},name==='modes');}this.close();const e=this.q('[data-overlay="'+name+'"]');if(e)e.hidden=false;this.refreshNativeState();}
    refreshNativeState(){
      if(!this.q('[data-child-lock]')||this.preview)return;
      let state={owner:false,locked:false};try{if(window.HmiKiosk)state=JSON.parse(window.HmiKiosk.getState());}catch(_){}
      this.nativeState=state;this.renderServiceMenu();
      this.q('[data-child-lock]').checked=!!state.locked;this.q('[data-child-lock]').disabled=!state.owner;
      this.q('[data-native-status]').textContent=state.owner?(state.locked?this.t("Выход и настройки защищены PIN"):this.t("Защита выключена")):(window.HmiKiosk?this.t("Режим киоска ещё не настроен"):this.t("Защита управляется на самой панели"));
      this.q('.protection').style.opacity=state.owner&&state.locked?'1':'.25';this.q('[data-exit]').hidden=!window.HmiKiosk;
    }
    setClock(visible){
      if(this.preview)return;
      if(visible){const idle=this.lastTouch;this.close();this.lastTouch=idle;}
      this.clockShown=visible;
      const clock=this.q('.clock');clock.hidden=!visible;
      this.nightBlank=false;clock.classList.remove('screen-off');
      this.applyBrightness();
      if(!visible||!this.isConnected||this.clockPreview||this.config.allow_night_screen_off!==true||
         this.nativeState?.nightScreenSupported!==true||this.nativeState.nightScreenOff!==true||
         typeof window.HmiKiosk?.sleepUntil!=='function')return;
      const zone=timezoneFor(this.config,this._hass),now=new Date();
      if(!inNight(now,this.config.night_start,this.config.night_end,zone))return;
      const morning=morningDeadline(now,this.config.night_end,zone);
      if(morning-now.getTime()<2500)return;
      this.nightBlank=true;clock.classList.add('screen-off');
      try{window.HmiKiosk.sleepUntil(morning);}catch(_){this.onSleepFailed();}
    }
    tick(){if(this.preview||!this.config||!this.q('.clock'))return;const now=new Date();
      if(this.sourceHass&&!!this.offline===this.online){this.syncConnection();this.update();}
      for(const [id,p] of this.targets)if(Date.now()>p.until){
        this.targets.delete(id);this.update();this.notice(this.t('Температура не подтверждена'));
      }
      this.refreshAlarmStatus();this.refreshDeviceDetails();if(!this.alarmRequest&&!this.q('[data-overlay="security"]').hidden&&Date.now()-this.lastTouch>45000)this.close();if(this.clockPreview&&Date.now()>this.previewUntil)this.clockPreview=false;const night=inNight(now,this.config.night_start,this.config.night_end,timezoneFor(this.config,this._hass));const show=this.clockPreview||(night&&Date.now()-this.lastTouch>=this.config.idle_seconds*1000);if(show!==this.clockShown)this.setClock(show);else this.applyBrightness();this.q('[data-clock]').textContent=new Intl.DateTimeFormat(localeFor(this.config,this._hass),{timeZone:timezoneFor(this.config,this._hass),hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);this.q('[data-date]').textContent=new Intl.DateTimeFormat(localeFor(this.config,this._hass),{timeZone:timezoneFor(this.config,this._hass),weekday:'long',day:'numeric',month:'long'}).format(now);if(this.widgets.some(w=>w.type==='clock'))this.renderGrid();}
    notice(text){const e=this.q('.notice');e.textContent=text;e.hidden=false;clearTimeout(this.noticeTimer);this.noticeTimer=setTimeout(()=>e.hidden=true,5000);}
  }
  const CSS=responsiveCss(`
    :host{display:block;color-scheme:dark;font-family:system-ui,sans-serif;font-variant-numeric:tabular-nums}
    .desktop,dialog{container-type:inline-size}
    *{box-sizing:border-box} [hidden]{display:none!important}
    dialog{position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden;background:#101418;color:#f1f3f5}dialog::backdrop{background:#101418}
    .desktop{width:100%;max-width:var(--panel-max,640px);aspect-ratio:var(--panel-aspect,1);margin:auto;overflow:hidden;border-radius:18px}.screen{--bg:#101418;--surface:#1c2228;--text:#f1f3f5;--muted:#a2adb6;--accent:#f4b679;--active:#3d2b1d;container-type:inline-size;position:relative;width:100%;height:100%;padding:3.3cqi;display:grid;grid-template-rows:8.3cqi 1fr 12.9cqi 11.7cqi 11.7cqi 9.2cqi;gap:1.45cqi;overflow:hidden;background:var(--bg);color:var(--text);font-size:3.3cqi;line-height:1.2}
    dialog .screen{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100vw,calc(100dvh * var(--panel-ratio,1)));height:auto;aspect-ratio:var(--panel-aspect,1)}
    button{font:inherit;color:inherit;border:0;background:var(--surface);display:inline-flex;align-items:center;justify-content:center;gap:1.6cqi;border-radius:2.9cqi;min-height:9.2cqi;cursor:pointer;-webkit-tap-highlight-color:transparent}button:active{filter:brightness(.85)}button:disabled{opacity:.45;cursor:default}button:focus-visible,input:focus-visible{outline:2px solid #f4b679;outline-offset:2px}strong{font-weight:500}small{font-size:2.7cqi;color:var(--muted)}ha-icon{--mdc-icon-size:4.6cqi;flex-shrink:0}header{display:flex;align-items:center;justify-content:space-between}header>div{display:flex;flex-direction:column;gap:.8cqi}header strong{font-size:4.6cqi}.icon{width:9.2cqi;height:9.2cqi;padding:0}.muted{color:var(--muted)}
    .thermostat{min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1cqi}.current-label{font-size:2.7cqi}.temperature{font-size:13.5cqi;letter-spacing:-.035em;font-weight:500;line-height:1.02}.temperature small{font-size:5.2cqi;vertical-align:top;line-height:1.55;margin-left:.7cqi;letter-spacing:0}.adjust{display:flex;align-items:center;gap:6.3cqi}.adjust>button{width:12cqi;height:10.2cqi}.adjust>div{min-width:19cqi;display:flex;flex-direction:column;text-align:center;gap:.4cqi}.adjust strong{font-size:5.6cqi}.adjust small{font-size:2.5cqi}
    .air{display:grid;grid-template-columns:repeat(3,1fr);align-items:center;background:var(--surface);padding:1.4cqi .6cqi;border-radius:3.3cqi}.air>div{display:flex;flex-direction:column;align-items:center;gap:1cqi}.air strong{font-size:5cqi;white-space:nowrap}.air small{font-size:2.5cqi}.air em{font-size:2.3cqi;color:var(--muted);font-style:normal;margin-left:.6cqi}
    .device{display:flex;align-items:center;gap:1.6cqi;background:var(--surface);padding:1.2cqi 1.7cqi;border-radius:3.1cqi;min-width:0}.device-label{flex:1;min-width:0;justify-content:flex-start;background:none;padding:0 .6cqi;gap:2cqi;text-align:left}.device-label>ha-icon{color:var(--muted)}.device-label>span{display:flex;flex-direction:column;gap:.6cqi;min-width:0}.device-label strong{font-size:3.2cqi}.device-label small{font-size:2.3cqi}.power{width:9.2cqi;height:9.2cqi;padding:0;flex-shrink:0;background:var(--bg);color:var(--muted)}.power[aria-pressed=true]{background:var(--active);color:var(--accent)}.mode{font-size:2.8cqi;flex-shrink:0;padding:0 1.7cqi;background:var(--bg);gap:.8cqi}.mode ha-icon{--mdc-icon-size:2.9cqi}
    footer{display:flex;align-items:center;justify-content:space-between;gap:2cqi}.heat{font-size:2.6cqi;min-width:22.5cqi;padding:0 2.5cqi;color:var(--muted)}.heat[aria-pressed=true]{background:var(--active);color:var(--accent)}.heat ha-icon{--mdc-icon-size:3.8cqi}.window{display:flex;align-items:center;gap:1.2cqi;font-size:2.5cqi;color:var(--muted)}.window ha-icon{--mdc-icon-size:3.3cqi}.protection{--mdc-icon-size:3.7cqi;color:var(--muted)}
    .overlay,.clock{position:absolute;inset:0;background:var(--bg);z-index:5;padding:3.3cqi;display:flex;flex-direction:column}.overlay header{justify-content:flex-start;gap:2.5cqi;min-height:9.2cqi}.overlay header strong{font-size:3.5cqi}.overlay-content{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3.8cqi}.overlay-content>ha-icon{--mdc-icon-size:9cqi;color:#8ed4db}.mode-list{align-items:stretch;gap:2cqi}.mode-list button{min-height:12.5cqi;justify-content:flex-start;padding:0 4cqi}.mode-list button[aria-pressed=true]{background:var(--active);color:var(--accent)}.details{display:flex;gap:11cqi}.details>div{display:flex;flex-direction:column;text-align:center;gap:1.7cqi}.details strong{font-size:6.3cqi}.wide{padding:0 4cqi;min-height:10.4cqi}.settings{gap:3cqi;text-align:center}.settings p{font-size:2.9cqi;line-height:1.65;color:var(--muted)}.switch{display:flex;align-items:center;justify-content:space-between;width:100%;background:var(--surface);padding:3cqi;border-radius:3cqi;gap:2cqi;position:relative}.switch input{position:absolute;right:4cqi;opacity:0;width:9.2cqi;height:9.2cqi}.track{width:9.6cqi;height:5.6cqi;background:#333e48;border-radius:3cqi;padding:.6cqi}.track:after{content:'';display:block;width:4.4cqi;height:4.4cqi;background:var(--text);border-radius:50%}.switch input:checked+.track{background:var(--accent)}.switch input:checked+.track:after{transform:translateX(4cqi);background:var(--bg)}
    .clock{z-index:20;align-items:center;justify-content:center;background:#000;color:#92979d;padding:6cqi;text-align:center;gap:3cqi;touch-action:none}.clock time{font-size:19cqi;letter-spacing:-.035em;font-weight:400;line-height:1.05}.clock [data-date]{font-size:3.5cqi;color:#666e76}.clock-temperature{font-size:7.5cqi;margin-top:4cqi;color:#7e8993}.clock-temperature small{display:block;font-size:2.5cqi;margin-top:1cqi;color:#5c6670}.notice{position:absolute;z-index:30;bottom:4cqi;left:4cqi;right:4cqi;background:#512820;color:#fff;padding:3cqi;border-radius:2cqi;font-size:3cqi}
    .offline{position:absolute;z-index:4;bottom:0;left:0;right:0;height:8%;display:flex;align-items:center;justify-content:center;background:#663527;color:#fff;font-size:min(3.2cqi,4.2dvh);pointer-events:none}
    .is-offline.grid-mode>.free-grid{inset:0 4% 8%}
    .is-offline .page-dots{bottom:calc(8% + 1cqi)}
    .clock.screen-off>*{visibility:hidden}.clock.screen-off~.notice{display:none}
    .service-grid.with-night-dock{bottom:14%}.service-overlay>.night-dock{inset:87% 3.33% 2%}
    .is-offline .grid-widget button:disabled{opacity:.74}
    .is-offline:not(.grid-mode){padding-bottom:10%}
    .notice{pointer-events:none}
    [data-target][aria-busy=true]{color:var(--accent)}
    .page-dots{position:absolute;bottom:1cqi;left:50%;transform:translateX(-50%);z-index:3;display:flex;gap:1.5cqi;padding:1cqi 1.8cqi;border-radius:3cqi;background:#101418cc}.page-dots button{min-height:0;width:1.7cqi;height:1.7cqi;min-width:0;padding:0;border-radius:50%;background:#64717c}.page-dots button.active{background:#f4b679}.menu-chrome{position:absolute;top:0;left:0;right:0;padding:1.6cqi 3.3cqi;display:flex;align-items:center;gap:2.5cqi;z-index:4;background:#101418ef;font-size:4cqi}.menu-chrome button{min-height:8cqi;width:8cqi}.service-overlay{padding:0!important}.service-links{display:flex;flex-direction:column;gap:2cqi;max-height:24cqi;overflow:auto}.security-overlay{overflow:auto;--primary-text-color:#f1f3f5;--secondary-text-color:#a2adb6;--ha-card-background:#1c2228;--card-background-color:#1c2228;--ha-color-form-background:#101418;--input-fill-color:#101418;--mdc-text-field-ink-color:#f1f3f5;--mdc-theme-surface:#1c2228}.security-overlay header{flex-shrink:0}.security-overlay [data-security-content]{flex:1;min-height:0;padding-top:2cqi}.pin-entry{height:100%;display:flex;flex-direction:column;align-items:center;gap:2cqi;padding:1cqi 4cqi}.pin-entry input{font:inherit;font-size:6cqi;color:#f1f3f5;background:#1c2228;border:1px solid #536170;border-radius:2cqi;padding:2cqi;width:100%;text-align:center;letter-spacing:1cqi}.pin-entry p{font-size:3cqi;min-height:4cqi;margin:0;color:#bac7d2;letter-spacing:0}.pin-entry p[data-valid=true]{color:#8cd5b1}.pin-entry p[data-valid=false]{color:#ffb8ac}.pin-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:2cqi;width:100%;flex:1;min-height:0}.pin-pad button{font-size:5.5cqi;min-height:10cqi}.pin-entry>[data-pin-submit]{width:100%;background:#f4b679;color:#211b14}
    @media(max-height:610px){.current-label{display:none}.temperature{font-size:12cqi}.thermostat{gap:.5cqi}}
    .page-dots,.menu-chrome{background:var(--bg);color:var(--text)}.page-dots button.active{background:var(--accent)}.security-overlay{--primary-text-color:var(--text);--secondary-text-color:var(--muted);--ha-card-background:var(--surface);--card-background-color:var(--surface);--ha-color-form-background:var(--bg);--input-fill-color:var(--bg);--mdc-text-field-ink-color:var(--text);--mdc-theme-surface:var(--surface)}.pin-entry input{background:var(--surface);color:var(--text)}.pin-entry p{color:var(--muted)}.pin-entry>[data-pin-submit]{background:var(--accent);color:var(--bg)}
    ${DEVICE_DETAILS_CSS}
    ${ALARM_UI_CSS}
  `);
  Object.assign(HmiRoomPanel.prototype,ALARM_UI,DEVICE_CHOICE_UI);
  /* @grid-editor */
  const register=window[Symbol.for('hmi_panel.register.v1')];
  if(register)register(HmiRoomPanel,HmiRoomPanelEditor);
  else {
    // The standalone preview and manually loaded card do not use HA's loader.
    if(!customElements.get(TAG+'-editor'))customElements.define(TAG+'-editor',HmiRoomPanelEditor);
    if(!customElements.get(TAG))customElements.define(TAG,HmiRoomPanel);
  }
  window.customCards=window.customCards||[];if(!window.customCards.some(card=>card.type===TAG))window.customCards.push({type:TAG,name:'Панель комнаты',description:'Панель любого размера с визуальным конструктором',preview:true});
})();
