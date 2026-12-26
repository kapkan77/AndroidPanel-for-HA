/* HA loads this small module once. The stable card and editor hosts only replace
 * their own views, never the Home Assistant page or another dashboard's forms. */
const TAG='hmi-room-panel';
const REGISTER=Symbol.for('hmi_panel.register.v1');
const entry=new URL(import.meta.url);
const valid=v=>typeof v==='string'&&/^\d{1,8}\.\d{1,8}\.\d{1,8}$/.test(v);

async function start(){
  const initial=entry.searchParams.get('v');
  if(!valid(initial)||entry.origin!==location.origin||customElements.get(TAG)||window[REGISTER])return;
  const builds=new Map(),hosts=new Set();
  let active,connection,interval,retry,checking,lastCheck=0,wasOffline=false,attempt=0;

  // A new release has its own element constructors. Re-registering an existing
  // custom element name is forbidden and would keep the older class in memory.
  window[REGISTER]=(Card,Editor)=>{
    const version=Card.version;
    if(!valid(version)||builds.has(version))return;
    const card=TAG+'-v'+version.replaceAll('.','-'),editor=card+'-editor';
    customElements.define(editor,Editor);
    customElements.define(card,Card);
    builds.set(version,{version,card,editor,Card});
  };
  async function load(version){
    if(!builds.has(version)){
      const url=new URL('./hmi-room-card.js',entry);
      url.searchParams.set('v',version);
      // A failed module import is memoized by the browser for the whole tab.
      if(attempt)url.searchParams.set('retry',String(attempt));
      try{await import(url.href);}
      catch(error){attempt++;throw error;}
    }
    const build=builds.get(version);
    if(!build){attempt++;throw Error('Home Panel version mismatch');}
    attempt=0;
    return build;
  }

  function applyUpdates(){
    clearTimeout(retry);
    let waiting=false;
    for(const host of hosts){
      if(host.build===active){
        if(host.editor&&host.view.pendingVersion)host.view.pendingVersion=null;
        continue;
      }
      if(host.view.updateBlocked){
        if(host.editor&&host.view.pendingVersion!==active.version)host.view.pendingVersion=active.version;
        waiting=true;
      }else host.mount(active);
    }
    if(waiting)retry=setTimeout(applyUpdates,1000);
  }

  // This command reads the version active in HA after restart. A file copied
  // to disk before restart is not in itself a signal to update.
  const online=h=>h&&h.connected!==false&&h.connection?.connected!==false;
  async function check(force=false){
    if(checking||!hosts.size||(!force&&Date.now()-lastCheck<30000))return;
    const hass=Array.from(hosts,h=>h.hass).find(h=>online(h)&&typeof h.callWS==='function');
    if(!hass)return;
    const request={};
    checking=request;
    lastCheck=Date.now();
    const timeout=setTimeout(()=>{if(checking===request)checking=null;},30000);
    try{
      const reply=await hass.callWS({type:'hmi_panel/version'});
      if(checking!==request||!valid(reply?.version)||reply.version===active.version)return;
      const next=await load(reply.version);
      if(checking!==request||!hosts.size)return;
      active=next;
      applyUpdates();
    }catch{
      // Offline, still starting, or running an integration without this command.
      // Keep the working UI and retry at the next connection or periodic check.
    }finally{
      clearTimeout(timeout);
      if(checking===request)checking=null;
    }
  }
  function ready(){check(true);}
  function resume(){if(!document.hidden)check();}
  function observe(hass){
    if(!hass||!hosts.size)return;
    const changed=hass.connection!==connection;
    if(changed){
      checking=null;
      connection?.removeEventListener?.('ready',ready);
      connection=hass.connection;
      connection?.addEventListener?.('ready',ready);
    }
    if(!online(hass)){wasOffline=true;checking=null;return;}
    if(wasOffline||changed||!lastCheck){wasOffline=false;ready();}
  }

  class Host extends HTMLElement {
    constructor(editor){
      super();
      this.editor=editor;
      this.attachShadow({mode:'open'});
      this.mount(active);
      if(editor)this.addEventListener('config-changed',e=>{this.config=e.detail.config;});
    }
    mount(build){
      const previous=this.view;
      const view=document.createElement(this.editor?build.editor:build.card);
      if(!this.editor){
        view.preview=this.preview;
        if(previous)view.lastTouch=previous.lastTouch;
      }
      if(this.config)view.setConfig(this.config);
      if(this.hass)view.hass=this.hass;
      if(!this.editor&&previous?.activePage&&previous.activePage!=='main'&&
         view.config?.pages?.some(p=>p.id===previous.activePage&&p.kind==='page')){
        view.activePage=previous.activePage;
        view.renderGrid();
      }
      if(!this.editor&&previous?.clockShown)view.setClock(true);
      const style=document.createElement('style');style.textContent=':host{display:block}';
      this.shadowRoot.replaceChildren(style,view);
      this.view=view;
      this.build=build;
    }
    setConfig(config){this.view.setConfig(config);this.config=config;}
    get hass(){return this._hass;}
    set hass(value){
      this._hass=value;
      this.view.hass=value;
      if(this.isConnected)observe(value);
    }
    connectedCallback(){
      hosts.add(this);
      if(hosts.size===1){
        interval=setInterval(()=>check(),300000);
        document.addEventListener('visibilitychange',resume);
        window.addEventListener('pageshow',resume);
      }
      observe(this.hass);
      if(this.editor)check();
      if(this.build!==active)applyUpdates();
    }
    disconnectedCallback(){
      hosts.delete(this);
      if(hosts.size)return;
      clearInterval(interval);clearTimeout(retry);
      document.removeEventListener('visibilitychange',resume);
      window.removeEventListener('pageshow',resume);
      connection?.removeEventListener?.('ready',ready);
      connection=null;checking=null;lastCheck=0;
    }
  }
  class CardHost extends Host {
    constructor(){super(false);}
    static get version(){return active.version;}
    static getStubConfig(...args){return active.Card.getStubConfig(...args);}
    static getConfigElement(){return document.createElement(TAG+'-editor');}
    getCardSize(){return this.view.getCardSize();}
    get preview(){return !!this._preview;}
    set preview(value){this._preview=!!value;this.view.preview=value;}
  }
  class EditorHost extends Host {
    constructor(){super(true);}
  }

  try{active=await load(initial);}
  catch(error){
    // A cached HA shell can still name an older version after an upgrade.
    // The local module may already have registered the actual one.
    active=builds.values().next().value;
    if(!active){
      try{active=await load(initial);}
      catch(second){delete window[REGISTER];throw second;}
    }
  }
  customElements.define(TAG+'-editor',EditorHost);
  customElements.define(TAG,CardHost);
}

await start();
