  // A range includes its lower bound. Only the first range extends to -infinity.
  const THRESHOLD_TARGETS={value:'Значение',icon:'Значок',background:'Фон',border:'Рамка'};
  const THRESHOLD_COLORS=['#61d6a1','#f5c659','#ff8078','#7fb9fa','#c7a2ff','#64d8de'];
  function thresholdNumber(value){
    if(typeof value==='number')return Number.isFinite(value)?value:null;
    if(typeof value!=='string')return null;
    const raw=value.trim().replace(',','.');
    if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw))return null;
    const n=Number(raw);return Number.isFinite(n)?n:null;
  }
  function validThresholds(options){
    const ranges=options?.ranges,targets=options?.targets;
    return Array.isArray(targets)&&targets.some(k=>Object.hasOwn(THRESHOLD_TARGETS,k))&&
      Array.isArray(ranges)&&ranges.length>=2&&ranges.every((r,i)=>
        typeof r?.color==='string'&&/^#[a-f\d]{6}$/i.test(r.color)&&
        (i===0?r.from===null:Number.isFinite(r.from)&&(i===1||r.from>ranges[i-1].from))&&
        (r.label==null||typeof r.label==='string'));
  }
  function defaultThresholds(w,state,config){
    const a=state?.attributes||{},unit=w.unit||a.unit_of_measurement||'',n=thresholdNumber(state?.state);
    const co2=a.device_class==='carbon_dioxide'||/co[2₂]/i.test([w.label,w.entity,a.friendly_name].join(' '));
    let bounds=[50,80];
    if(co2&&/^ppm$/i.test(unit))bounds=[800,1200];
    else if(unit!=='%'&&n!=null&&n!==0){
      const size=10**Math.floor(Math.log10(Math.abs(n)));
      const start=Math.floor(n/size)*size;
      const pair=[start,start+size].map(v=>Number(v.toPrecision(10)));
      if(pair.every(Number.isFinite)&&pair[0]<pair[1])bounds=pair;
    }
    const colors=config.theme==='light'?['#14815a','#a46c00','#c5363a']:THRESHOLD_COLORS;
    return {enabled:true,targets:['value'],ranges:[null,...bounds].map((from,i)=>({from,color:colors[i],label:''}))};
  }
  function rangeIndex(ranges,n){
    let i=0;
    while(i+1<ranges.length&&n>=ranges[i+1].from)i++;
    return i;
  }
  function indicatorThreshold(w,n){
    const options=w.thresholds;
    if(options?.enabled!==true||!Number.isFinite(n)||!validThresholds(options))return null;
    const {ranges,targets}=options,index=rangeIndex(ranges,n),r=ranges[index];
    const background=targets.includes('background')?mixHex(r.color,w.background,.18):w.background;
    const ink=readableAccent(r.color,background,3);
    const styles=[
      '--range-color:'+ink,'--range-label:'+readableAccent(r.color,background,4.5),
      targets.includes('background')?'--wb:'+background:'',
      targets.includes('value')?'--range-value:'+ink:'',
      targets.includes('icon')?'--wic:'+ink:'',
      targets.includes('border')?'--range-border:'+r.color:''
    ].filter(Boolean);
    return {index,style:styles.join(';'),dot:targets.includes('icon')&&!w.icon,label:r.label?.trim()||''};
  }
  const THRESHOLD_CSS=responsiveCss(`
    .gw-sensor[data-range] .gw-content{border-radius:inherit;box-shadow:inset 0 0 0 max(1px,.35cqi) var(--range-border,transparent)}
    .gw-sensor[data-range] .gw-value{color:var(--range-value,var(--wc))}
    .gw-sensor[data-range] .gw-value em{color:var(--range-value,var(--muted))}
    .gw-sensor[data-range] small{min-width:0;max-width:100%}
    .gw-sensor .range-dot{width:1.75cqi;height:1.75cqi;border-radius:50%;background:var(--range-color);flex:none}
    .gw-sensor .range-heading{width:100%;line-height:1.18}
    .gw-sensor .range-heading ha-icon{--mdc-icon-size:min(var(--wi),var(--range-icon-limit))}
    .gw-sensor .range-name,.gw-sensor .range-caption{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .gw-sensor .range-caption{margin-inline-start:auto;flex:none;max-width:55%;font-size:min(var(--wl),2.45cqi);color:var(--range-label);font-weight:600}
  `);
  function rangeTitle(icon,label,band){
    const lead=band?.dot?'<span class="range-dot" aria-hidden="true"></span>':icon;
    if(!band?.label)return `<small>${lead}${esc(label)}</small>`;
    return `<small class="range-heading" title="${esc(label+' · '+band.label)}">${lead}<span class="range-name">${esc(label)}</span><span class="range-caption">${esc(band.label)}</span></small>`;
  }

  // A test value lives on the editor instance, outside the layout and its history.
  function thresholdInspector(editor,section,w){
    const t=(key,values)=>esc(editor.t(key,values));
    const q=s=>section.querySelector(s),all=s=>section.querySelectorAll(s);
    const state=()=>editor._hass?.states?.[w.entity];
    const sample=()=>editor.thresholdTest?.widget===w?editor.thresholdTest.value:null;
    const live=()=>thresholdNumber(state()?.state);
    const unit=()=>w.unit||state()?.attributes?.unit_of_measurement||'';
    const options=w.thresholds,enabled=options?.enabled===true,valid=validThresholds(options);
    const targetInput=(key,label)=>`<label class="range-target"><input type="checkbox" data-range-target="${key}" ${options.targets.includes(key)?'checked':''}>${t(label)}</label>`;
    const render=()=>thresholdInspector(editor,section,w);
    function change(next,rebuild=true){
      if(JSON.stringify(w.thresholds)===JSON.stringify(next))return;
      editor.remember(null,editor.t('Изменить цветовые пороги'));
      w.thresholds=next;
      if(rebuild)render();
      editor.renderCanvas();editor.renderHistory();
    }
    function edit(fn,rebuild=true){
      const next=clone(w.thresholds);fn(next);change(next,rebuild);
    }
    function resetTest(){editor.thresholdTest=null;editor.renderCanvas();}
    const showNumber=v=>String(v).replace('.',languageFor(editor.draft,editor._hass)==='ru'?',':'.');
    section.innerHTML=`<label class="range-enable"><input type="checkbox" data-range-enable ${enabled?'checked':''}>${t('Цветовые пороги')}<span data-range-unit>${esc(unit())}</span></label>`;
    q('[data-range-enable]').onchange=e=>{
      editor.thresholdTest=null;
      change({...valid?options:defaultThresholds(w,state(),editor.draft),enabled:e.target.checked});
    };
    editor.syncThresholds=null;
    if(!enabled)return;
    if(!valid){
      section.insertAdjacentHTML('beforeend',`<p class="hint">${t('Проверьте границы и цвета в макете.')}</p><button data-range-reset>${t('Задать заново')}</button>`);
      q('[data-range-reset]').onclick=()=>change(defaultThresholds(w,state(),editor.draft));
      return;
    }
    const row=(r,i)=>`<div class="range-row">
      <input type="color" data-range-color="${i}" value="${r.color}" aria-label="${t('Цвет диапазона {0}',{0:i+1})}">
      ${i===0?`<span class="range-first" data-range-first></span>`:
        `<label class="range-from">${t('От')}<input type="text" inputmode="decimal" data-range-from="${i}" aria-label="${t('Начало диапазона {0}',{0:i+1})}" value="${showNumber(r.from)}"></label>`}
      <input type="text" data-range-label="${i}" placeholder="${t('Подпись')}" aria-label="${t('Подпись диапазона {0}',{0:i+1})}" value="${esc(r.label||'')}">
      <button data-range-remove="${i}" aria-label="${t('Удалить диапазон {0}',{0:i+1})}" title="${t('Удалить диапазон {0}',{0:i+1})}" ${options.ranges.length<=2?'disabled':''}>×</button>
    </div>`;
    section.insertAdjacentHTML('beforeend',`
      <div class="range-targets">${Object.entries(THRESHOLD_TARGETS).map(([k,v])=>targetInput(k,v)).join('')}</div>
      <p class="range-note" data-range-note></p>
      <div class="range-rows">${options.ranges.map(row).join('')}</div>
      <div class="range-error" role="alert" hidden></div>
      <button data-range-add>${t('+ Диапазон')}</button>
      <p class="range-hint">${t('«От» включает границу. Сравнение идёт до округления. Подпись необязательна.')}</p>
      <div class="range-preview">
        <div><strong>${t('Предпросмотр')}</strong><button data-range-live>${t('К данным HA')}</button></div>
        <div class="range-slider"><input type="range" step="any" data-range-slider aria-label="${t('Пробное значение')}">
          <input type="text" inputmode="decimal" data-range-exact aria-label="${t('Точное пробное значение')}"></div>
        <output data-range-readout aria-live="polite"></output>
      </div>`);
    function validate(){
      const froms=[...all('[data-range-from]')],values=froms.map(f=>thresholdNumber(f.value));
      let bad=false;
      froms.forEach((f,i)=>{
        const error=values[i]==null||i>0&&values[i]<=values[i-1];
        f.setAttribute('aria-invalid',String(error));bad||=error;
      });
      const msg=q('.range-error');
      msg.hidden=!bad;msg.textContent=bad?editor.t('Введите числа по возрастанию без повторов.'):'';
      q('[data-range-add]').disabled=bad;
      return bad?null:values;
    }
    for(const input of all('[data-range-target]'))input.onchange=()=>{
      const targets=[...all('[data-range-target]:checked')].map(e=>e.dataset.rangeTarget);
      if(!targets.length){input.checked=true;return;}
      edit(v=>v.targets=targets,false);
    };
    for(const field of all('[data-range-from]')){
      field.oninput=validate;
      field.onchange=()=>{
        const values=validate();if(!values)return;
        edit(v=>values.forEach((n,i)=>v.ranges[i+1].from=n),false);
      };
    }
    for(const el of all('[data-range-color]'))el.onchange=()=>edit(v=>v.ranges[el.dataset.rangeColor].color=el.value,false);
    for(const el of all('[data-range-label]'))el.onchange=()=>edit(v=>v.ranges[el.dataset.rangeLabel].label=el.value,false);
    for(const button of all('[data-range-remove]'))button.onclick=()=>{
      if(w.thresholds.ranges.length>2)edit(v=>{v.ranges.splice(Number(button.dataset.rangeRemove),1);v.ranges[0].from=null;});
    };
    q('[data-range-add]').onclick=()=>{
      if(!validate())return;
      const ranges=w.thresholds.ranges,last=ranges.at(-1).from;
      const from=Number((last+(ranges.length>2?last-ranges.at(-2).from:Math.abs(last)*.5||1)).toPrecision(12));
      if(!Number.isFinite(from)||from<=last)return;
      edit(v=>v.ranges.push({from,color:THRESHOLD_COLORS[ranges.length%THRESHOLD_COLORS.length],label:''}));
      const input=q('[data-range-from="'+ranges.length+'"]');input.focus();input.select();
    };
    const slider=q('[data-range-slider]'),exact=q('[data-range-exact]');
    const test=n=>{editor.thresholdTest={widget:w,value:n};editor.renderCanvas();};
    slider.oninput=()=>test(Number(Number(slider.value).toPrecision(10)));
    exact.oninput=()=>{const n=thresholdNumber(exact.value);if(n!=null)test(n);};
    exact.onblur=()=>{editor.syncThresholds?.();};
    q('[data-range-live]').onclick=resetTest;
    editor.syncThresholds=()=>{
      if(!section.isConnected||editor.widget!==w)return;
      const {ranges,targets}=w.thresholds,lower=ranges[1].from,upper=ranges.at(-1).from;
      const span=(upper-lower)/(ranges.length-2)||Math.abs(lower)*.25||1;
      const current=sample()??live(),lo=Math.min(lower-span,current??lower),hi=Math.max(upper+span,current??upper);
      const chosen=current==null?-1:rangeIndex(ranges,current);
      const caption=chosen>=0?ranges[chosen].label:'';
      q('[data-range-unit]').textContent=unit();
      q('[data-range-first]').textContent=editor.t('До {0}',{0:showNumber(lower)});
      const note=q('[data-range-note]');
      note.textContent=live()==null?editor.t('Для окраски нужны числовые данные. Для проверки используйте ползунок.'):
        targets.includes('icon')&&!w.icon?editor.t('Если значок не задан, появится цветная точка.'):
        targets.includes('background')?editor.t('Цвет фона смешивается с основным фоном показателя.'):'';
      note.hidden=!note.textContent;
      for(const field of all('[data-range-target]'))field.disabled=field.checked&&targets.length===1;
      for(const [i,el] of [...all('.range-row')].entries())el.classList.toggle('is-current',i===chosen);
      if(!slider.matches(':active')){slider.min=lo;slider.max=hi;}
      slider.value=current??lower;
      const accent=chosen>=0?ranges[chosen].color:'#a2adb6';
      slider.style.accentColor=accent;
      if(editor.shadowRoot.activeElement!==exact)exact.value=current==null?'':showNumber(current);
      q('[data-range-live]').disabled=sample()==null;
      const readout=q('[data-range-readout]');
      readout.style.setProperty('--swatch',accent);
      readout.textContent=[sample()!=null?editor.t('Тест'):editor.t('Данные HA'),current==null?'—':(showNumber(current)+' '+unit()).trim(),caption].filter(Boolean).join(' · ');
    };
    editor.syncThresholds();
  }

  const THRESHOLD_EDITOR_CSS=`
    .thresholds{border:1px solid #425366;border-radius:12px;padding:12px;margin:12px 0;background:#151e29;color:#e5edf5}
    .thresholds [hidden]{display:none!important}
    .thresholds .range-enable,.thresholds .range-target{display:flex;gap:8px;align-items:center;cursor:pointer}
    .range-enable{font-size:15px;font-weight:600;min-height:22px}
    .range-enable span{margin-left:auto;font-size:12px;color:#c0cfdd;font-weight:400;max-width:38%;overflow-wrap:anywhere}
    .thresholds input[type=checkbox]{width:16px;height:16px;margin:0;accent-color:#f4b679}
    .thresholds input:focus-visible,.thresholds button:focus-visible{outline:2px solid #efb26d;outline-offset:1px}
    .range-targets{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:12px 0}
    .range-target{background:#202c39;border-radius:7px;min-height:33px;padding:5px 8px;font-size:13px}
    .range-target:has(:checked){background:#354151;color:white}
    .range-target input:disabled{opacity:1}
    .range-row{display:grid;grid-template-columns:33px minmax(78px,1fr) minmax(52px,1.1fr) 26px;gap:5px;align-items:center;margin:3px -4px;padding:4px;border-radius:8px}
    .range-row.is-current{background:#304155;box-shadow:inset 0 0 0 1px #526579}
    .thresholds input[type=text],.thresholds input[type=color]{width:100%;height:34px;background:#0e161f;border:1px solid #46596f;color:#f8fbff;font-size:13px;padding:5px 6px;min-width:0;border-radius:6px}
    .thresholds input[type=color]{padding:2px;cursor:pointer}
    .thresholds input[type=color]::-webkit-color-swatch-wrapper{padding:1px}
    .thresholds input[type=color]::-webkit-color-swatch{border:0;border-radius:4px}
    .range-first,.range-from{display:flex;align-items:center;gap:5px;font-size:13px;color:#cedbe7;white-space:nowrap;overflow:hidden}
    .thresholds [aria-invalid=true]{border-color:#ff9187!important}
    .range-error{color:#ffaaa2;font-size:13px;margin:7px 0}
    .thresholds button{font-size:13px;min-height:30px}
    .thresholds [data-range-remove]{background:none;border:none;padding:0;color:#cbdaeb;font-size:20px}
    .thresholds [data-range-remove]:hover:not(:disabled){background:#5e2c32;color:#ffe4e4}
    .thresholds [data-range-add]{width:100%;padding:6px;margin-top:3px}
    .range-hint,.range-note{font-size:12px;color:#bdcddd;line-height:1.45;margin:8px 0}
    .range-preview{padding-top:8px;border-top:1px solid #39495b;font-size:13px}
    .range-preview>div{display:flex;align-items:center;justify-content:space-between;gap:10px}
    .thresholds [data-range-live]{padding:3px 8px;font-size:12px}
    .range-slider{margin:8px 0}
    .range-slider input[type=range]{width:100%;min-width:0;height:26px;margin:0;cursor:pointer}
    .range-slider input[type=text]{flex:0 0 82px;text-align:center}
    .range-preview output{display:flex;gap:7px;align-items:center;min-height:16px;color:#d4dfeb;overflow-wrap:anywhere;font-size:13px}
    .range-preview output:before{content:'';flex:none;width:9px;height:9px;border-radius:50%;background:var(--swatch)}
  `;
