import {ageGroup,DAY} from './time.js'
const $=id=>document.getElementById(id)
const paths={
  case:'M3 7h18v13H3z M8 7V4h8v3 M3 11q9 5 18 0 M12 12v3',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  save:'M6 3h12v18l-6-4-6 4z',
  moon:'M20.9 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  glass:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  check:'M4 12l5 5L20 6', close:'M5 5l14 14M5 19L19 5',
  arrow:'M5 19L19 5M6 5h13v13',
  shield:'M12 2l9 4v5q0 7-9 11-9-4-9-11V6zM8 12l3 3 5-6',
  bolt:'M14 2L4 14h7l-1 8 10-12h-7z',
  monitor:'M2 4h20v13H2zM8 21h8m-4 0v-4',
  share:'M5 10v11h14V10M12 15V2m-5 5 5-5 5 5',
  link:'M10 14l4-4M10 8l3-3a4 4 0 1 1 6 6l-3 3M8 10l-3 3a4 4 0 1 0 6 6l3-3'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const safe=s=>/^https?:\/\/[^\s]+$/i.test(s)&&URL.canParse(s)
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{toast('Storage unavailable. Changes last for this session only.')}}
let timer
function toast(text){$('toast').textContent=text;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',3500)}
function theme(dark){
  document.documentElement.classList.toggle('dark',dark)
  $('theme').innerHTML=icon(dark?'sun':'moon')
  $('theme').setAttribute('aria-pressed',dark)
}
theme(read('dark',matchMedia('(prefers-color-scheme:dark)').matches))
$('theme').onclick=()=>{const d=!document.documentElement.classList.contains('dark');theme(d);write('dark',d)}
$('glass').innerHTML=icon('glass')
$('saved').innerHTML=icon('save')
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const saved=new Set(read('saved',[])),applied=new Set(read('applied',[]))
const tabs=['Today','Today Remote','Dev Remote','Old Jobs']
const titles=['System & Network','Remote IT jobs','Remote development','Old Jobs','Saved jobs']
const archive=['System & Network','System & Network Remote','Dev Remote']
const descriptions=['Infrastructure, support and network roles posted in the last 24 hours.','Remote system and network roles from the last 24 hours.','Worldwide developer openings from the last 24 hours. Check each region.','Browse openings from 24 hours to 30 days old.','Your bookmarks on this device, available for up to 30 days.']
const limit=12
let data,active=[],tab=0,sub=0,page=1,opened,ageTimer
function choose(n){
  tab=n;sub=0;clear()
  window.scrollTo(0,0)
}
$('saved').onclick=()=>choose(tab===4?0:4)
function clear(){
  for(const key of ['query','mode','country','source','status']) $(key).value=''
  $('visa').checked=false
  $('sort').value=tab===0?'featured':'new'
  page=1;render()
}
$('reset').onclick=clear
$('expand').onclick=()=>{
  const open=$('filters').classList.toggle('expanded')
  $('expand').setAttribute('aria-expanded',open)
  $('expand').textContent=open?'Filters ▴':'Filters ▾'
}
const relative=t=>{
  const m=Math.max(0,Math.floor((Date.now()-t)/60000))
  return m<1?'Just now':m<60?m+'m ago':m<1440?Math.floor(m/60)+'h ago':Math.floor(m/1440)+'d ago'
}
const start=j=>j.posted??j.seen
function buttons(j){
  return '<button data-op="save" aria-label="Save job" title="Save job" aria-pressed="'+saved.has(j.id)+'">'+icon('save')+'</button>'
}
function tags(j){
  return '<div class="tags"><span>'+esc(j.mode)+'</span>'+
    (j.visa?'<span class="sponsor">'+icon('shield')+'Sponsorship</span>':'')+
    (Date.now()-start(j)<DAY?'<span class="new">New</span>':'')+
    (applied.has(j.id)?'<span>'+icon('check')+'Applied</span>':'')+'</div>'
}
function region(j){
  const region=(!j.location||/^remote$/i.test(j.location))&&j.countries.length?j.countries.join(', '):j.location
  if(j.mode==='Remote'&&(!region||/^(remote|homeoffice|home office)$/i.test(region)))return 'Remote · region unspecified'
  if(j.mode==='Remote'&&/^(usa?|uk|canada|germany|australia|india)$/i.test(region))return esc('Remote · '+region)
  return esc(region||'Location unspecified')
}
function credit(j){
  return '<a href="'+esc(j.url)+'" target="_blank" rel="noopener">'+esc(j.source)+icon('arrow')+'</a>'
}
function badge(j){
  const initials=j.company.split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]).join('').toUpperCase()
  return '<span class="logo tint'+(parseInt(j.id.slice(0,2),16)%5)+'">'+esc(initials)+'</span>'
}
function card(j){
  return '<article data-id="'+j.id+'"><div class="cardtop">'+badge(j)+'<div class="job"><h3><button data-op="open">'+esc(j.title)+'</button></h3><div class="company">'+esc(j.company)+'</div></div>'+buttons(j)+'</div>'+
    '<div class="location">'+icon('pin')+region(j)+(j.salary?' · '+esc(j.salary):'')+'</div>'+tags(j)+
    '<p>'+esc(j.description||'Read the original listing for full details.')+'</p>'+
    '<div class="bottom"><span title="'+esc(new Date(start(j)).toLocaleString())+'">'+icon('clock')+(j.posted?'':'First seen ')+relative(start(j))+'</span>'+credit(j)+'</div></article>'
}
function render(){
  if(!data)return
  const now=Date.now()
  active=data.jobs.filter(j=>ageGroup(j,now)&&(!j.expires||j.expires>now))
  const recent=active.filter(j=>ageGroup(j,now)==='today')
  const remote=j=>j.mode==='Remote'
  const groups=[recent.filter(j=>j.type==='system'),recent.filter(j=>j.type==='system'&&remote(j)),recent.filter(j=>j.type==='dev'&&remote(j)),active.filter(j=>ageGroup(j,now)==='old'),active.filter(j=>saved.has(j.id))]
  const stats=[recent.length,recent.filter(remote).length,recent.filter(j=>j.visa).length,groups[4].length]
  $('stats').innerHTML=['New today','Remote','Sponsorship','Saved'].map((label,i)=>'<div><i>'+icon(['bolt','monitor','shield','save'][i])+'</i><div><strong>'+stats[i]+'</strong><small>'+label+'</small></div></div>').join('')
  $('tabs').innerHTML=tabs.map((label,i)=>'<button data-tab="'+i+'" '+(tab===i?'aria-current="page"':'')+'>'+icon(['case','globe','code','clock'][i])+'<span>'+label+'</span><b>'+groups[i].length+'</b></button>').join('')
  $('saved').setAttribute('aria-pressed',tab===4)
  $('heading').textContent=titles[tab]
  $('intro').textContent=descriptions[tab]
  $('archives').hidden=tab!==3
  $('archives').innerHTML=archive.map((name,i)=>'<button data-sub="'+i+'" aria-pressed="'+(sub===i)+'">'+name+'</button>').join('')
  $('mode').disabled=[1,2].includes(tab)||(tab===3&&sub!==0)
  if($('mode').disabled)$('mode').value='Remote'
  $('stamp').textContent='Updated '+relative(data.updated).toLowerCase()
  $('stamp').classList.toggle('late',!navigator.onLine||now-data.updated>7200000)
  $('stamp').title=new Date(data.updated).toLocaleString()
  const q=$('query').value.trim().toLowerCase()
  const filtered=groups[tab].filter(j=>{
    if(tab===3&&(sub===2?j.type!=='dev':j.type!=='system'||(sub===1&&!remote(j))))return false
    if($('visa').checked&&!j.visa)return false
    if($('country').value&&!j.countries.includes($('country').value))return false
    if(['mode','source'].some(k=>$(k).value&&j[k]!==$(k).value))return false
    if($('status').value&&applied.has(j.id)!==($('status').value==='applied'))return false
    return !q||[j.title,j.company,j.location,j.description].join(' ').toLowerCase().includes(q)
  })
  const sort=$('sort').value
  filtered.sort((a,b)=>sort==='name'?a.company.localeCompare(b.company):sort==='old'?start(a)-start(b):
    (sort==='featured'&&Number(b.visa)-Number(a.visa))||start(b)-start(a))
  const pages=Math.ceil(filtered.length/limit)
  page=Math.max(1,Math.min(page,pages))
  $('count').textContent=filtered.length+' job'+(filtered.length===1?'':'s')+' found'
  $('reset').hidden=!(q||$('visa').checked||['mode','country','source','status'].some(k=>!$(k).disabled&&$(k).value))
  $('cards').innerHTML=filtered.slice((page-1)*limit,page*limit).map(card).join('')||
    '<div class="empty"><h3>'+(tab===4&&!groups[4].length?'No saved jobs yet':'No matches right now')+'</h3><p>Try another feed or clear your filters.</p><button data-tab="0">Browse today</button></div>'
  $('pages').innerHTML=pages>1?'<button data-step="-1" '+(page===1?'disabled':'')+'>Previous</button> '+page+' / '+pages+' <button data-step="1" '+(page===pages?'disabled':'')+'>Next</button>':''
  clearTimeout(ageTimer)
  let delay=60000
  for(const j of data.jobs)for(const t of [start(j),start(j)+DAY,start(j)+30*DAY,j.expires])if(t>now)delay=Math.min(delay,t-now+10)
  ageTimer=setTimeout(()=>{const focus=document.activeElement;render();if(opened&&!active.some(j=>j.id===opened.id))$('detail').close();restore(focus)},delay)
}
function restore(el){
  const id=el.closest('article')?.dataset.id
  if(id)document.querySelector('article[data-id="'+id+'"] [data-op="'+el.dataset.op+'"]')?.focus({preventScroll:true})
  for(const k of ['tab','sub','step'])if(el.dataset[k])document.querySelector('[data-'+k+'="'+el.dataset[k]+'"]')?.focus({preventScroll:true})
}
const detail=$('detail')
function show(j){
  opened=j
  const official=['Greenhouse','Lever'].includes(j.source)
  detail.innerHTML='<div class="line"><button data-op="close" aria-label="Close details">'+icon('close')+'</button>'+buttons(j)+'</div>'+
    '<div class="cardtop">'+badge(j)+'<strong>'+esc(j.company)+'</strong></div><h2 id="jobTitle">'+esc(j.title)+'</h2>'+
    '<p>'+region(j)+(j.salary?' · '+esc(j.salary):'')+'</p>'+tags(j)+
    '<p>'+(j.posted?'Posted ':'First seen ')+new Date(start(j)).toLocaleString()+' · '+credit(j)+'</p>'+
    '<div class="tools"><button data-op="applied" aria-pressed="'+applied.has(j.id)+'">'+icon('check')+(applied.has(j.id)?'Applied':'Mark applied')+'</button><button data-op="share">'+icon('share')+'Share</button><button data-op="copy">'+icon('link')+'Copy link</button></div>'+
    '<h3>Job description</h3><div class="description">'+esc(j.description||'See the original listing for details.')+'</div>'+
    '<a class="apply" target="_blank" rel="noopener" href="'+esc(j.apply)+'">'+(official?'Apply on official page':'Apply via '+esc(j.source))+icon('arrow')+'</a><div role="status" id="feedback"></div>'
  detail.showModal();detail.scrollTop=0
}
detail.onclose=()=>{
  document.querySelector('article[data-id="'+opened?.id+'"] [data-op=open]')?.focus({preventScroll:true})
  opened=null
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button'),d=b?.dataset||{}
  if(d.tab){choose(+d.tab);restore(b)}
  if(d.sub){sub=+d.sub;clear();restore(b)}
  if(d.step){page+=+d.step;render();$('results').focus();$('results').scrollIntoView()}
  if(d.op==='close'||e.target===detail&&e.clientX<detail.getBoundingClientRect().left)return detail.close()
  const a=e.target.closest('article')
  const j=a?active.find(j=>j.id===a.dataset.id):opened
  if(!j||e.target.closest('a'))return
  if(a&&d.op!=='save')return show(j)
  if(['save','applied'].includes(d.op)){
    const set=d.op==='save'?saved:applied
    if(set.has(j.id))set.delete(j.id);else set.add(j.id)
    write(d.op==='save'?'saved':'applied',[...set])
    render()
    if(a)restore(b)
    else {
      b.setAttribute('aria-pressed',set.has(j.id))
      if(d.op==='applied')b.innerHTML=icon('check')+(set.has(j.id)?'Applied':'Mark applied')
      detail.querySelector('.tags').outerHTML=tags(j)
    }
  }
  if(d.op==='share'||d.op==='copy'){
    try{
      if(d.op==='share'&&navigator.share)await navigator.share({title:j.title,url:j.url})
      else {await navigator.clipboard.writeText(j.url);b.textContent='Copied';setTimeout(()=>b.innerHTML=icon('link')+'Copy link',1800)}
    }catch(err){if(err.name!=='AbortError')window.prompt('Copy the original link',j.url)}
  }
})
for(const k of ['query','visa','country','mode','source','sort','status'])$(k).oninput=()=>{page=1;render()}
document.addEventListener('keydown',e=>{if(e.key==='/'&&!detail.open&&!e.target.matches('input,select')){e.preventDefault();$('query').focus()}})
let refreshing=false,checkedAt=0
async function load(){
  if(refreshing)return
  refreshing=true
  try{
    const r=await fetch('./jobs.json',{cache:'no-cache',signal:AbortSignal.timeout(30000)})
    if(!r.ok)throw Error()
    const incoming=await r.json()
    checkedAt=Date.now()
    if(data && incoming.updated<data.updated)return
    incoming.jobs=incoming.jobs.filter(j=>safe(j.url)&&safe(j.apply)&&/^[a-f0-9]{24}$/.test(j.id))
    data=incoming
    for(const [key,label] of Object.entries({country:'All countries',mode:'Work type',source:'All sources'})){
      const val=$(key).value
      $(key).replaceChildren(new Option(label,''))
      for(const value of [...new Set(data.jobs.flatMap(j=>key==='country'?j.countries:j[key]))].sort())$(key).add(new Option(value,value))
      $(key).value=val
    }
    $('notice').textContent=[!navigator.onLine?'Offline · showing cached jobs.':'',Date.now()-data.updated>7200000?'Updates delayed.':'',data.failed.length?'Partial update · '+data.failed.join(', ')+' unavailable.':''].join(' ').trim()
    render()
  }catch{
    $('notice').innerHTML='Could not refresh jobs. <button id="retry">Retry</button>'
    $('retry').onclick=load
    if(!data){$('count').textContent='Jobs unavailable';$('stamp').textContent='Update unavailable'}
  }finally{refreshing=false}
}
load()
window.addEventListener('offline',()=>{if(data){$('notice').textContent='Offline · showing cached jobs.';render()}})
window.addEventListener('online',load)
function resume(){
  if(document.hidden)return
  render()
  if(Date.now()-checkedAt>=30000)load()
}
document.addEventListener('visibilitychange',resume)
window.addEventListener('pageshow',resume)
setInterval(()=>{if(!document.hidden&&navigator.onLine)load()},5*60000)
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();$('install').hidden=false;$('install').onclick=()=>{e.prompt();$('install').hidden=true}})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>toast('Offline mode unavailable'))
