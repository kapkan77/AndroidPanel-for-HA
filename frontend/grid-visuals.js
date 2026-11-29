  const CONTENT_ALIGNMENTS={left:'По левому краю',center:'По центру',right:'По правому краю'};
  const ACTIVE_STYLES={soft:'Подсветка и рамка',icon:'Только значок',solid:'Заливка акцентом',none:'Без подсветки'};
  function mixHex(foreground,background,amount=.13){
    const rgb=value=>{let hex=value.slice(1);if(hex.length===3)hex=[...hex].map(c=>c+c).join('');return /^[0-9a-f]{6}$/i.test(hex)?hex.match(/../g).map(n=>parseInt(n,16)):null;};
    const a=rgb(foreground),b=rgb(background);return a&&b?'#'+a.map((n,i)=>Math.round(n*amount+b[i]*(1-amount)).toString(16).padStart(2,'0')).join(''):background;
  }
  function onAccent(value){
    let hex=value.slice(1);if(hex.length===3)hex=[...hex].map(c=>c+c).join('');
    if(!/^[0-9a-f]{6}$/i.test(hex))return '#101418';
    const a=hex.match(/../g).map(n=>parseInt(n,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4),l=a[0]*.2126+a[1]*.7152+a[2]*.0722;
    return (l+.05)/(.007+.05)>(1.05)/(l+.05)?'#101418':'#ffffff';
  }
  function readableAccent(accent,background,minimum=3){
    const luminance=value=>{let hex=value.slice(1);if(hex.length===3)hex=[...hex].map(c=>c+c).join('');if(!/^[0-9a-f]{6}$/i.test(hex))return null;const rgb=hex.match(/../g).map(n=>parseInt(n,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
    const base=luminance(background);if(base==null)return accent;
    const contrast=value=>{const l=luminance(value);return l==null?0:(Math.max(l,base)+.05)/(Math.min(l,base)+.05);};
    if(contrast(accent)>=minimum)return accent;const target=contrast('#000000')>contrast('#ffffff')?'#000000':'#ffffff';
    for(let step=1;step<=20;step++){const candidate=mixHex(target,accent,step/20);if(contrast(candidate)>=minimum)return candidate;}return target;
  }
  // An initial fill/text token lets icon-only styles keep each control's idle appearance.
  function visualState(c={},w={}){
    const p=palette(c),style=Object.hasOwn(ACTIVE_STYLES,w.active_style)?w.active_style:Object.hasOwn(ACTIVE_STYLES,c.active_style)?c.active_style:'soft';
    const accent=color(w.active_color,p.accent),soft=color(w.active_background,w.active_color?mixHex(accent,p.surface):p.active),solid=style==='solid',readable=readableAccent(accent,style==='soft'?soft:color(w.background,p.surface));
    return {'--state-accent':readable,'--on-state-accent':onAccent(accent),'--selected-bg':style==='soft'?soft:solid?accent:'initial','--selected-text':solid?onAccent(accent):style==='soft'?readableAccent(color(w.color,p.text),soft,4.5):'initial','--selected-icon':solid?onAccent(accent):style==='none'?color(w.icon_color,p.muted):readable,'--selected-shadow':['soft','solid'].includes(style)?'inset 0 0 0 1px '+(solid?accent:readable):'none','--switch-on':style==='none'?p.muted:accent};
  }
  function widgetVisualStyle(w,c){
    const alignment=Object.hasOwn(CONTENT_ALIGNMENTS,w.content_align)?w.content_align:Object.hasOwn(CONTENT_ALIGNMENTS,c.content_align)?c.content_align:'left';
    return Object.entries({...visualState(c,w),'--content-align':alignment,'--content-justify':{left:'flex-start',center:'center',right:'flex-end'}[alignment],'--content-items':{left:'flex-start',center:'center',right:'flex-end'}[alignment]}).map(([name,value])=>name+':'+value).join(';');
  }
  function applyVisualTheme(el,c,p){
    const radius=c.design==='contrast'?.8:c.design==='minimal'?1.7:2.5;
    for(const [name,value] of Object.entries({...visualState(c),'--on-accent':onAccent(p.accent),'--control-radius':`calc(${radius} * var(--u,1cqi))`,'--control-gap':'calc(1.7 * var(--u,1cqi))','--control-inset':'calc(2 * var(--u,1cqi))'}))el.style.setProperty(name,value);
    el.dataset.pressFeedback=c.press_feedback===false?'none':'soft';
  }
  function applyWidgetVisualTheme(el,w,c){
    const p=palette(c),accent=color(w.active_color,p.accent);
    for(const [name,value] of Object.entries({...visualState(c,{active_style:w.active_style,active_color:w.active_color,active_background:w.active_background}),'--accent':accent,'--on-accent':onAccent(accent)}))el.style.setProperty(name,value);
  }
  const VISUAL_UI_CSS=responsiveCss(`
    .screen button,.canvas .grid-widget button{transition:background-color .14s ease,color .14s ease,box-shadow .14s ease;-webkit-tap-highlight-color:transparent}
    .screen button:focus-visible,.screen input:focus-visible,.canvas .grid-widget button:focus-visible{outline-color:var(--state-accent,var(--accent))}
    .screen[data-press-feedback=soft] button:active:not(:disabled){filter:brightness(.93)}
    .screen[data-press-feedback=none] button:active{filter:none}
    .screen button:is([aria-pressed=true],[aria-selected=true],[aria-checked=true]):not([data-color-hue]),.canvas .grid-widget button:is([aria-pressed=true],[aria-selected=true],[aria-checked=true]){background:var(--selected-bg,var(--button-rest-bg,var(--surface)));color:var(--selected-text,var(--button-rest-color,inherit));box-shadow:var(--selected-shadow);border-color:transparent}
    .screen button:is([aria-pressed=true],[aria-selected=true],[aria-checked=true]):not([data-color-hue]) ha-icon,.canvas .grid-widget button:is([aria-pressed=true],[aria-selected=true],[aria-checked=true]) ha-icon{color:var(--selected-icon)}
    .screen .alarm-mode-list button,.screen .power,.screen .heat{--button-rest-color:var(--muted)}
    .screen .detail-toggle,.screen .detail-command,.grid-widget .gw-fill{--button-rest-bg:transparent}
    .screen .gw-power,.screen .gw-mode,.screen .power,.screen .mode{--button-rest-bg:var(--bg)}
    .screen .detail-toggle[aria-pressed=true] .detail-action-icon{background:var(--selected-bg,var(--bg));color:var(--selected-icon)}
    .screen .detail-toggle[aria-pressed=true] .detail-switch,.grid-widget .gw-lock[aria-checked=true] .gw-toggle{background:var(--switch-on)}
    .screen .detail-toggle[aria-pressed=true] .detail-switch:after,.grid-widget .gw-lock[aria-checked=true] .gw-toggle:after{background:var(--on-state-accent)}
    .screen .alarm-primary,.screen .pin-entry>[data-pin-submit]{background:var(--accent);color:var(--on-accent)}
    .screen .detail-option,.screen .detail-select-trigger,.screen .detail-picker-list button,.screen .alarm-mode-list button,.screen .alarm-primary,.screen .pin-pad button,.screen .pin-entry>[data-pin-submit],.grid-widget button{border-radius:var(--control-radius);gap:var(--control-gap)}
    .grid-widget .gw-content{justify-content:var(--content-justify);text-align:var(--content-align)}
    .grid-widget .gw-fill{justify-content:var(--content-justify);text-align:var(--content-align)}
    .grid-widget .gw-text{text-align:var(--content-align)}
    .grid-widget .gw-device-label{justify-content:var(--content-justify)!important;text-align:var(--content-align)}
    .grid-widget .gw-device-label>span,.grid-widget .gw-security>span,.grid-widget .gw-title{align-items:var(--content-items);text-align:var(--content-align);min-width:0}
    .grid-widget .gw-title>strong,.grid-widget .gw-device-label .gw-name{max-width:100%}
    .grid-widget .gw-leading-icon{display:flex;align-items:center!important;justify-content:center;flex-shrink:0;width:max(9.2cqi,var(--wi));height:100%}
    .grid-widget .gw-mode{min-width:0;max-width:38%;flex-shrink:1}.gw-mode-label{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .grid-widget .gw-security .gw-name{max-width:100%}.grid-widget .gw-security small{line-height:1.35;white-space:normal}
    .grid-widget .gw-lock{justify-content:var(--content-justify)!important}.grid-widget .gw-lock .gw-name{text-align:var(--content-align)}
    .grid-widget .gw-lock .gw-toggle{margin-inline-end:var(--control-inset)}
    .gw-thermostat .gw-content,.gw-sensor .gw-content,.gw-clock .gw-content{align-items:var(--content-items);justify-content:center}
    .gw-sensor .gw-state-value{white-space:normal;overflow-wrap:anywhere;line-height:1.15;max-width:100%}
    .gw-thermostat .gw-adjust{align-self:stretch}.gw-settings .gw-fill,.gw-service_back .gw-fill{justify-content:center}
    .screen .overlay header strong{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
    @media(prefers-reduced-motion:reduce){.screen button,.canvas .grid-widget button{transition:none}}
  `);
