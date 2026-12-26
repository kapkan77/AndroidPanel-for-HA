if(!customElements.get('ha-icon')){
customElements.define('ha-icon',class extends HTMLElement{
  static get observedAttributes(){return ['icon'];}
  connectedCallback(){this.renderIcon();}
  attributeChangedCallback(){if(this.isConnected)this.renderIcon();}
  renderIcon(){const name=this.getAttribute('icon')||'';let paths='M12 3v18M3 12h18';
    if(name.includes('minus'))paths='M5 12h14';
    else if(name.includes('power'))paths='M12 2v10M5 5a9 9 0 1 0 14 0';
    else if(name.includes('cog'))paths='M9 3h6l1 4 4 1v6l-4 1-1 4H9l-1-4-4-1V8l4-1z M15 11a3 3 0 1 0-6 0 3 3 0 0 0 6 0';
    else if(name.includes('arrow-left'))paths='M20 12H4m6-6-6 6 6 6';
    else if(name.includes('exit-to-app'))paths='M12 3H4v18h8 M9 12h12 M16 7l5 5-5 5';
    else if(name.startsWith('mdi:home'))paths='m3 11 9-8 9 8 M5 10v11h5v-7h4v7h5V10';
    else if(name.includes('bag-suitcase'))paths='M4 7h16v14H4z M9 7V3h6v4 M8 8v12M16 8v12';
    else if(name.includes('weather-night'))paths='M21 12.8A9 9 0 0 1 11.2 3 9 9 0 1 0 21 12.8Z';
    else if(name.startsWith('mdi:lock'))paths='M6 10h12v11H6z M8 10V6a4 4 0 0 1 8 0v4 M12 14v3';
    else if(name.includes('security')||name.includes('shield'))paths='m12 2 8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5z M12 3v17';
    else if(name.includes('chevron'))paths='m6 9 6 6 6-6';
    else if(name.includes('lamp'))paths='M7 3h10l3 11H4z M12 14v6M7 21h10';
    else if(name.includes('humidifier'))paths='M5 8h14v13H5z M8 11h2m2-8c-2-2 2-3 0-5M7 6c-2-2 2-3 0-5M17 6c-2-2 2-3 0-5';
    else if(name.includes('air-conditioner')||name.includes('fan')||name.includes('hvac'))paths='M12 12a2 2 0 1 1 0 .1 M11 10C3 8 7 1 12 3q2 1 0 7 M14 12c5-7 11 0 6 4q-3 1-6-3 M11 14c3 9-6 10-7 4q0-3 6-5';
    else if(name.includes('window'))paths='M4 3h16v18H4z M12 3v18M4 12h16';
    else if(name.includes('clock'))paths='M12 8v5h4 M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0';
    else if(name.includes('fire'))paths='M12 2c4 6 8 8 8 13a8 8 0 0 1-16 0c0-3 2-5 4-7 0 4 2 5 3 5 2-3 2-7 1-11z';
    this.style.cssText='display:inline-flex;align-items:center;justify-content:center;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);flex-shrink:0';(this.shadowRoot||this.attachShadow({mode:'open'})).innerHTML=`<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths}"/></svg>`;}
});

}
