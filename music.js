(()=>{
const $=id=>document.getElementById(id);
const CATS=['Happy Vibes','Sad Moments','Calm & Peaceful','Love & Warmth','Healing Time','Nostalgic Memories','Motivation','Dreamy Vibes','Study Time','Focus Mode','Relaxing Time','Night Playlist','Morning Vibes','Journaling Time','Me Time','Sleep & Rest'];
const MOODS=[['😊 Happy',[0,12]],['😔 Sad',[1,4]],['😴 Tired',[15,10]],['🥰 Loved',[3]],['😰 Anxious',[2,4]],['✨ Excited',[6,0]],['🌙 Calm',[2,14]]];
const E=['😊','😢','🕊️','💗','🌿','📻','✨','☁️','📚','🎯','🛋️','🌙','🌅','📝','🫖','😴'];
CATS.forEach((n,i)=>CATS[i]=E[i]+' '+n);
const bare=n=>n.toLowerCase().replace(/^[^\p{L}\p{N}]+/u,'').trim();
const warn=t=>{$('mcWarn').textContent=t;$('mcWarn').hidden=false};
const broken=new Set();
const get=(k,d)=>{try{const r=localStorage.getItem('hlh_music_'+k);if(r===null)return d;const v=JSON.parse(r);if(Array.isArray(d)&&!Array.isArray(v))throw 0;if(d&&d.constructor===Object&&v?.constructor!==Object)throw 0;return v}catch{broken.add(k);return d}};
const set=(k,v)=>{if(broken.has(k)){warn('Data lama "'+k+'" tidak terbaca, jadi tidak ditimpa. Perubahan ini belum tersimpan.');return}try{localStorage.setItem('hlh_music_'+k,JSON.stringify(v))}catch{warn('Penyimpanan browser penuh atau diblokir. Perubahan belum tersimpan.')}};
const valid=s=>Array.isArray(s)&&/^[A-Za-z0-9]{22}$/.test(s[0])&&typeof s[1]==='string'&&typeof s[2]==='string'&&Array.isArray(s[3]);
let recent=get('recent',[]),custom=get('custom',[]),hidden=get('hidden',[]),pls=get('playlists',null);
if(!Array.isArray(pls)){
  const old=[...new Set(get('fav',[]))];
  pls=['♡ My Favorite Songs','🌸 Happy Playlist','🌙 Night Playlist','💗 Love Songs','🦋 Healing Playlist','✨ Motivation Songs'].map((name,i)=>({id:'p'+Date.now()+'_'+i,name,songs:i?[]:old}));
  if(!broken.has('fav'))set('playlists',pls);
}
let view=get('cat',0),moodI=null,addTo=null,limit=20,now=null,queue=[];
if(view==='fav')view=pls[0]?.id??0;
let ucats=get('categories',[]),over=get('songcats',{});
const catsOf=s=>Array.isArray(over[s[0]])?over[s[0]]:s[3];
const catList=()=>CATS.map((name,id)=>({id,name})).concat(ucats);
const ucat=()=>ucats.find(c=>c.id===view);
function nameOk(n,self){const t=n.toLowerCase();if(catList().some(c=>c!==self&&(c.name.toLowerCase()===t||bare(c.name)===bare(t)))){alert('Kategori "'+n+'" sudah ada. Pakai nama lain.');return false}return true}
function newCat(n){n=n?.trim();if(!n||!nameOk(n))return null;const c={id:'c'+Date.now(),name:n};ucats.push(c);set('categories',ucats);return c}
function picker(box,sel,selP){
  const chip=(set_,id,name)=>{const l=document.createElement('label'),i=document.createElement('input');l.className='pick';i.type='checkbox';i.checked=set_.has(id);i.onchange=()=>i.checked?set_.add(id):set_.delete(id);l.append(i,name);return l};
  const group=(t,items)=>{const d=document.createElement('div'),h=document.createElement('strong');d.className='chips';h.textContent=t;d.append(h,...items);return d};
  const inp=document.createElement('input');inp.placeholder='Nama kategori baru, boleh pakai emoji';inp.setAttribute('aria-label','Nama kategori baru');
  box.replaceChildren(group('Kategori',catList().map(c=>chip(sel,c.id,c.name))),group('Playlist favorit (opsional)',pls.map(p=>chip(selP,p.id,p.name))),inp,
    btn('+ Buat Kategori Baru',()=>{const c=newCat(inp.value);if(c){sel.add(c.id);picker(box,sel,selP);render()}}));
}
function edit(s){
  const d=$('mcDlg'),h=document.createElement('h3'),box=document.createElement('div');h.textContent='Edit kategori: '+s[1];
  const sel=new Set(catsOf(s)),selP=new Set(pls.filter(p=>p.songs.includes(s[0])).map(p=>p.id));picker(box,sel,selP);
  d.replaceChildren(h,box,btn('Simpan',()=>{over[s[0]]=[...sel];set('songcats',over);
    pls.forEach(p=>{const has=p.songs.includes(s[0]);if(selP.has(p.id)&&!has)p.songs.push(s[0]);if(!selP.has(p.id)&&has)p.songs=p.songs.filter(i=>i!==s[0])});set('playlists',pls);d.close();render()},true),btn('Batal',()=>d.close()));
  d.showModal();
}
const addSel=new Set(),addSelP=new Set();
const all=()=>{const seen=new Set();return (window.HLH_SONGS||[]).concat(custom).filter(s=>valid(s)&&!seen.has(s[0])&&seen.add(s[0]))};
const visible=()=>all().filter(s=>!hidden.includes(s[0]));
const pick=ids=>{const m=new Map(visible().map(s=>[s[0],s]));return ids.map(i=>m.get(i)).filter(Boolean)};
const pl=()=>pls.find(p=>p.id===view);
const covers={};
function cover(el,id){
  covers[id]??=fetch('https://open.spotify.com/oembed?url=https://open.spotify.com/track/'+id).then(r=>r.json()).then(j=>j.thumbnail_url).catch(()=>null);
  covers[id].then(u=>{if(u){el.style.backgroundImage=`url("${u}")`;el.textContent=''}});
}
function btn(text,fn,on){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;if(on)b.className='on';return b}
function list(){
  if(pl())return pick(pl().songs);
  if(view==='recent')return pick(recent);
  if(view==='hidden')return all().filter(s=>hidden.includes(s[0]));
  if(view==='all')return visible();
  const c=moodI===null?[view]:MOODS[moodI][1];return visible().filter(s=>catsOf(s).some(i=>c.includes(i)));
}
function open(v,m=null){view=v;moodI=m;addTo=null;limit=20;$('mcSearch').value='';if(m===null)set('cat',v);render()}
function play(s,q){
  now=s;queue=q||list();
  recent=[s[0],...recent.filter(i=>i!==s[0])].slice(0,20);set('recent',recent);
  const f=document.createElement('iframe');f.src='https://open.spotify.com/embed/track/'+s[0];f.title=s[1]+' - '+s[2];f.allow='encrypted-media; fullscreen; clipboard-write';
  $('mcPlayer').replaceChildren(f);$('mcNA').hidden=true;
  fetch('https://open.spotify.com/oembed?url=https://open.spotify.com/track/'+s[0]).then(r=>{if(now===s&&(r.status===404||r.status===400))$('mcNA').hidden=false}).catch(()=>{});$('mcOpen').href='https://open.spotify.com/track/'+s[0];$('mcNow').hidden=false;
  render();$('mcNow').scrollIntoView({behavior:'smooth'});
}
function step(n){if(!queue.length)return;const i=queue.findIndex(s=>s[0]===now?.[0]);play(queue[(i+n+queue.length)%queue.length],queue)}
function shuffle(){const l=list(),o=l.filter(s=>s[0]!==now?.[0]),p=o.length?o:l;if(p.length)play(p[Math.random()*p.length|0],l)}
function stop(){now=null;$('mcPlayer').replaceChildren();$('mcNow').hidden=true}
function drop(id){queue=queue.filter(s=>s[0]!==id);if(now?.[0]===id)stop()}
const savePl=()=>{set('playlists',pls);render()};
function menu(s){
  const d=$('mcDlg'),id=s[0],h=document.createElement('h3');h.textContent=s[1];
  const boxes=pls.map(p=>{const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=p.songs.includes(id);
    c.onchange=()=>{p.songs=c.checked?[...new Set([...p.songs,id])]:p.songs.filter(i=>i!==id);savePl()};l.append(c,' '+p.name);return l});
  const act=(t,fn)=>btn(t,()=>{fn();d.close();render()});
  const acts=[act('Hapus dari semua favorit',()=>{pls.forEach(p=>p.songs=p.songs.filter(i=>i!==id));set('playlists',pls)}),
    act('Hapus dari daftar musik',()=>{hidden=[...new Set([...hidden,id])];set('hidden',hidden);drop(id)})];
  if(custom.some(x=>x[0]===id))acts.push(act('Hapus permanen',()=>{
    if(!confirm('Hapus permanen "'+s[1]+'"?'))return;
    custom=custom.filter(x=>x[0]!==id);set('custom',custom);if(!(window.HLH_SONGS||[]).some(x=>x[0]===id)){delete over[id];set('songcats',over)}
    if(!(window.HLH_SONGS||[]).some(x=>x[0]===id)){pls.forEach(p=>p.songs=p.songs.filter(i=>i!==id));set('playlists',pls);recent=recent.filter(i=>i!==id);set('recent',recent);drop(id)}}));
  d.replaceChildren(h,...boxes,...acts,btn('Selesai',()=>d.close()));d.showModal();
}
function fill(p){
  const d=$('mcDlg'),h=document.createElement('h3');h.textContent='Tambahkan isi kategori ke '+p.name;
  d.replaceChildren(h,...catList().map(c=>btn(c.name,()=>{p.songs=[...new Set([...p.songs,...visible().filter(s=>catsOf(s).includes(c.id)).map(s=>s[0])])];d.close();savePl()})),btn('Batal',()=>d.close()));d.showModal();
}
const plOk=(n,self)=>{if(pls.some(x=>x!==self&&x.name.toLowerCase()===n.toLowerCase())){alert('Playlist "'+n+'" sudah ada. Pakai nama lain.');return false}return true};
function render(){
  $('mcMoods').replaceChildren(...MOODS.map((m,i)=>btn(m[0],()=>open(m[1][0],i),moodI===i)));
  const chip=(n,v)=>btn(n,()=>open(v),moodI===null&&view===v);
  $('mcCatA').replaceChildren(...CATS.slice(0,8).map(chip));
  $('mcCatB').replaceChildren(...CATS.slice(8).map((n,i)=>chip(n,i+8)));
  $('mcUser').replaceChildren(...ucats.map(c=>chip(c.name,c.id)));
  $('mcOther').replaceChildren(chip('Semua Lagu','all'),chip('Recently Played','recent'),chip('Lagu yang Disembunyikan','hidden'));
  $('mcPl').replaceChildren(...pls.map(p=>{const b=chip(p.name,p.id),n=document.createElement('small');n.textContent=pick(p.songs).length+' lagu';b.append(n);return b}));
  const p=pl(),q=$('mcSearch').value.toLowerCase(),songs=list().filter(s=>(s[1]+' '+s[2]).toLowerCase().includes(q)),target=pls.find(x=>x.id===addTo);
  $('mcTitle').textContent=(p?p.name:view==='all'?'Semua Lagu':view==='recent'?'Recently Played':view==='hidden'?'Lagu yang Disembunyikan':ucat()?ucat().name:moodI!==null?MOODS[moodI][0]+': '+MOODS[moodI][1].map(i=>CATS[i]).join(', '):CATS[view])+` (${songs.length})`;
  $('mcTools').replaceChildren(...(p?[
    btn('Putar Playlist',()=>{const l=list();if(l.length)play(l[0],l)}),
    btn('Shuffle Playlist',shuffle),
    btn('Isi dari Kategori',()=>fill(p)),
    btn('Tambah Lagu',()=>{const id=p.id;open('all');addTo=id;render()}),
    btn('Edit Nama',()=>{const n=prompt('Nama baru',p.name)?.trim();if(n&&plOk(n,p)){p.name=n;savePl()}}),
    btn('Hapus Kategori',()=>{if(confirm('Hapus kategori "'+p.name+'"? Lagunya tetap ada.')){pls=pls.filter(x=>x!==p);view='all';savePl()}})
   ]:ucat()?[
    btn('Edit Nama',()=>{const c=ucat(),n=prompt('Nama baru',c.name)?.trim();if(n&&nameOk(n,c)){c.name=n;set('categories',ucats);render()}}),
    btn('Hapus Kategori',()=>{const c=ucat();if(!confirm('Hapus kategori "'+c.name+'"? Lagunya tetap ada.'))return;ucats=ucats.filter(x=>x!==c);set('categories',ucats);
      for(const k in over)over[k]=over[k].filter(i=>i!==c.id);set('songcats',over);addSel.delete(c.id);view='all';picker($('mcPick'),addSel,addSelP);render()})
  ]:target?[btn('Selesai menambah ke '+target.name,()=>open(target.id))]:[]));
  $('mcList').replaceChildren(...songs.slice(0,limit).map(s=>{
    const li=document.createElement('li'),b=btn('',()=>view==='hidden'||play(s)),c=document.createElement('span'),t=document.createElement('span'),a=document.createElement('small');
    b.className='song'+(now?.[0]===s[0]?' on':'');c.className='cover';const e=btn('🏷️ Edit Kategori',()=>edit(s));e.className='edit';c.textContent='♫';t.textContent=s[1];a.textContent=s[2]+(now?.[0]===s[0]?' • sedang dipilih':'');t.append(a);b.append(c,t);cover(c,s[0]);li.append(b,e);
    if(view==='hidden')li.append(btn('Pulihkan',()=>{hidden=hidden.filter(i=>i!==s[0]);set('hidden',hidden);render()}));
    else if(target){const has=target.songs.includes(s[0]),x=btn(has?'✓':'+',()=>{target.songs=has?target.songs.filter(i=>i!==s[0]):[...target.songs,s[0]];savePl()},has);x.setAttribute('aria-label',(has?'Keluarkan ':'Tambahkan ')+s[1]);li.append(x)}
    else{const on=pls.some(x=>x.songs.includes(s[0])),x=btn(on?'♥':'♡',()=>menu(s),on);x.setAttribute('aria-label','Kelola '+s[1]);li.append(x);
      if(p)li.append(btn('✕',()=>{p.songs=p.songs.filter(i=>i!==s[0]);queue=queue.filter(v=>v[0]!==s[0]);savePl()}))}
    return li}));
  if(!songs.length)$('mcList').textContent='Belum ada lagu di sini.';
  $('mcMore').hidden=songs.length<=limit;
}
$('mcNew').onclick=()=>{const n=prompt('Nama kategori favorit')?.trim();if(n&&plOk(n)){const id='p'+Date.now();pls.push({id,name:n,songs:[]});set('playlists',pls);open(id)}};
$('mcShuffle').onclick=()=>view!=='hidden'&&shuffle();
$('mcSearch').oninput=()=>{limit=20;render()};
$('mcMore').onclick=()=>{limit+=20;render()};
$('mcPrev').onclick=()=>step(-1);$('mcNext').onclick=()=>step(1);
$('mcAdd').onclick=()=>{
  const m=$('mcUrl').value.match(/track[\/:]([A-Za-z0-9]{22})/),n=$('mcName').value.trim(),a=$('mcArtist').value.trim(),say=t=>$('mcMsg').textContent=t;
  if(!m||!n||!a)return say('Isi tautan lagu (bukan playlist), judul, dan penyanyi.');
  if(all().some(s=>s[0]===m[1]))return say('Lagu itu sudah ada. Pakai tombol Edit Kategori.');
  if(!addSel.size)return say('Pilih minimal satu kategori.');
  const id=m[1];custom.push([id,n,a,[...addSel]]);set('custom',custom);delete over[id];set('songcats',over);
  pls.forEach(p=>{if(addSelP.has(p.id))p.songs=[...new Set([...p.songs,id])]});set('playlists',pls);
  addSel.clear();addSelP.clear();picker($('mcPick'),addSel,addSelP);$('mcUrl').value=$('mcName').value=$('mcArtist').value='';say('Lagu ditambahkan.');render();
};
$('mcCancel').onclick=()=>{addSel.clear();addSelP.clear();$('mcUrl').value=$('mcName').value=$('mcArtist').value=$('mcMsg').textContent='';document.querySelector('details').open=false};
$('mcNewCat').onclick=()=>{const c=newCat(prompt('Nama kategori baru'));if(c){picker($('mcPick'),addSel,addSelP);open(c.id)}};
document.querySelector('details').ontoggle=()=>picker($('mcPick'),addSel,addSelP);
const net=()=>$('mcOff').hidden=navigator.onLine;addEventListener('online',net);addEventListener('offline',net);net();
if(!(pl()||['all','recent','hidden'].includes(view)||ucat()||CATS[view]))view=0;
render();
})();
