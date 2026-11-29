  // Layout coordinates use the configured canvas size; old cards default to 480×480.
  const clone = value => JSON.parse(JSON.stringify(value));
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const finite = (value,fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const color = (s,fallback) => /^#[0-9a-f]{3,8}$/i.test(s||'') ? s : fallback;
  const panelSize = (c={}) => ({width:clamp(Math.round(finite(c.panel_width,480)),240,4096),height:clamp(Math.round(finite(c.panel_height,480)),240,4096)});
  const DESIGNS={calm:'Спокойный',minimal:'Минимализм',contrast:'Контрастный'};
  const PALETTES={
    calm:{dark:['#101418','#1c2228','#f1f3f5','#a2adb6','#f4b679','#3d2b1d'],light:['#f5f2ed','#ffffff','#28231e','#665e54','#955019','#f6e5d1']},
    minimal:{dark:['#141619','#202327','#f4f5f6','#adb3bb','#bdc8d5','#343d49'],light:['#f4f5f7','#ffffff','#20252c','#59636f','#38556e','#e0e9ef']},
    contrast:{dark:['#000000','#141414','#ffffff','#d2d2d2','#80e7ff','#003f50'],light:['#ffffff','#edf0f3','#101010','#414141','#004e74','#d0ecff']}
  };
  function palette(c={}){
    const t=(key,values)=>tr(c,null,key,values);const [bg,surface,text,muted,accent,active]=PALETTES[c.design||'calm']?.[c.theme||'dark']||PALETTES.calm.dark;const chosen=color(c.accent_color,accent);return {bg,surface,text,muted,accent:chosen,active:color(c.active_background,c.accent_color?mixHex(chosen,surface):active)};}
  const plainWidget = w => ['thermostat','header','text','clock','window','service_title','service_status','service_schedule'].includes(w.type);
  function styleWidget(w,c){
    const t=(key,values)=>tr(c,null,key,values);const p=palette(c);return {...w,background:plainWidget(w)?p.bg:p.surface,color:['service_status','service_schedule'].includes(w.type)?p.muted:p.text,icon_color:p.muted,radius:c.design==='contrast'?4:c.design==='minimal'?8:16};}
  function applyDesign(c,design,theme){
    const t=(key,values)=>tr(c,null,key,values);
    c.design=Object.hasOwn(DESIGNS,design)?design:'calm';c.theme=theme==='light'?'light':'dark';c.background=palette(c).bg;
    c.widgets=(c.widgets||[]).map(w=>styleWidget(w,c));
    for(const page of c.pages||[]){page.background=c.background;page.widgets=page.widgets.map(w=>styleWidget(w,c));}
    c.service_menu={...c.service_menu,background:c.background,widgets:serviceWidgets(c).map(w=>styleWidget(w,c))};
  }
  function resizePanel(c,width,height,scale=true){
    const t=(key,values)=>tr(c,null,key,values);
    const before=panelSize(c),next=panelSize({panel_width:width,panel_height:height}),sx=next.width/before.width,sy=next.height/before.height,k=Math.min(sx,sy);
    const resize=w=>{const n={...w};if(scale){for(const key of ['x','w'])n[key]=Math.round(w[key]*sx);for(const key of ['y','h'])n[key]=Math.round(w[key]*sy);for(const key of ['font_size','label_size','icon_size','radius'])if(w[key]!=null)n[key]=Math.round(w[key]*k*10)/10;}return normalizeWidget(n,0,{panel_width:next.width,panel_height:next.height});};
    const service=serviceWidgets(c);c.panel_width=next.width;c.panel_height=next.height;
    c.widgets=(c.widgets||[]).map(resize);for(const page of c.pages||[])page.widgets=page.widgets.map(resize);
    c.service_menu={...c.service_menu,widgets:service.map(resize)};
  }
  function fitBaseWidgets(list,c){
    const t=(key,values)=>tr(c,null,key,values);const size=panelSize(c),sx=size.width/480,sy=size.height/480,k=Math.min(sx,sy);return normalizeWidgets(list).map(w=>normalizeWidget({...w,x:Math.round(w.x*sx),y:Math.round(w.y*sy),w:Math.round(w.w*sx),h:Math.round(w.h*sy),font_size:w.font_size*k,label_size:w.label_size*k,icon_size:w.icon_size*k,radius:w.radius*k},0,c));}
  function themeStyle(el,c){
    const t=(key,values)=>tr(c,null,key,values);const p=palette(c),size=panelSize(c);for(const [name,value] of Object.entries({bg:p.bg,surface:p.surface,text:p.text,muted:p.muted,accent:p.accent,active:p.active,u:480/size.width+'cqi'}))el.style.setProperty('--'+name,value);el.dataset.design=c.design||'calm';el.style.colorScheme=c.theme==='light'?'light':'dark';applyVisualTheme(el,c,p);}
  const responsiveCss = css => css.replace(/(-?(?:\d*\.)?\d+)cqi/g,(_,n)=>`calc(${n} * var(--u,1cqi))`);
  // Keep buttons and focus alive when HA pushes a new state between pointerdown and click.
  function patchMarkup(container,html){
    const t=(key,values)=>tr({},null,key,values);
    if(container._markup===html)return;const template=document.createElement('template');template.innerHTML=html;
    function ownAttributes(node,source){if(node.nodeType!==1)return;node._renderAttrs=new Set([...source.attributes].map(a=>a.name));for(let i=0;i<source.childNodes.length;i++)if(node.childNodes[i])ownAttributes(node.childNodes[i],source.childNodes[i]);}
    function sync(parent,source){
      let cursor=parent.firstChild;
      for(const next of [...source.childNodes]){
        const key=next.nodeType===1&&(next.getAttribute('data-widget-id')||next.getAttribute('data-page-id')||next.getAttribute('data-control-id'));
        let current=cursor;
        if(key)current=[...parent.children].find(n=>(n.getAttribute('data-widget-id')||n.getAttribute('data-page-id')||n.getAttribute('data-control-id'))===key)||null;
        if(!current||current.nodeType!==next.nodeType||current.nodeName!==next.nodeName){const added=next.cloneNode(true);ownAttributes(added,next);parent.insertBefore(added,cursor);cursor=added.nextSibling;continue;}
        if(current!==cursor)parent.insertBefore(current,cursor);
        if(next.nodeType===1){
          for(const name of current._renderAttrs||[])if(!next.hasAttribute(name))current.removeAttribute(name);
          for(const a of [...next.attributes])if(current.getAttribute(a.name)!==a.value)current.setAttribute(a.name,a.value);
          current._renderAttrs=new Set([...next.attributes].map(a=>a.name));
          sync(current,next);
        }else if(current.nodeValue!==next.nodeValue)current.nodeValue=next.nodeValue;
        cursor=current.nextSibling;
      }
      while(cursor){const removed=cursor;cursor=cursor.nextSibling;removed.remove();}
    }
    sync(container,template.content);container._markup=html;
  }
  const TYPES = {header:'Заголовок комнаты',thermostat:'Термостат',sensor:'Показатель',light:'Свет',humidifier:'Увлажнитель',button:'Кнопка устройства',window:'Окно / дверь',text:'Текст',clock:'Часы',navigation:'Открыть экран / меню',alarm:'Сигнализация HA',keypad:'Цифровая клавиатура',settings:'Служебное меню',shape:'Подложка'};
  const ENTITY_WIDGET_TYPES=new Set(['thermostat','sensor','light','humidifier','button','window','alarm','keypad']);
  const entityLabel = (w,hass,c={}) => String(hass?.states?.[w.entity]?.attributes?.friendly_name||'').trim()||w.entity||tr(c,hass,TYPES[w.type]||'');
  const widgetLabel = (w,hass,c={}) => String(w.label??'').trim()||entityLabel(w,hass,c);
  const DEFAULT_ICONS={light:'mdi:lamp-outline',humidifier:'mdi:air-humidifier',settings:'mdi:cog-outline',window:'mdi:window-closed-variant',button:'mdi:power',navigation:'mdi:arrow-right',alarm:'mdi:shield-home-outline',keypad:'mdi:dialpad'};
  const SERVICE_TYPES={service_back:'Назад из меню',service_title:'Заголовок меню',service_lock:'Защита от детей',service_status:'Состояние киоска',service_schedule:'Ночное расписание',service_pin:'PIN и доступ',service_clock:'Показать ночные часы',service_exit:'Выход из киоска',service_links:'Ссылки меню'};
  Object.assign(TYPES,SERVICE_TYPES);
  Object.assign(DEFAULT_ICONS,{service_back:'mdi:arrow-left',service_lock:'mdi:shield-lock-outline',service_pin:'mdi:shield-key-outline',service_clock:'mdi:clock-outline',service_exit:'mdi:exit-to-app'});
  const REQUIRED_SERVICE_TYPES=['service_back','service_lock','service_pin','service_exit'];
  const widgetIcon = (name,extra='') => /^mdi:[a-z0-9-]+$/.test(name||'') ? `<ha-icon icon="${esc(name)}" ${extra}></ha-icon>` : '';
  function normalizeWidget(input,index=0,c={}) {
    const t=(key,values)=>tr(c,null,key,values);
    const type=Object.hasOwn(TYPES,input.type)?input.type:'sensor';
    const size=panelSize(c),w=clamp(finite(input.w,160),32,size.width),h=clamp(finite(input.h,64),32,size.height);
    return {...input,id:String(input.id||'widget_'+index).replace(/[^a-zA-Z0-9_-]/g,'_'),type,
      x:clamp(finite(input.x,16),0,size.width-w),y:clamp(finite(input.y,16),0,size.height-h),w,h,
      font_size:clamp(finite(input.font_size,type==='thermostat'?64:22),8,512),
      label_size:clamp(finite(input.label_size,13),8,192),icon_size:clamp(finite(input.icon_size,24),8,384),
      radius:clamp(finite(input.radius,16),0,320),background:color(input.background,type==='thermostat'||type==='header'||type==='text'||type==='clock'||type==='window'?'#101418':'#1c2228'),
      color:color(input.color,'#f1f3f5'),icon_color:color(input.icon_color,'#a2adb6'),icon:input.icon ?? DEFAULT_ICONS[type] ?? '',visible:input.visible!==false};
  }
  function normalizeWidgets(widgets,c={}) {
    const t=(key,values)=>tr(c,null,key,values);
    if(!Array.isArray(widgets)||widgets.length>40)throw new Error(t("На экране может быть не более 40 элементов"));
    const ids=new Set();
    return widgets.map((w,i)=>{if(!w||typeof w!=='object'||Array.isArray(w))throw new Error(t("Неверный элемент макета"));const n=normalizeWidget(w,i,c);while(ids.has(n.id))n.id+='_'+i;ids.add(n.id);return n;});
  }
  function normalizePages(pages=[],c={}) {
    const t=(key,values)=>tr(c,null,key,values);
    if(!Array.isArray(pages)||pages.length>9)throw new Error(t("Можно добавить не более 9 экранов и меню"));
    const ids=new Set(['main','service']);return pages.map((p,i)=>{if(!p||typeof p!=='object')throw new Error(t("Неверный экран"));let id=String(p.id||'page_'+i).replace(/[^a-zA-Z0-9_-]/g,'_');while(ids.has(id))id+='_'+i;ids.add(id);return {...p,id,title:String(p.title||t("Экран ")+(i+2)).slice(0,80),kind:p.kind==='menu'?'menu':'page',widgets:splitHeaderWidgets(p.widgets||[],c)};});
  }
  function splitHeaderWidgets(widgets,c={}){
    const t=(key,values)=>tr(c,null,key,values);
    const list=normalizeWidgets(widgets,c),ids=new Set(list.map(w=>w.id)),out=[];
    for(const original of list){const w={...original};if(w.type==='header'&&w.show_settings!==false){let id=w.id+'_settings';while(ids.has(id))id+='_gear';ids.add(id);const size=Math.min(44,w.h,Math.max(32,w.w/3)),gear=normalizeWidget({id,type:'settings',x:w.x+w.w-size,y:w.y,w:size,h:w.h,label:'',icon_size:w.icon_size,background:'#1c2228',radius:12,visible:w.visible},0,c);w.w=Math.max(32,w.w-size-8);w.show_settings=false;out.push(w,gear);}else out.push(w);}return out;
  }
  function initialServiceWidgets(c){
    const t=(key,values)=>tr(c,null,key,values);
    const menu=c.service_menu||{},links=!!menu.links?.length;
    return fitBaseWidgets([
      {id:'service_back',type:'service_back',x:16,y:16,w:44,h:44,label:'',radius:12},
      {id:'service_title',type:'service_title',x:72,y:16,w:392,h:44,label:menu.title||'',font_size:18,background:'#101418'},
      {id:'service_lock',type:'service_lock',x:16,y:links?88:96,w:448,h:56,label:'',font_size:16},
      {id:'service_status',type:'service_status',x:16,y:links?152:160,w:448,h:32,font_size:13,background:'#101418',color:'#a2adb6'},
      {id:'service_schedule',type:'service_schedule',x:16,y:links?192:208,w:448,h:links?40:48,font_size:14,background:'#101418',color:'#a2adb6'},
      {id:'service_pin',type:'service_pin',x:96,y:links?240:272,w:288,h:48,label:'',font_size:16},
      {id:'service_clock',type:'service_clock',x:96,y:links?296:328,w:288,h:48,label:'',font_size:16,visible:menu.show_clock_preview!==false},
      {id:'service_exit',type:'service_exit',x:96,y:links?352:392,w:288,h:48,label:'',font_size:16},
      ...(links?[{id:'service_links',type:'service_links',x:16,y:416,w:448,h:48,font_size:15}]:[])
    ],c);
  }
  function serviceWidgets(c){
    const t=(key,values)=>tr(c,null,key,values);
    const defaults=initialServiceWidgets(c),list=c.service_menu?.widgets?normalizeWidgets(c.service_menu.widgets,c):defaults;
    const missing=REQUIRED_SERVICE_TYPES.filter(type=>!list.some(w=>w.type===type));if(list.length+missing.length>40)throw new Error(t("Оставьте место для кнопок возврата, защиты и выхода"));
    for(const type of REQUIRED_SERVICE_TYPES){const found=list.find(w=>w.type===type);if(found)found.visible=true;else{const added={...defaults.find(w=>w.type===type)};while(list.some(w=>w.id===added.id))added.id+='_system';if(type==='service_pin'){const free=p=>!list.some(w=>w.visible&&w.type!=='shape'&&p.x<w.x+w.w&&p.x+p.w>w.x&&p.y<w.y+w.h&&p.y+p.h>w.y);if(!free(added)){find:for(let y=64;y+added.h<=panelSize(c).height;y+=8)for(let x=16;x+added.w<=panelSize(c).width;x+=8){const candidate={...added,x,y};if(free(candidate)){Object.assign(added,candidate);break find;}}}}list.push(added);}}
    return list;
  }
  const ALARM_NAMES={disarmed:'Снята с охраны',armed_home:'Охрана: дома',armed_away:'Охрана: никого нет',armed_night:'Ночная охрана',armed_vacation:'Охрана: отпуск',armed_custom_bypass:'Особая охрана',arming:'Постановка на охрану',pending:'Ожидание',triggered:'Тревога',disarming:'Снятие с охраны'};
  const INDICATOR_FONT_CACHE=new Map();let indicatorMeasureContext;
  function indicatorTextSize(w,text){
    const key=JSON.stringify([text,w.w,w.h,w.font_size,w.label_size,w.icon,w.icon_size]);if(INDICATOR_FONT_CACHE.has(key))return INDICATOR_FONT_CACHE.get(key);
    // Grid padding and gap in logical pixels, matching the 480-wide reference layout.
    const padX=1.7*4.8,padY=1.3*4.8,gap=1.2*4.8;
    const width=Math.max(1,w.w-2*padX),height=Math.max(8,w.h-2*padY-gap-Math.max(w.label_size*1.2,w.icon?w.icon_size:0));
    try{indicatorMeasureContext=indicatorMeasureContext||document.createElement('canvas').getContext('2d');}catch(_){}
    let result=8;
    for(let size=Math.min(w.font_size,height/1.15);size>=8;size-=.5){
      if(indicatorMeasureContext)indicatorMeasureContext.font=`500 ${size}px system-ui,sans-serif`;
      const measure=s=>indicatorMeasureContext?indicatorMeasureContext.measureText(s).width:s.length*size*.65;
      let lines=1,line=0;const space=measure(' ');
      for(const word of String(text).split(/\s+/)){const length=measure(word);if(length>width){if(line){lines++;line=0;}lines+=Math.ceil(length/width)-1;line=length%width||width;}else if(line&&line+space+length>width){lines++;line=length;}else line+=(line?space:0)+length;}
      if(lines*size*1.15<=height){result=size;break;}
    }
    if(INDICATOR_FONT_CACHE.size>=512)INDICATOR_FONT_CACHE.clear();INDICATOR_FONT_CACHE.set(key,result);return result;
  }
  const ALARM_ACTIONS={alarm_disarm:{title:'Снять с охраны',state:'disarmed'},alarm_arm_home:{title:'Охрана: дома',state:'armed_home'},alarm_arm_away:{title:'Охрана: никого нет',state:'armed_away'},alarm_arm_night:{title:'Ночная охрана',state:'armed_night'},alarm_arm_vacation:{title:'Охрана: отпуск',state:'armed_vacation'},alarm_arm_custom_bypass:{title:'Особая охрана',state:'armed_custom_bypass'}};
  function initialWidgets(c) {
    const t=(key,values)=>tr(c,null,key,values);
    return fitBaseWidgets([
      {id:'header',type:'header',x:16,y:16,w:396,h:40,label:c.room||t("Комната"),font_size:22,show_settings:false},
      {id:'settings',type:'settings',x:420,y:16,w:44,h:40,label:'',icon_size:24,radius:12},
      {id:'climate',type:'thermostat',x:16,y:64,w:448,h:176,entity:c.heating,temperature_entity:c.temperature,label:'',font_size:64},
      {id:'humidity',type:'sensor',x:16,y:248,w:144,h:64,entity:c.humidity,label:'',font_size:24},
      {id:'co2',type:'sensor',x:168,y:248,w:144,h:64,entity:c.co2,label:'',font_size:24},
      {id:'voc',type:'sensor',x:320,y:248,w:144,h:64,entity:c.voc,label:'',font_size:24},
      {id:'nightlight',type:'light',x:16,y:320,w:448,h:56,entity:c.nightlight,label:'',font_size:16},
      {id:'humidifier',type:'humidifier',x:16,y:384,w:448,h:56,entity:c.humidifier,label:'',font_size:16},
      {id:'window',type:'window',x:264,y:448,w:200,h:32,entity:c.window,label:'',font_size:12,icon_size:16},
      {id:'heat',type:'button',x:16,y:448,w:128,h:32,entity:c.heating,label:'',font_size:12,icon_size:18,icon:'mdi:fire'}
    ],c);
  }
  const MODE_NAMES={Auto:'Авто',Low:'Тихо',Mid:'Средний',High:'Макс.'};
  function widgetMarkup(w,hass,c) {
    const t=(key,values)=>tr(c,hass,key,values);
    const state=hass?.states?.[w.entity], a=state?.attributes||{}, valid=isValid(state), on=valid&&!['off','closed','idle'].includes(state.state);
    const label=widgetLabel(w,hass,c), ico=widgetIcon(w.icon);
    const leadingIco=ico?`<span class="gw-leading-icon">${ico}</span>`:'';
    const name=`<span class="gw-name">${esc(label)}</span>`, power=`<button data-action="toggle" class="gw-power" aria-label="${esc(label)}${esc(t(": включить / выключить"))}" aria-pressed="${on}" ${valid?'':'disabled'}>${widgetIcon('mdi:power')}</button>`;
    const num=(v,d=0)=>formatNumber(v,d,c,hass);
    let body='';
    if(w.type==='header')body=`${ico}<div class="gw-title"><strong>${esc(label)}</strong><small>${esc(w.subtitle??t("Климат и комфорт"))}</small></div>`;
    else if(w.type==='settings')body=`<button class="gw-fill" data-action="settings" aria-label="${esc(t("Служебное меню"))}">${ico}${w.label?name:''}</button>`;
    else if(w.type==='service_back'||w.type==='service_clock'||w.type==='service_exit')body=`<button class="gw-fill" data-action="${w.type}" aria-label="${esc(widgetLabel(w,hass,c))}">${w.type==='service_back'?ico:leadingIco}${w.type==='service_back'&&!w.label?'':name}</button>`;
    else if(w.type==='service_title')body=`${ico}<strong class="gw-text">${esc(w.label||c.service_menu?.title||t("Служебное меню"))}</strong>`;
    else if(w.type==='service_status')body=`${ico}<span class="gw-text">${esc(c._native?.owner?(c._native.locked?t("Выход и настройки защищены PIN"):t("Защита выключена")):t("Защита управляется на самой панели"))}</span>`;
    else if(w.type==='service_schedule')body=`${ico}<span class="gw-text">${esc(t("Ночные часы: {0}–{1}\nПосле {2} с без касаний",{0:c.night_start||'00:00',1:c.night_end||'08:00',2:c.idle_seconds||60}))}</span>`;
    else if(w.type==='service_lock')body=`<button class="gw-fill gw-lock" data-action="service_lock" role="switch" aria-checked="${!!c._native?.locked}" ${c._native?.owner?'':'disabled'}>${leadingIco}${name}<span class="gw-toggle"></span></button>`;
    else if(w.type==='service_pin'){const seconds=Number(c._native?.pinGraceSeconds)||0,grace=seconds>0?formatNumber(seconds<60?seconds:seconds/60,0,c,hass)+' '+t(seconds<60?'с':'мин'):t("Запрашивать каждый раз");body=`<button class="gw-fill gw-security" data-action="service_pin" ${c._native?.pinUiVersion>=2?'':'disabled'}>${leadingIco}<span>${name}<small>${esc(c._native?.pinUiVersion>=2?(seconds>0?t("Не запрашивать: "):'')+grace:t("Настраивается на самой панели"))}</small></span></button>`;}
    else if(w.type==='service_links')body=`<div class="gw-links">${(c.service_menu?.links||[]).map(id=>c.pages?.find(p=>p.id===id)).filter(Boolean).map(p=>`<button data-action="service_link" data-target="${esc(p.id)}">${ico}${esc(p.title)}</button>`).join('')}</div>`;
    else if(w.type==='navigation')body=`<button class="gw-fill" data-action="navigate">${leadingIco}${name}</button>`;
    else if(w.type==='alarm'||w.type==='keypad')body=`<button class="gw-fill gw-security" data-action="${w.type}" ${w.type==='alarm'&&!valid?'disabled':''}>${leadingIco}<span>${name}<small>${esc(w.type==='alarm'?(valid?(ALARM_NAMES[state.state]?t(ALARM_NAMES[state.state]):state.state):t("Выберите сигнализацию")):t("Ввести код"))}</small></span></button>`;
    else if(w.type==='thermostat'){
      const temp=w.temperature_entity?hass?.states?.[w.temperature_entity]:null;
      const current=w.temperature_entity?(isValid(temp)?temp.state:null):a.current_temperature;
      const temperatureUnit=temp?.attributes?.unit_of_measurement||a.unit_of_measurement||hass?.config?.unit_system?.temperature||'°C';
      body=`<small>${esc(label)}</small><strong class="gw-value">${num(current,1)}<sup>${esc(temperatureUnit)}</sup></strong><div class="gw-adjust"><button data-action="step" data-direction="-1" aria-label="${esc(t("Уменьшить температуру"))}" ${valid?'':'disabled'}>${widgetIcon('mdi:minus')}</button><span><small>${esc(t("Желаемая"))}</small><b>${num(a.temperature,1)}°</b></span><button data-action="step" data-direction="1" aria-label="${esc(t("Увеличить температуру"))}" ${valid?'':'disabled'}>${widgetIcon('mdi:plus')}</button></div>`;
    }else if(w.type==='sensor'){
      const raw=String(state?.state??''),n=Number(raw),numeric=valid&&raw.trim()!==''&&Number.isFinite(n),alarm=w.entity?.startsWith('alarm_control_panel.');
      const value=valid?(numeric?num(n,clamp(finite(w.decimals,0),0,3)):alarm&&ALARM_NAMES[raw]?t(ALARM_NAMES[raw]):raw||'—'):alarm?t('Недоступно'):'—';
      const text=!numeric&&value!=='—',textStyle=text?`font-size:${indicatorTextSize(w,value)/(panelSize(c).width/100)}cqi`:'';
      body=`<small>${ico}${esc(label)}</small><strong class="gw-value${text?' gw-state-value':''}" ${text?`style="${textStyle}" title="${esc(value)}"`:''}>${esc(value)}${numeric?`<em>${esc(w.unit||a.unit_of_measurement||'')}</em>`:''}</strong>`;
    }else if(w.type==='light'||w.type==='humidifier'){
      const tap=(part,content,cls)=>{const action=deviceAction(w,part);return action==='none'?`<span class="${cls} gw-static">${content}</span>`:`<button class="${cls}" data-action="${action}" aria-label="${esc(label+': '+DEVICE_ACTIONS[action])}" ${action==='toggle'&&!valid?'disabled':''}>${content}</button>`;};
      body=(ico?tap('icon',ico,'gw-device-icon'):'')+tap('tap',`<span>${name}<small>${valid?(w.type==='humidifier'?(a.water_level!=null&&Number.isFinite(Number(a.water_level))?t("Вода ")+esc(a.water_level)+'%':on?t("Включён"):t("Выключен")):on?t("Включён"):t("Выключен")):t("Недоступен")}</small></span>`,'gw-device-label');
      if(w.type==='humidifier'&&w.show_mode!==false&&selectedDeviceControls(w,hass,false,c).some(c=>c.key==='mode'))body+=`<button class="gw-mode" data-action="modes" ${valid?'':'disabled'}><span class="gw-mode-label">${esc(MODE_NAMES[a.preset_mode||a.mode]?t(MODE_NAMES[a.preset_mode||a.mode]):a.preset_mode||a.mode||t("Режим"))}</span>${widgetIcon('mdi:chevron-down')}</button>`;
      if(w.show_power!==false)body+=power;
    }else if(w.type==='button')body=`<button class="gw-fill" data-action="toggle" aria-pressed="${on}" ${valid?'':'disabled'}>${leadingIco}${name}</button>`;
    else if(w.type==='window')body=`${ico}<span>${esc(label)}: ${valid?(state.state==='on'?t("открыто"):t("закрыто")):t("нет данных")}</span>`;
    else if(w.type==='clock')body=`<strong class="gw-value">${esc(new Intl.DateTimeFormat(localeFor(c,hass),{timeZone:timezoneFor(c,hass),hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()))}</strong>${w.show_date===false?'':`<small>${esc(new Intl.DateTimeFormat(localeFor(c,hass),{timeZone:timezoneFor(c,hass),day:'numeric',month:'long'}).format(new Date()))}</small>`}`;
    else if(w.type==='text')body=`${ico}<span class="gw-text">${esc(w.text??w.label??t("Ваш текст"))}</span>`;
    const size=panelSize(c),unit=size.width/100;
    const style=`left:${100*w.x/size.width}%;top:${100*w.y/size.height}%;width:${100*w.w/size.width}%;height:${100*w.h/size.height}%;--wf:${w.font_size/unit}cqi;--wl:${w.label_size/unit}cqi;--wi:${w.icon_size/unit}cqi;--wr:${w.radius/unit}cqi;--wb:${w.background};--wc:${w.color};--wic:${w.icon_color};${widgetVisualStyle(w,c)}`;
    return `<div class="grid-widget gw-${w.type}${w.visible?'':' gw-hidden'}" style="${style}" data-widget-id="${esc(w.id)}"><div class="gw-content">${body}</div></div>`;
  }
  const GRID_CSS=responsiveCss(`
    .legacy-main{display:contents}.grid-mode{display:block!important;padding:0!important}.grid-mode>.legacy-main{display:none}.free-grid{position:absolute;inset:0;container-type:inline-size;overflow:hidden;background:var(--bg,#101418);color:#f1f3f5;font-family:system-ui,sans-serif;line-height:1.2;font-variant-numeric:tabular-nums;touch-action:pan-y}.gw-security>span{display:flex;flex-direction:column;gap:1cqi;text-align:left}.gw-lock{justify-content:flex-start!important}.gw-lock .gw-name{flex:1;text-align:left}.gw-toggle{flex-shrink:0;display:block;width:10cqi;height:5.8cqi;background:#495766;border-radius:4cqi;padding:.6cqi;box-sizing:border-box}.gw-toggle:after{content:'';display:block;width:4.6cqi;height:4.6cqi;border-radius:50%;background:#f1f3f5}.gw-lock[aria-checked=true] .gw-toggle{background:#f4b679}.gw-lock[aria-checked=true] .gw-toggle:after{transform:translateX(4.2cqi);background:#101418}.gw-links{height:100%;width:100%;overflow:auto;display:flex;flex-direction:column;gap:1cqi}.gw-links button{min-height:8cqi!important}
    .grid-widget{position:absolute;color:var(--wc);font-size:var(--wf);border-radius:var(--wr);background:var(--wb);overflow:hidden;box-sizing:border-box}.gw-hidden{display:none}.gw-content{display:flex;align-items:center;justify-content:center;gap:1.7cqi;height:100%;width:100%;min-width:0;box-sizing:border-box;padding:1.3cqi 1.7cqi}.grid-widget button{display:inline-flex;align-items:center;justify-content:center;gap:1.7cqi;flex-shrink:0;min-height:0;margin:0;border:0;border-radius:2.5cqi;padding:1.7cqi;background:#101418;color:inherit;font:inherit;cursor:pointer}.grid-widget button:disabled{opacity:.4}.grid-widget button[aria-pressed=true]{background:#3d2b1d;color:#f4b679}.grid-widget ha-icon{--mdc-icon-size:var(--wi);color:var(--wic);flex-shrink:0}.grid-widget button[aria-pressed=true] ha-icon{color:inherit}.grid-widget strong{font-size:inherit;font-weight:500}.grid-widget small{font-size:var(--wl);color:#a2adb6;display:flex;align-items:center;gap:1cqi}.grid-widget .gw-value{font-size:var(--wf);line-height:1.1;white-space:nowrap}.grid-widget em{font-size:var(--wl);font-style:normal;margin-left:.8cqi;color:#a2adb6}.grid-widget sup{font-size:.38em;vertical-align:top;position:relative;top:.25em;margin-left:.4cqi}.grid-widget .gw-fill{width:100%;height:100%;background:none;padding:0}.gw-header .gw-content{justify-content:space-between}.gw-title{min-width:0;display:flex;flex-direction:column;gap:1cqi}.gw-title strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gw-thermostat .gw-content,.gw-sensor .gw-content,.gw-clock .gw-content{flex-direction:column;gap:1.2cqi}.gw-adjust{display:flex;align-items:center;justify-content:center;gap:6cqi;font-size:5.6cqi}.gw-adjust button{width:12cqi;height:10cqi;background:#1c2228}.gw-adjust>span{display:flex;flex-direction:column;align-items:center;min-width:18cqi;gap:.6cqi}.gw-adjust b{font-weight:500}.gw-device-label{background:none!important;flex:1;min-width:0;justify-content:flex-start!important;text-align:left;padding:0!important}.gw-device-label>span{display:flex;flex-direction:column;gap:.8cqi;min-width:0}.gw-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gw-power{width:9.2cqi;height:9.2cqi}.gw-mode{font-size:var(--wl)!important;height:9.2cqi}.gw-mode ha-icon{--mdc-icon-size:3cqi}.gw-text{white-space:pre-wrap;text-align:center}.gw-window .gw-content{gap:1cqi}.gw-window span{white-space:nowrap}.gw-shape{pointer-events:none}
    .free-grid{color:var(--text,#f1f3f5)}.grid-widget button{background:var(--bg,#101418)}.grid-widget .gw-fill,.grid-widget .gw-device-label{background:none}.grid-widget .gw-adjust button{background:var(--surface,#1c2228)}.grid-widget small,.grid-widget em{color:var(--muted,#a2adb6)}.grid-widget button[aria-pressed=true]{background:var(--active,#3d2b1d);color:var(--accent,#f4b679)}.grid-widget .gw-toggle{background:var(--muted)}.grid-widget .gw-toggle:after{background:var(--text)}.grid-widget .gw-lock[aria-checked=true] .gw-toggle{background:var(--accent)}.grid-widget .gw-lock[aria-checked=true] .gw-toggle:after{background:var(--bg)}
    [data-design=contrast] .grid-widget{outline:1px solid var(--muted)}[data-design=minimal] .grid-widget{box-shadow:none}
    .grid-widget .gw-device-icon{flex-shrink:0;width:max(9.2cqi,var(--wi));height:100%;padding:0;background:none}.gw-device-label.gw-static{display:flex;align-items:center;height:100%;flex:1}.gw-device-icon.gw-static{display:flex;align-items:center;justify-content:center}.gw-static{cursor:default}
    .gw-header .gw-content{justify-content:flex-start}.gw-header .gw-title{flex:1}.gw-service_title .gw-text,.gw-service_status .gw-text,.gw-service_schedule .gw-text{min-width:0}
  `);
