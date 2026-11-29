  const DEVICE_ACTIONS={details:'Открыть параметры',toggle:'Включить / выключить',none:'Ничего не делать'};
  const DETAIL_LABELS={power:'Включение / выключение',brightness:'Яркость',color_temp:'Температура света',color:'Цвет RGB',white:'Белый свет',effect:'Световые эффекты',humidity:'Целевая влажность',mode:'Режим',percentage:'Скорость / мощность',oscillating:'Поворот',direction:'Направление'};
  const EXTRA_DOMAINS=['number','input_number','select','input_select','switch','input_boolean','button','input_button','sensor','binary_sensor'];
  const deviceAction = (w,part) => Object.hasOwn(DEVICE_ACTIONS,w[part+'_action'])?w[part+'_action']:'details';
  const stringList = value => Array.isArray(value)?value.filter(v=>typeof v==='string').slice(0,100):[];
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
      const modes=stringList(a.available_modes);if(modes.length)add('mode','select',{options:modes,value:a.mode||''});
    }
    if(domain==='fan'){
      const features=Number(a.supported_features)||0,has=(flag,attribute)=>(features&flag)!==0||!Object.hasOwn(a,'supported_features')&&Object.hasOwn(a,attribute);
      const modes=stringList(a.preset_modes);if(modes.length)add('mode','select',{options:modes,value:a.preset_mode||''});
      if(has(1,'percentage'))add('percentage','range',{min:0,max:100,step:Math.max(.1,finite(a.percentage_step,1)),value:finite(a.percentage,0),unit:'%'});
      if(has(2,'oscillating'))add('oscillating','toggle',{value:!!a.oscillating});
      if(has(4,'direction'))add('direction','select',{options:['forward','reverse'],value:a.direction||'forward'});
    }
    return out;
  }
  function selectedDeviceControls(w,hass,onlyModes=false,config={}){
    const t=(key,values)=>tr(config,hass,key,values);return deviceCapabilities(w,hass,config).filter(c=>(!onlyModes||c.key==='mode')&&(!Array.isArray(w.details_controls)||w.details_controls.includes(c.key)));}
  const detailExtras = w => Array.isArray(w.details_entities)?w.details_entities.filter(e=>e&&typeof e.entity==='string'&&/^[a-z_]+\.[a-z0-9_]+$/.test(e.entity)&&EXTRA_DOMAINS.includes(e.entity.split('.')[0])).slice(0,8):[];
  const extraAvailable = (id,hass) => ['button','input_button'].includes(id?.split('.')[0])?!!hass?.states?.[id]&&hass.states[id].state!=='unavailable':isValid(hass?.states?.[id]);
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
    else if(c.kind==='select')body=`<label class="detail-select"><span>${esc(c.label)}</span><span class="detail-select-field"><select data-device-control="${esc(c.key)}" data-value="${esc(value||'')}" aria-label="${esc(c.label)}" ${disabledAttr}><option value="" disabled ${value?'':'selected'}>${esc(t("Выберите"))}</option>${c.options.map(o=>`<option value="${esc(o)}" ${o===value?'selected':''}>${esc(['mode','direction'].includes(c.key)?modeLabel(o,config,hass):o)}</option>`).join('')}</select>${widgetIcon('mdi:chevron-down')}</span></label>`;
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
    .detail-select-field{position:relative;display:flex;align-items:center;min-width:0}
    .detail-select select{appearance:none;-webkit-appearance:none;font:inherit;font-weight:400;min-height:11.7cqi;width:100%;color:var(--text);background:var(--bg);border:1px solid var(--detail-line);border-radius:2.5cqi;padding:2cqi 10cqi 2cqi 3cqi;text-overflow:ellipsis;cursor:pointer}
    .detail-select-field>ha-icon{position:absolute;right:3cqi;pointer-events:none;--mdc-icon-size:4.6cqi;color:var(--muted)}
    .detail-toggle,.detail-command{display:flex;width:100%;justify-content:flex-start;gap:2.5cqi;min-height:10cqi;padding:0;background:transparent;border-radius:2cqi;text-align:left}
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
    @media(prefers-reduced-motion:reduce){.detail-switch:after{transition:none}}
  `;
