  // These flags are HA's AlarmControlPanelEntityFeature values, not an Alarmo-specific API.
  const ALARM_MODES=[
    {action:'alarm_arm_home',feature:1,state:'armed_home',title:'Дома',hint:'Вы дома',icon:'mdi:home-outline'},
    {action:'alarm_arm_away',feature:2,state:'armed_away',title:'Ушёл',hint:'Никого нет дома',icon:'mdi:shield-lock-outline'},
    {action:'alarm_arm_night',feature:4,state:'armed_night',title:'Ночь',hint:'Ночной режим',icon:'mdi:weather-night'},
    {action:'alarm_arm_vacation',feature:32,state:'armed_vacation',title:'Отпуск',hint:'Охрана на время отъезда',icon:'mdi:bag-suitcase-outline'},
    {action:'alarm_arm_custom_bypass',feature:16,state:'armed_custom_bypass',title:'Особый',hint:'Охрана с исключением отдельных зон',icon:'mdi:shield-edit-outline'}
  ];
  const alarmModes=state=>ALARM_MODES.filter(m=>(Number(state?.attributes?.supported_features)||0)&m.feature);
  const alarmCodeRequired=(state,action)=>action==='alarm_disarm'?!!state?.attributes?.code_format:state?.attributes?.code_arm_required===true||!!state?.attributes?.code_format&&state?.attributes?.code_arm_required!==false;
  const alarmTransition=(state,expected)=>expected==='disarmed'?state==='disarming':state==='arming';
  function alarmResponse(promise){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('alarm_response_timeout')),30000);})]).finally(()=>clearTimeout(timer));}
  const ALARM_UI={
    openAlarm(w){
      if(this.preview)return;this.open('security');applyWidgetVisualTheme(this.q('[data-overlay="security"]'),w,this.config);this.securityWidget=w;this.alarmView={widget:w,mode:null};this.alarmMessage='';
      this.q('[data-security-title]').textContent=widgetLabel(w,this._hass,this.config);this.refreshAlarmView();
    },
    refreshAlarmView(){
      if(!this.alarmView||this.q('[data-overlay="security"]')?.hidden)return;
      const w=this.alarmView.widget,state=this._hass?.states[w.entity],valid=isValid(state),modes=alarmModes(state),busy=!!this.alarmRequest;
      const stateChanged=this.alarmView.state!==state?.state,actualMode=modes.find(m=>m.state===state?.state)||modes.find(m=>m.state===this.alarmRequest?.expected);
      if(stateChanged&&actualMode)this.alarmView.mode=actualMode.action;
      if(!modes.some(m=>m.action===this.alarmView.mode))this.alarmView.mode=modes.find(m=>m.state===state?.state)?.action||modes.find(m=>m.state==='armed_away')?.action||modes[0]?.action;
      if(this.alarmView.state!==state?.state&&!busy)this.alarmMessage='';this.alarmView.state=state?.state;
      const transitioning=['arming','disarming','pending','triggered'].includes(state?.state),armed=valid&&state.state!=='disarmed';
      const selected=modes.find(m=>m.action===this.alarmView.mode),same=selected?.state===state?.state;
      const action=armed&&(same||transitioning||!selected)?'alarm_disarm':selected?.action;
      const canCancel=state?.state==='arming'&&busy&&this.alarmRequest.expected!=='disarmed';
      const tone=!valid?'offline':state.state==='triggered'||state.state==='pending'?'danger':transitioning?'waiting':armed?'armed':'idle';
      const status=valid?(ALARM_NAMES[state.state]?this.t(ALARM_NAMES[state.state]):state.state):this.t('Сигнализация недоступна');
      const hint=!valid?this.t('Проверьте связь с Home Assistant'):state.state==='disarmed'?this.t('Выберите режим охраны'):state.state==='arming'?this.t('Можно выйти из дома'):state.state==='pending'||state.state==='triggered'?this.t('Проверьте дом и снимите охрану'):this.t('Управление охраной');
      const symbol=tone==='danger'?'mdi:shield-alert-outline':armed?'mdi:shield-lock-outline':'mdi:shield-off-outline';
      const box=this.q('[data-security-content]');
      patchMarkup(box,`<div class="alarm-view${modes.length>3?' alarm-many-modes':''}"><section class="alarm-status" data-tone="${tone}" role="status"><div class="alarm-emblem">${widgetIcon(symbol)}</div><div><small>${esc(this.t('Состояние охраны'))}</small><strong>${esc(status)}</strong><span>${esc(hint)}</span></div></section><div class="alarm-mode-list" aria-label="${esc(this.t('Режим охраны'))}">${modes.map(m=>`<button data-alarm-mode="${m.action}" aria-pressed="${m.action===this.alarmView.mode}" ${!valid||busy||transitioning?'disabled':''}>${widgetIcon(m.icon)}<strong>${esc(this.t(m.title))}</strong></button>`).join('')}</div><p class="alarm-description">${esc(transitioning?this.t('Дождитесь изменения состояния или снимите охрану'):selected?this.t(selected.hint):this.t('Режимы охраны не включены'))}</p><div class="alarm-bottom"><p data-alarm-message role="status">${esc(this.alarmMessage||'')}</p><button class="alarm-primary" data-alarm-execute="${action||''}" ${!valid||busy&&!canCancel||!action?'disabled':''}>${widgetIcon(action==='alarm_disarm'?'mdi:shield-off-outline':'mdi:shield-check-outline')}<span>${esc(canCancel?this.t('Отменить постановку'):busy?this.t('Ожидание подтверждения…'):action==='alarm_disarm'?this.t('Снять с охраны'):this.t('Включить охрану'))}</span></button><small>${esc(action&&alarmCodeRequired(state,action)?this.t('Потребуется код доступа'):this.t('Код для этого действия не требуется'))}</small></div></div>`);
      box.querySelectorAll('[data-alarm-mode]').forEach(b=>b.onclick=()=>{if(this.alarmRequest)return;this.alarmView.mode=b.dataset.alarmMode;this.alarmMessage='';this.lastTouch=Date.now();this.refreshAlarmView();});
      box.querySelector('[data-alarm-execute]').onclick=e=>this.chooseAlarmAction(e.currentTarget.dataset.alarmExecute);
    },
    chooseAlarmAction(action){
      if(this.preview||!this.alarmView)return;
      const w=this.alarmView.widget,state=this._hass?.states[w.entity];if(!isValid(state)||!Object.hasOwn(ALARM_ACTIONS,action))return;
      if(this.alarmRequest){if(action==='alarm_disarm'&&state.state==='arming'&&this.alarmRequest.expected!=='disarmed')this.alarmRequest=null;else return;}
      if(action!=='alarm_disarm'&&!alarmModes(state).some(m=>m.action===action))return;
      if(alarmCodeRequired(state,action)){this.openKeypad({...w,alarm_action:action},w);return;}
      this.sendAlarmAction(w,action);
    },
    openKeypad(w,returnTo=null){
      if(this.preview)return;this.open('security');applyWidgetVisualTheme(this.q('[data-overlay="security"]'),w,this.config);this.securityWidget=w;this.alarmReturn=returnTo;
      this.q('[data-security-title]').textContent=widgetLabel(w,this._hass,this.config);
      const textCode=this._hass?.states[w.entity]?.attributes?.code_format==='text';
      const action=Object.hasOwn(ALARM_ACTIONS,w.alarm_action)?w.alarm_action:'alarm_disarm',box=this.q('[data-security-content]');
      box.innerHTML=`<div class="pin-entry alarm-pin"><div class="pin-heading"><span>${widgetIcon('mdi:lock-outline')}</span><div><strong>${esc(this.t('Код доступа'))}</strong><small>${esc(w.entity?.startsWith('alarm_control_panel.')?this.t(ALARM_ACTIONS[action].title):this.t('Подтвердите действие'))}</small></div></div><input type="password" ${textCode?'inputmode="text"':'readonly inputmode="none"'} maxlength="${textCode?64:12}" autocomplete="off" aria-label="${esc(this.t('Код'))}" placeholder="${esc(this.t('Введите код'))}"><p data-pin-status role="status">${esc(this.t(w.entity?.startsWith('script.')?'Код проверяет сценарий HA':'Код проверяет сигнализация'))}</p><div class="pin-pad">${['1','2','3','4','5','6','7','8','9','C','0','⌫'].map(d=>`<button data-digit="${d}" aria-label="${esc(d==='C'?this.t('Очистить'):d==='⌫'?this.t('Удалить цифру'):d)}">${d==='C'?this.t('Сброс'):d}</button>`).join('')}</div><button class="wide" data-pin-submit>${esc(w.entity?.startsWith('alarm_control_panel.')?this.t(ALARM_ACTIONS[action].title):this.t('Подтвердить'))}</button></div>`;
      const input=box.querySelector('input'),status=box.querySelector('[data-pin-status]');
      const digit=d=>{if(input.disabled)return;input.value=d==='C'?'':d==='⌫'?input.value.slice(0,-1):(input.value+d).slice(0,textCode?64:12);status.textContent=this.t(w.entity?.startsWith('script.')?'Код проверяет сценарий HA':'Код проверяет сигнализация');delete status.dataset.valid;this.lastTouch=Date.now();this.refreshKeypadControls();};
      input.oninput=()=>{if(!textCode)input.value=input.value.replace(/\D/g,'').slice(0,12);this.lastTouch=Date.now();this.refreshKeypadControls();};
      box.querySelectorAll('[data-digit]').forEach(b=>b.onclick=()=>digit(b.dataset.digit));
      box.querySelector('[data-pin-submit]').onclick=()=>this.submitPin(w);
      input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();this.submitPin(w);}else if(!textCode&&/^\d$/.test(e.key)){e.preventDefault();digit(e.key);}else if(!textCode&&['Backspace','Delete'].includes(e.key)){e.preventDefault();digit(e.key==='Delete'?'C':'⌫');}};
      this.pinTouched=Date.now();this.refreshKeypadControls();
    },
    refreshKeypadControls(){
      const box=this.q('.pin-entry'),input=box?.querySelector('input'),submit=box?.querySelector('[data-pin-submit]');if(!input||!submit)return;
      submit.dataset.readyLabel=submit.dataset.readyLabel||submit.textContent;submit.disabled=input.disabled||!input.value.length;submit.textContent=input.disabled?this.t('Проверка…'):submit.dataset.readyLabel;
      box.setAttribute('aria-busy',String(input.disabled));box.querySelectorAll('[data-digit]').forEach(b=>b.disabled=input.disabled);
    },
    async submitPin(w){
      if(!this.online||this.preview)return;const box=this.q('[data-security-content]'),input=box.querySelector('input'),status=box.querySelector('[data-pin-status]');if(!input||input.disabled)return;
      delete status.dataset.valid;
      if(!/^(script|alarm_control_panel)\.[a-z0-9_]+$/.test(w.entity||'')){status.textContent=this.t('Выберите сигнализацию или сценарий в конструкторе');return;}
      const textCode=this._hass?.states[w.entity]?.attributes?.code_format==='text';
      if(textCode?!input.value||input.value.length>64:!/^\d{1,12}$/.test(input.value)){status.textContent=this.t(textCode?'Введите код':'Введите цифровой код');return;}
      const code=input.value;input.value='';input.disabled=true;this.refreshKeypadControls();
      if(w.entity.startsWith('alarm_control_panel.')){await this.sendAlarmAction(w,Object.hasOwn(ALARM_ACTIONS,w.alarm_action)?w.alarm_action:'alarm_disarm',code);return;}
      const token=this.securityToken;status.textContent=this.t('Проверка…');
      try{const result=await alarmResponse(this._hass.callWS({type:'call_service',domain:'script',service:w.entity.split('.')[1],service_data:{code},return_response:true}));if(token!==this.securityToken)return;const valid=result?.response?.valid;if(typeof valid!=='boolean')throw new Error('response_format');status.textContent=this.t(valid?'Код принят':'Неверный код');status.dataset.valid=String(valid);}
      catch(e){if(token===this.securityToken)status.textContent=this.t(e.message==='response_format'?'Сценарий должен вернуть valid: true или valid: false':e.message==='alarm_response_timeout'?'Ответ не получен. Проверьте результат в HA.':'Не удалось проверить код или выполнить команду');}
      finally{if(token===this.securityToken){input.disabled=false;this.refreshKeypadControls();}}
    },
    async sendAlarmAction(w,action,code){
      if(!this.online||this.preview||this.alarmRequest||!Object.hasOwn(ALARM_ACTIONS,action))return;
      const state=this._hass?.states[w.entity],status=this.q('[data-pin-status]'),input=this.q('.pin-entry input');
      const message=text=>{this.alarmMessage=text;if(status)status.textContent=text;this.refreshAlarmView();};
      if(!isValid(state)){message(this.t('Сигнализация недоступна'));if(input)input.disabled=false;this.refreshKeypadControls();return;}
      if(state.state===ALARM_ACTIONS[action].state){message(this.t(ALARM_NAMES[state.state]));if(input)input.disabled=false;this.refreshKeypadControls();return;}
      if(action!=='alarm_disarm'&&!alarmModes(state).some(m=>m.action===action)){message(this.t('Этот режим не поддерживается сигнализацией'));if(input)input.disabled=false;this.refreshKeypadControls();return;}
      const token=this.securityToken,request={entity:w.entity,expected:ALARM_ACTIONS[action].state,deadline:Date.now()+30000,token,transition:false};this.alarmRequest=request;
      if(input)input.disabled=true;this.refreshKeypadControls();message(this.t('Ожидание состояния сигнализации…'));
      try{await this._hass.callService('alarm_control_panel',action,{entity_id:w.entity,...(code===undefined?{}:{code})});if(token===this.securityToken&&this.alarmRequest===request)this.refreshAlarmStatus();}
      catch(_){if(token!==this.securityToken||this.alarmRequest!==request)return;this.alarmRequest=null;if(input)input.disabled=false;this.refreshKeypadControls();message(this.t('Команда не выполнена. Проверьте код и доступ.'));}
    },
    refreshAlarmStatus(){
      const r=this.alarmRequest;if(!r||r.token!==this.securityToken)return;
      const status=this.q('[data-pin-status]'),input=this.q('.pin-entry input'),state=this._hass?.states[r.entity]?.state;
      let text,valid=false;
      if(state===r.expected){text=this.t(ALARM_NAMES[state]);valid=true;}
      else if(alarmTransition(state,r.expected)){r.transition=true;r.deadline=Date.now()+30000;this.lastTouch=Date.now();text=this.t(ALARM_NAMES[state]);}
      else if(['unknown','unavailable'].includes(state)||!state){text=this.t('Сигнализация недоступна');}
      else if(r.transition){text=this.t('Операция прервана. Проверьте состояние в HA.');}
      else if(Date.now()>r.deadline){text=this.t('Нет подтверждения. Проверьте код и состояние в HA.');}
      if(!text)return;
      this.alarmMessage=text;if(status){status.textContent=text;if(valid)status.dataset.valid='true';else delete status.dataset.valid;}
      if(!alarmTransition(state,r.expected)){this.alarmRequest=null;if(input)input.disabled=false;}
      this.refreshKeypadControls();this.refreshAlarmView();
    }
  };
  const ALARM_UI_CSS=`
    .security-overlay [data-security-content]{overflow:auto}.alarm-view{min-height:100%;display:flex;flex-direction:column;gap:2.5cqi;padding-top:1cqi}.alarm-status{display:flex;align-items:center;gap:3.5cqi;padding:4cqi 2.5cqi;flex:1;min-height:27cqi}.alarm-emblem{width:15cqi;height:15cqi;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:var(--surface);color:var(--muted)}.alarm-emblem ha-icon{--mdc-icon-size:8cqi}.alarm-status>div:last-child{min-width:0;display:flex;flex-direction:column;gap:1.6cqi}.alarm-status small{font-size:2.6cqi;letter-spacing:.035em}.alarm-status strong{font-size:5.4cqi;line-height:1.15;font-weight:600}.alarm-status span{font-size:3.1cqi;color:var(--muted);line-height:1.4}.alarm-status[data-tone=idle] .alarm-emblem{background:var(--surface);color:var(--text)}.alarm-status[data-tone=armed] .alarm-emblem{background:var(--active);color:var(--accent)}.alarm-status[data-tone=waiting] .alarm-emblem{background:var(--active);color:var(--accent)}.alarm-status[data-tone=danger] .alarm-emblem{background:#5d2028;color:#ffc2c5}
    .alarm-mode-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2cqi}.alarm-mode-list button{min-width:0;min-height:18cqi;flex-direction:column;gap:1.7cqi;border:1px solid transparent;padding:2.5cqi 1cqi;background:var(--surface);color:var(--muted);border-radius:3cqi}.alarm-mode-list button ha-icon{--mdc-icon-size:6cqi}.alarm-mode-list button strong{font-size:3.6cqi;font-weight:500}.alarm-mode-list button[aria-pressed=true]{border-color:var(--accent);color:var(--accent);background:var(--active)}.alarm-description{font-size:3cqi;line-height:1.4;margin:0;color:var(--muted);text-align:center;min-height:4.2cqi}.alarm-bottom{display:flex;flex-direction:column;gap:1.8cqi;margin-top:auto;padding-bottom:.5cqi;text-align:center}.alarm-bottom p{margin:0;min-height:4cqi;font-size:2.9cqi;line-height:1.3;color:var(--muted)}.alarm-primary{width:100%;min-height:12cqi;padding:2cqi 3cqi;font-size:4cqi;font-weight:600;background:var(--accent);color:var(--bg)}.alarm-primary ha-icon{--mdc-icon-size:5cqi}.alarm-bottom>small{font-size:2.6cqi}
    .pin-entry.alarm-pin{padding:1.5cqi 1cqi .5cqi;gap:1.8cqi;height:100%;min-height:75cqi}.pin-heading{display:flex;align-items:center;gap:2.5cqi;width:100%;margin-bottom:1cqi}.pin-heading>span{display:flex;align-items:center;justify-content:center;width:10cqi;height:10cqi;background:var(--surface);border-radius:2.5cqi;color:var(--accent);flex-shrink:0}.pin-heading>span ha-icon{--mdc-icon-size:5.5cqi}.pin-heading>div{display:flex;flex-direction:column;gap:1cqi}.pin-heading strong{font-size:4.6cqi;font-weight:600}.pin-heading small{font-size:2.8cqi}.alarm-pin input{width:100%;height:11.2cqi;padding:1.5cqi 3cqi;font-size:5.4cqi;border:1px solid var(--muted);border-radius:2.8cqi;background:var(--surface);color:var(--text);flex-shrink:0}.alarm-pin input::placeholder{letter-spacing:0;font-size:3.5cqi;color:var(--muted)}.alarm-pin p{font-size:2.8cqi;min-height:3.6cqi;line-height:1.3;text-align:center}.alarm-pin .pin-pad{gap:1.6cqi;min-height:36cqi}.alarm-pin .pin-pad button{min-height:8.7cqi;font-size:5cqi;border-radius:2.5cqi}.alarm-pin .pin-pad [data-digit=C]{font-size:2.9cqi;color:var(--muted)}.alarm-pin .pin-pad [data-digit="⌫"]{color:var(--muted)}.alarm-pin>[data-pin-submit]{min-height:10.8cqi;font-size:3.8cqi;border-radius:2.8cqi;flex-shrink:0}.alarm-pin:has(input[inputmode=text]) .pin-pad{display:none}
    .pin-entry.alarm-pin{min-height:0;gap:1.3cqi;padding:.5cqi 1cqi}.pin-heading{margin-bottom:.5cqi}.pin-heading>span{width:8cqi;height:8cqi}.pin-heading strong{font-size:4.2cqi}.alarm-pin input{height:10cqi}.alarm-pin p{min-height:3cqi}.alarm-pin .pin-pad{min-height:0;grid-template-rows:repeat(4,minmax(0,1fr))}.alarm-pin .pin-pad button{min-height:0}.alarm-pin>[data-pin-submit]{min-height:10cqi}
    .alarm-many-modes{gap:1.7cqi}.alarm-many-modes .alarm-status{min-height:18cqi;padding:1.6cqi 2.5cqi}.alarm-many-modes .alarm-status strong{font-size:4.8cqi}.alarm-many-modes .alarm-mode-list button{min-height:12.5cqi;padding:1.2cqi;gap:.8cqi}.alarm-many-modes .alarm-mode-list button ha-icon{--mdc-icon-size:4.8cqi}.alarm-many-modes .alarm-mode-list button strong{font-size:3.1cqi}
  `;
