/* GREEN R1: UI only; no new network calls or mutation API. */
(() => {
  'use strict';
  const q = s => document.querySelector(s);
  const iso = d => d.toISOString().slice(0,10);
  const parse = s => new Date(s+'T00:00:00Z');
  const add = (s,n) => {const d=parse(s);d.setUTCDate(d.getUTCDate()+n);return iso(d);};
  const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  function range(s,mode) {
    const d=parse(s);
    if(mode==='day') return [s,s];
    if(mode==='week'){const start=add(s,-((d.getUTCDay()+6)%7));return [start,add(start,6)];}
    const start=iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)));
    return [start,iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)))];
  }
  function step(s,mode,n){if(mode!=='month')return add(s,n*(mode==='week'?7:1));const d=parse(s);return iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+n,1)));}
  const enabled = new URLSearchParams(location.search).get('demo')==='1' && window.GREEN_CONFIG?.FACILITY_CODE==='dpro_green_rental_demo';
  if(!enabled)return;
  document.documentElement.classList.add('green-brushup-demo');
  let mode='list', anchor=today(), items=[], load, open, requestRange='';
  const node=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
  function refresh(){const [a,b]=range(anchor,mode);q('#visit-from').value=a;q('#visit-to').value=b;requestRange=a+'|'+b;items=[];draw(true);return Promise.resolve().then(load).catch(()=>{const host=q('#green-r1-grid');if(host){host.replaceChildren(node('p','巡回予定を取得できませんでした。再読込してください。'));}});}
  function draw(loading=false){const host=q('#green-r1-grid');if(!host)return;host.hidden=mode==='list';host.replaceChildren();if(mode==='list')return;
    const [a,b]=range(anchor,mode);const activeRange=q('#visit-from').value+'|'+q('#visit-to').value;
    if(loading||activeRange!==requestRange||requestRange!==a+'|'+b){host.append(node('p','対象期間の巡回予定を読み込んでいます。'));return;}
    const header=node('div',undefined,'green-r1-period');
    const dates=node('div',undefined,'green-r1-period-dates');dates.append(node('small',mode==='day'?'日表示':mode==='week'?'週表示':'月表示'),node('h3',a===b?a.replaceAll('-','/'):a.replaceAll('-','/')+' 〜 '+b.replaceAll('-','/')));header.append(dates,node('strong',items.length+'件','green-r1-count'));host.append(header);
    const grid=node('div',undefined,'green-r1-days '+(mode==='day'?'single':mode));
    if(mode==='month'){for(let i=0;i<(parse(a).getUTCDay()+6)%7;i++){const pad=node('div',undefined,'green-r1-pad');pad.setAttribute('aria-hidden','true');grid.append(pad);}}
    for(let day=a;day<=b;day=add(day,1)){
      const matches=items.filter(x=>String(x.planned_date).slice(0,10)===day);
      const cell=node('section',undefined,'green-r1-day');const heading=node('h4',day.slice(5).replace('-','/')+'（'+['日','月','火','水','木','金','土'][parse(day).getUTCDay()]+'） '+matches.length+'件');if(day===today())cell.classList.add('is-today');if([0,6].includes(parse(day).getUTCDay()))cell.classList.add('is-weekend');cell.append(heading);
      for(const item of matches){const btn=node('button',[item.planned_time_from?String(item.planned_time_from).slice(0,5):'時間未定',item.customer?.company_name||item.customer?.contact_name||'顧客',item.site?.site_name||'',item.planned_work||'定期巡回'].filter(Boolean).join(' ／ '),'green-r1-event');btn.type='button';btn.addEventListener('click',()=>open(item.id));cell.append(btn);}
      if(!matches.length)cell.append(node('small','予定なし'));grid.append(cell);
    }host.append(grid);
  }
  function init(loadFn,openFn){load=loadFn;open=openFn;if(q('#green-r1-controls'))return;
    const area=q('[data-visit-panel="schedules"]');if(!area)return;
    const controls=node('div',undefined,'green-r1-controls');controls.id='green-r1-controls';
    const group=node('div',undefined,'green-r1-modes');group.setAttribute('role','group');group.setAttribute('aria-label','表示形式');
    const nav=node('div',undefined,'green-r1-nav');nav.setAttribute('role','group');nav.setAttribute('aria-label','日付移動');nav.hidden=true;
    for(const [key,label] of [['list','一覧'],['day','日'],['week','週'],['month','月']]){const btn=node('button',label,'btn btn--secondary btn--small');btn.type='button';btn.dataset.greenMode=key;btn.setAttribute('aria-pressed',String(key===mode));btn.onclick=()=>{mode=key;controls.querySelectorAll('[data-green-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.greenMode===mode)));nav.hidden=mode==='list';if(mode==='list'){draw();return;}anchor=q('#visit-from').value||today();refresh();};group.append(btn);}
    for(const [label,n] of [['前',-1],['今日',0],['次',1]]){const b=node('button',label,'btn btn--secondary btn--small');b.type='button';b.onclick=()=>{if(mode==='list')return;anchor=n?step(anchor,mode,n):today();refresh();};nav.append(b);}
    const hint=node('small','予定を押すと訪問詳細を開きます。','green-r1-hint');controls.append(group,nav,hint);
    const host=node('div');host.id='green-r1-grid';host.hidden=true;area.prepend(controls,host);
  }
  function render(data){items=Array.isArray(data)?data:[];if(mode!=='list'){const a=q('#visit-from').value,b=q('#visit-to').value;const r=range(anchor,mode);if(a!==r[0]||b!==r[1]){mode='list';const nav=q('.green-r1-nav');if(nav)nav.hidden=true;q('#green-r1-controls')?.querySelectorAll('[data-green-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.greenMode==='list')));}}draw();}
  function view(v,go){let b=q('#green-r1-back');if(!b){b=node('button','ダッシュボードへ戻る','btn btn--secondary btn--small');b.type='button';b.id='green-r1-back';b.onclick=()=>go('dashboard');q('.owner-top-actions')?.prepend(b);}b.hidden=v==='dashboard';}
  function moveGuide(){const l=q('#dpro-guide-launcher'),bottom=q('.owner-side-bottom');if(l&&bottom&&l.parentElement!==bottom)bottom.append(l);}
  new MutationObserver(moveGuide).observe(document.body,{childList:true,subtree:true});moveGuide();
  window.GreenBrushupR1=Object.freeze({init,render,view});
})();
