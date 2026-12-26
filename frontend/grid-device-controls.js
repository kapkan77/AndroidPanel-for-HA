  const DEVICE_ACTIONS={details:'Открыть параметры',toggle:'Включить / выключить',none:'Ничего не делать'};
  const DETAIL_LABELS={power:'Включение / выключение',brightness:'Яркость',color_temp:'Температура света',color:'Цвет RGB',white:'Белый свет',effect:'Световые эффекты',humidity:'Целевая влажность',mode:'Режим',percentage:'Скорость / мощность',oscillating:'Поворот',direction:'Направление'};
  const EXTRA_DOMAINS=['number','input_number','select','input_select','switch','input_boolean','button','input_button','sensor','binary_sensor'];
  const deviceAction = (w,part) => Object.hasOwn(DEVICE_ACTIONS,w[part+'_action'])?w[part+'_action']:'details';
  const stringList = value => Array.isArray(value)?value.filter(v=>typeof v==='string').slice(0,100):[];
  // An unrelated numeric mode is not necessarily a preset index.
  function reportedMode(list,primary,fallback){
    for(const value of [primary,fallback])if(value!=null&&list.includes(String(value)))return String(value);
    return '';
  }
  function deviceCapabilities(w,hass,config={}){
    const t=(key,values)=>tr(config,hass,key,values);
    const s=hass?.states?.[w.entity],a=s?.attributes||{},domain=w.entity?.split('.')[0],out=[];
    const add=(key,kind,properties={})=>out.push({key,label:t(DETAIL_LABELS[key]),kind,...properties});
    if(['light','switch','fan','humidifier'].includes(domain))add('power','toggle',{value:s?.state==='on'});
    if(domain==='light'){
      const modes=stringList(a.supported_color_modes),known=modes.length>0;
      const rgb=modes.some(m=>['hs','xy','rgb','rgbw','rgbww'].includes(m));
      if(known?modes.some(m=>['brightness','color_temp','hs','xy','rgb','rgbw','rgbww','white'].includes(m)):a.brightness!=null)add('brightness','range',{min:1,max:100,step:1,value:Math.round(finite(a.brightness,255)*100/255),unit:'%'});
      if(known?modes.includes('color_temp'):a.color_temp_kelvin!=null||a.color_temp!=null){const min=finite(a.min_color_temp_kelvin,a.max_mireds?Math.round(1000000/a.max_mireds):2000),max=finite(a.max_color_temp_kelvin,a.min_mireds?Math.round(1000000/a.min_mireds):6535);if(min>0&&max>=min)add('color_temp','range',{min,max,step:1,value:finite(a.color_temp_kelvin,a.color_temp?Math.round(1000000/a.color_temp):min),unit:'K'});}
      if(rgb||!known&&Array.isArray(a.hs_color))add('color','color',{value:Array.isArray(a.hs_color)?a.hs_color:[0,100]});
      if(modes.includes('white'))add('white','button');
      const effects=stringList(a.effect_list);if(effects.length)add('effect','select',{options:effects,value:a.effect||''});
    }
    if(domain==='humidifier'){
      const min=finite(a.min_humidity,0),max=finite(a.max_humidity,100);if(min>=0&&max<=100&&max>=min)add('humidity','range',{min,max,step:Math.max(.1,finite(a.target_humidity_step,1)),value:finite(a.humidity??a.target_humidity,min),unit:'%'});
      const modes=stringList(a.available_modes);if(modes.length)add('mode','select',{options:modes,value:reportedMode(modes,a.mode)});
    }
    if(domain==='fan'){
      const features=Number(a.supported_features)||0,has=(flag,attribute)=>(features&flag)!==0||!Object.hasOwn(a,'supported_features')&&Object.hasOwn(a,attribute);
      const modes=stringList(a.preset_modes);if(modes.length)add('mode','select',{options:modes,value:reportedMode(modes,a.preset_mode,a.mode)});
      if(has(1,'percentage'))add('percentage','range',{min:0,max:100,step:Math.max(.1,finite(a.percentage_step,1)),value:finite(a.percentage,0),unit:'%'});
      if(has(2,'oscillating'))add('oscillating','toggle',{value:!!a.oscillating});
      if(has(4,'direction'))add('direction','select',{options:['forward','reverse'],value:a.direction||'forward'});
    }
    return out;
  }
  function selectedDeviceControls(w,hass,onlyModes=false,config={}){
    const t=(key,values)=>tr(config,hass,key,values);return deviceCapabilities(w,hass,config).filter(c=>(!onlyModes||c.key==='mode')&&(!Array.isArray(w.details_controls)||w.details_controls.includes(c.key)));}
  const detailExtras = w => Array.isArray(w.details_entities)?w.details_entities.filter(e=>e&&typeof e.entity==='string'&&/^[a-z_]+\.[a-z0-9_]+$/.test(e.entity)&&EXTRA_DOMAINS.includes(e.entity.split('.')[0])).slice(0,8):[];
  const extraAvailable = (id,hass) => actionable(id,hass?.states?.[id]);
  const modeLabel = (value,c={},hass) => {const key=MODE_NAMES[value]||({forward:'Прямое',reverse:'Обратное'})[value];return key?tr(c,hass,key):value;};
  function detailControlMarkup(c,disabled,drafts={},config={},hass){
    const t=(key,values)=>tr(config,hass,key,values);
    const disabledAttr=disabled?'disabled':'',draft=drafts[c.key]?.value,value=draft??c.value;
    const input=(key,val,min,max,step,unit='',css='',track='')=>{
      const progress=max>min?clamp((Number(val)-min)/(max-min)*100,0,100):0;
      return `<label class="detail-range"><span>${key==='color_hue'?t("Оттенок"):key==='color_sat'?t("Насыщенность"):esc(c.label)}</span><output data-detail-output="${esc(key)}" data-detail-unit="${esc(unit)}">${esc(formatNumber(val,Math.min(3,(String(step).split('.')[1]||'').length),config,hass))}<small>${esc(unit)}</small></output><input type="range" class="${css}" style="--range-progress:${progress}%;${track?'--range-track:'+track+';':''}" data-device-control="${esc(key)}" data-value="${esc(val)}" min="${min}" max="${max}" step="${step}" value="${esc(val)}" aria-label="${key==='color_hue'?t("Оттенок"):key==='color_sat'?t("Насыщенность"):esc(c.label)}" ${disabledAttr}>${key==='color_temp'?ownedHtml("<span class=\"range-ends\"><span>Тёплый</span><span>Холодный</span></span>",key=>t(key)):''}</label>`;
    };
    let body='';
    if(c.kind==='range')body=input(c.key,clamp(finite(value,c.min),c.min,c.max),c.min,c.max,c.step,c.unit,c.key==='color_temp'?'temperature-range':'',c.key==='color_temp'?'linear-gradient(90deg,#eea568,#f6e5c8 50%,#b5d9ff)':'');
    else if(c.kind==='select'){
      const title=o=>['mode','direction'].includes(c.key)?modeLabel(o,config,hass):o;
      body=`<div class="detail-select"><span>${esc(c.label)}</span>${c.options.length<=4?`<div class="detail-options" data-choice-count="${c.options.length}" role="group" aria-label="${esc(c.label)}">${c.options.map(o=>`<button class="detail-option" data-choice-key="${esc(c.key)}" data-choice-value="${esc(o)}" aria-pressed="${o===value}" ${disabledAttr}><span>${esc(title(o))}</span><span class="choice-check" aria-hidden="true"></span></button>`).join('')}</div>`:`<button class="detail-select-trigger" data-choice-open="${esc(c.key)}" aria-haspopup="dialog" aria-label="${esc(c.label)}" ${disabledAttr}><span>${esc(value?title(value):t('Выберите'))}</span>${widgetIcon('mdi:chevron-down')}</button>`}</div>`;
    }
    else if(c.kind==='color'){
      const hue=drafts.color_hue?.value??value?.[0]??0,sat=drafts.color_sat?.value??value?.[1]??100;
      const safeHue=clamp(finite(hue,0),0,360),safeSat=clamp(finite(sat,100),0,100);
      body=`<div class="detail-color-title"><span>${esc(t("Цвет света"))}</span><span class="detail-color-sample" style="background:hsl(${safeHue} ${safeSat}% 50%)" data-color-sample></span></div><div class="color-swatches">${[0,30,60,120,180,210,270,300].map(h=>`<button data-color-hue="${h}" aria-label="${esc(t("Цвет"))} ${h}°" aria-pressed="${safeHue===h&&safeSat===100}" style="--swatch:hsl(${h} 100% 50%)" ${disabledAttr}></button>`).join('')}</div>${input('color_hue',hue,0,360,1,'°','hue-range','linear-gradient(90deg,#ff5c5c,#f8d860,#83d978,#6bd5da,#6b9eed,#bd84e8,#ff5c5c)')}${input('color_sat',sat,0,100,1,'%','','linear-gradient(90deg,#92979e,hsl('+safeHue+' 100% 50%))')}`;
    }else if(c.kind==='toggle')body=`<button class="wide detail-toggle" data-device-control="${esc(c.key)}" aria-pressed="${!!value}" aria-label="${esc(c.key==='power'?(value?t("Выключить"):t("Включить")):c.label)}" ${disabledAttr}><span class="detail-action-icon">${widgetIcon(c.key==='power'?'mdi:power':'mdi:toggle-switch-outline')}</span><span class="detail-action-text"><span>${esc(c.key==='power'?t("Питание"):c.label)}</span><small>${value?t("Включено"):t("Выключено")}</small></span><span class="detail-switch" aria-hidden="true"></span></button>`;
    else body=`<button class="wide detail-command" data-device-control="${esc(c.key)}" ${disabledAttr}><span class="detail-action-icon">${widgetIcon(c.key==='white'?'mdi:white-balance-sunny':'mdi:gesture-tap-button')}</span><span class="detail-action-text">${esc(c.key==='white'?t("Включить белый свет"):c.label)}</span>${widgetIcon('mdi:chevron-right')}</button>`;
    return `<section class="detail-control" data-control-id="${esc(c.key)}">${body}</section>`;
  }
  function extraControl(w,item,hass,config={}){
    const t=(key,values)=>tr(config,hass,key,values);
    const state=hass?.states?.[item.entity],a=state?.attributes||{},domain=item.entity.split('.')[0],label=widgetLabel({entity:item.entity,label:item.label},hass,config),key='extra:'+item.entity;
    if(['number','input_number'].includes(domain)&&a.min!=null&&a.max!=null&&Number.isFinite(Number(a.min))&&Number.isFinite(Number(a.max))&&Number(a.max)>=Number(a.min))return {key,label,kind:'range',min:Number(a.min),max:Number(a.max),step:Math.max(.001,finite(a.step,1)),unit:a.unit_of_measurement||'',value:finite(state?.state,Number(a.min))};
    if(['select','input_select'].includes(domain))return {key,label,kind:'select',options:stringList(a.options),value:state?.state};
    if(['switch','input_boolean'].includes(domain))return {key,label,kind:'toggle',value:state?.state==='on'};
    if(['button','input_button'].includes(domain))return {key,label,kind:'button'};
    return {key,label,kind:'read',value:isValid(state)?state.state+(a.unit_of_measurement?' '+a.unit_of_measurement:''):t("Недоступно")};
  }
  const DEVICE_CHOICE_UI={
    deviceChoiceControl(key){
      const info=this.deviceDetails;if(!info)return null;const w=info.widget;
      const item=detailExtras(w).find(e=>'extra:'+e.entity===key);
      const control=item?extraControl(w,item,this._hass,this.config):selectedDeviceControls(w,this._hass,info.onlyModes,this.config).find(c=>c.key===key);
      return control?.kind==='select'?{control,disabled:item?!extraAvailable(item.entity,this._hass):!isValid(this._hass?.states[w.entity])}:null;
    },
    chooseDeviceOption(key,value){
      const found=this.deviceChoiceControl(key);if(!found||found.disabled||!found.control.options.includes(value))return;
      const quick=this.deviceDetails.onlyModes;this.lastTouch=Date.now();this.applyDeviceControl(key,value);
      if(quick)this.close();else this.dismissDeviceChoice();
    },
    openDeviceChoice(key){
      const found=this.deviceChoiceControl(key);if(!found||found.disabled)return;
      this.deviceChoice={key,returnFocus:[...this.all('[data-choice-open]')].find(b=>b.dataset.choiceOpen===key)};this.lastTouch=Date.now();this.refreshDeviceChoice();
      requestAnimationFrame(()=>{if(this.deviceChoice?.key===key)this.q('[data-choice-picker] [tabindex="0"]')?.focus({preventScroll:true});});
    },
    dismissDeviceChoice(restoreFocus=true){
      const trigger=this.deviceChoice?.returnFocus;this.deviceChoice=null;const picker=this.q('[data-choice-picker]');if(picker)picker.hidden=true;
      const body=this.q('[data-grid-details]'),header=this.q('[data-overlay="grid-details"]>header');if(body)body.inert=false;if(header)header.inert=false;
      if(restoreFocus&&trigger?.isConnected&&!trigger.disabled)trigger.focus({preventScroll:true});
    },
    refreshDeviceChoice(){
      if(!this.deviceChoice)return;const found=this.deviceChoiceControl(this.deviceChoice.key);if(!found){this.dismissDeviceChoice();return;}
      const {control:c,disabled}=found,key=c.key,value=this.deviceDrafts[key]?.value??c.value;
      let picker=this.q('[data-choice-picker]');
      if(!picker){picker=document.createElement('section');picker.className='detail-picker';picker.dataset.choicePicker='';picker.setAttribute('role','dialog');picker.setAttribute('aria-modal','true');picker.setAttribute('aria-labelledby','device-choice-title');this.q('[data-overlay="grid-details"]').append(picker);
        picker.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.hasAttribute('data-choice-cancel')){if(this.deviceDetails?.onlyModes)this.close();else this.dismissDeviceChoice();}else if(b.dataset.choiceKey)this.chooseDeviceOption(b.dataset.choiceKey,b.dataset.choiceValue);});
        picker.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(this.deviceDetails?.onlyModes)this.close();else this.dismissDeviceChoice();return;}const list=[...picker.querySelectorAll('[role=option]:not(:disabled)')],index=list.indexOf(e.target);if(index<0||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?list.length-1:(index+(e.key==='ArrowDown'?1:-1)+list.length)%list.length;list.forEach((b,i)=>b.tabIndex=i===next?0:-1);list[next]?.focus();});
      }
      const selected=c.options.includes(value)?value:c.options[0];
      patchMarkup(picker,`<header><button class="icon" data-choice-cancel aria-label="${esc(this.t('Назад'))}">${widgetIcon('mdi:arrow-left')}</button><strong id="device-choice-title">${esc(c.label)}</strong></header><p class="device-summary">${esc(widgetLabel(this.deviceDetails.widget,this._hass,this.config))}</p><div class="detail-picker-list" role="listbox" aria-label="${esc(c.label)}">${c.options.map(o=>`<button role="option" aria-selected="${o===value}" tabindex="${o===selected?0:-1}" data-choice-key="${esc(key)}" data-choice-value="${esc(o)}" ${disabled?'disabled':''}><span>${esc(['mode','direction'].includes(key)?modeLabel(o,this.config,this._hass):o)}</span><span class="choice-check" aria-hidden="true"></span></button>`).join('')}</div>`);
      picker.hidden=false;this.q('[data-grid-details]').inert=true;this.q('[data-overlay="grid-details"]>header').inert=true;
    }
  };
  const DEVICE_DETAILS_CSS=`
    .screen{--detail-radius:3.3cqi;--detail-line:#78859338}
    .screen[data-design=minimal]{--detail-radius:1.7cqi}
    .screen[data-design=contrast]{--detail-radius:.8cqi;--detail-line:var(--muted)}
    [data-grid-details]{display:block;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;padding:2.5cqi 0 3cqi;width:100%;scrollbar-width:thin;scrollbar-color:var(--muted) transparent}
    .device-summary{font-size:3cqi;color:var(--muted);margin:0 0 2.5cqi;line-height:1.5}
    .detail-control{padding:2.5cqi;background:var(--surface);border:1px solid var(--detail-line);border-radius:var(--detail-radius);margin-bottom:2cqi;font-size:3.3cqi}
    .detail-control:last-child{margin-bottom:0}
    .detail-range{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:2cqi;row-gap:.8cqi;min-width:0}
    .detail-range>span:first-child{font-weight:500;line-height:1.3}
    .detail-range output{display:flex;align-items:baseline;gap:.8cqi;color:var(--text);font-size:4.2cqi;font-weight:600;line-height:1.3;font-variant-numeric:tabular-nums;white-space:nowrap}
    .detail-range output small{font-size:2.7cqi;color:var(--muted);font-weight:400}
    .detail-range input{appearance:none;-webkit-appearance:none;grid-column:1/-1;width:100%;height:11.7cqi;margin:0;padding:0;background:transparent;border:0;border-radius:2cqi;cursor:pointer;touch-action:pan-y;--range-track:linear-gradient(90deg,var(--accent) 0%,var(--accent) var(--range-progress),var(--bg) var(--range-progress),var(--bg) 100%)}
    .detail-range input::-webkit-slider-runnable-track{height:4.2cqi;border-radius:3cqi;background:var(--range-track);box-shadow:inset 0 0 0 1px var(--detail-line)}
    .detail-range input::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:7.1cqi;height:7.1cqi;margin-top:-1.45cqi;border:.6cqi solid var(--surface);border-radius:50%;background:var(--text);box-shadow:0 .4cqi 1.2cqi #0005;box-sizing:border-box}
    .detail-range input::-moz-range-track{height:4.2cqi;border-radius:3cqi;background:var(--range-track);box-shadow:inset 0 0 0 1px var(--detail-line)}
    .detail-range input::-moz-range-thumb{width:7.1cqi;height:7.1cqi;border:.6cqi solid var(--surface);border-radius:50%;background:var(--text);box-shadow:0 .4cqi 1.2cqi #0005;box-sizing:border-box}
    .detail-range input:focus-visible{outline:2px solid var(--accent);outline-offset:0}
    .detail-range input:disabled{opacity:.45;cursor:default}
    .range-ends{grid-column:1/-1;display:flex;justify-content:space-between;color:var(--muted);font-size:2.5cqi;line-height:1.2;margin-top:-1cqi}
    .detail-select{display:flex;flex-direction:column;gap:2cqi;font-weight:500}
    .detail-toggle,.detail-command{display:flex;width:100%;justify-content:flex-start;gap:2.5cqi;min-height:12.5cqi;padding:1.3cqi var(--control-inset,2cqi);box-sizing:border-box;background:transparent;border-radius:2cqi;text-align:left}
    .detail-action-icon{display:flex;align-items:center;justify-content:center;flex-shrink:0;width:9.2cqi;height:9.2cqi;border-radius:2.5cqi;background:var(--bg);color:var(--muted)}
    .detail-action-icon ha-icon{--mdc-icon-size:5cqi}
    .detail-action-text{display:flex;flex:1;min-width:0;flex-direction:column;gap:.7cqi;font-size:3.3cqi;font-weight:500;line-height:1.3}
    .detail-action-text small{font-size:2.7cqi;font-weight:400;color:var(--muted)}
    .detail-switch{flex-shrink:0;width:10cqi;height:5.8cqi;border-radius:4cqi;padding:.6cqi;background:var(--detail-line);box-sizing:border-box}
    .detail-switch:after{content:'';display:block;width:4.6cqi;height:4.6cqi;border-radius:50%;background:var(--text);transition:transform .12s ease}
    .detail-toggle[aria-pressed=true] .detail-switch{background:var(--accent)}
    .detail-toggle[aria-pressed=true] .detail-switch:after{transform:translateX(4.2cqi);background:var(--bg)}
    .detail-toggle[aria-pressed=true] .detail-action-icon{background:var(--active);color:var(--accent)}
    .detail-command>ha-icon{--mdc-icon-size:4.6cqi;color:var(--muted)}
    .detail-read{display:flex;align-items:center;justify-content:space-between;gap:2cqi;min-height:12.5cqi}
    .detail-read span{color:var(--muted)}.detail-read strong{font-size:4.2cqi;white-space:nowrap}
    .detail-color-title{display:flex;align-items:center;justify-content:space-between;margin-bottom:2.5cqi;font-weight:500}
    .detail-color-sample{width:7.1cqi;height:7.1cqi;border-radius:50%;border:.6cqi solid var(--surface);box-shadow:0 0 0 1px var(--detail-line)}
    .color-swatches{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:1.7cqi;margin-bottom:3.3cqi;padding:.5cqi 0}
    .color-swatches button{min-height:0;min-width:0;height:auto;aspect-ratio:1;padding:0;border:.6cqi solid var(--surface);border-radius:50%;background:var(--swatch);box-shadow:0 0 0 1px var(--detail-line)}
    .color-swatches button[aria-pressed=true]{outline:2px solid var(--text);outline-offset:1px}
    .detail-control[data-control-id=color] .detail-range+.detail-range{border-top:1px solid var(--detail-line);margin-top:2.5cqi;padding-top:2.5cqi}
    .detail-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.7cqi}.detail-options[data-choice-count="3"]{grid-template-columns:repeat(3,minmax(0,1fr))}.detail-options[data-choice-count="1"]{grid-template-columns:1fr}.detail-options .detail-option{flex:1 1 calc(50% - 1.7cqi);min-width:0;min-height:11.7cqi;padding:2.3cqi 2.5cqi;background:var(--bg);border-radius:2.4cqi;justify-content:space-between;gap:1.5cqi;font-size:3.2cqi;text-align:left;--button-rest-bg:var(--bg)}
    .detail-option>span:first-child,.detail-select-trigger>span{min-width:0;overflow-wrap:anywhere;line-height:1.35}
    .choice-check{flex-shrink:0;width:4.2cqi;height:4.2cqi;border:1px solid var(--muted);border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:var(--state-accent,var(--accent))}
    .choice-check:after{content:'';width:2.1cqi;height:2.1cqi;background:currentColor;border-radius:50%;opacity:0}
    [aria-pressed=true]>.choice-check,[aria-selected=true]>.choice-check{border-color:currentColor;color:var(--selected-icon,var(--accent))}[aria-pressed=true]>.choice-check:after,[aria-selected=true]>.choice-check:after{opacity:1}
    .detail-select-trigger{display:flex;justify-content:space-between;text-align:left;gap:2cqi;width:100%;min-height:11.7cqi;padding:2.5cqi 3cqi;border-radius:2.4cqi;background:var(--bg);font-size:3.3cqi}.detail-select-trigger ha-icon{--mdc-icon-size:4.6cqi;color:var(--muted)}
    .detail-picker{position:absolute;inset:0;z-index:9;padding:3.3cqi;background:var(--bg);color:var(--text);display:flex;flex-direction:column;gap:2.5cqi}.detail-picker[hidden]{display:none}.detail-picker header{flex-shrink:0;gap:2.5cqi}.detail-picker>.device-summary{margin:0 0 .5cqi}.detail-picker-list{min-height:0;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;display:flex;flex-direction:column;gap:2cqi;padding:1px 1px 2cqi;scrollbar-width:thin;scrollbar-color:var(--muted) transparent}
    .detail-picker-list button{flex-shrink:0;display:flex;justify-content:space-between;gap:3cqi;min-height:12.5cqi;padding:3cqi;border-radius:3cqi;text-align:left;background:var(--surface);font-size:3.5cqi}.detail-picker-list button>span:first-child{min-width:0;overflow-wrap:anywhere;line-height:1.4}
    @media(prefers-reduced-motion:reduce){.detail-switch:after{transition:none}}
  `;
