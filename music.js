(()=>{
const $=id=>document.getElementById(id);
const CATS=['Happy Vibes','Sad Moments','Calm & Peaceful','Love & Warmth','Healing Time','Nostalgic Memories','Motivation','Dreamy Vibes','Study Time','Focus Mode','Relaxing Time','Night Playlist','Morning Vibes','Journaling Time','Me Time','Sleep & Rest'];
const MOODS=[['😊 Happy',[0,12]],['😔 Sad',[1,4]],['😴 Tired',[15,10]],['🥰 Loved',[3]],['😰 Anxious',[2,4]],['✨ Excited',[6,0]],['🌙 Calm',[2,14]]];
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('hlh_music_'+k))??d}catch{return d}};
const set=(k,v)=>{try{localStorage.setItem('hlh_music_'+k,JSON.stringify(v))}catch{}};
let fav=get('fav',[]),recent=get('recent',[]),custom=get('custom',[]),cat=get('cat',0),cats=null,label='',limit=20,now=null,queue=[];
const all=()=>window.HLH_SONGS.concat(custom);
const covers={};
function cover(el,id){
  covers[id]??=fetch('https://open.spotify.com/oembed?url=https://open.spotify.com/track/'+id).then(r=>r.json()).then(j=>j.thumbnail_url).catch(()=>null);
  covers[id].then(u=>{if(u){el.style.backgroundImage=`url("${u}")`;el.textContent=''}});
}
function btn(text,fn,on){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;if(on)b.className='on';return b}
function list(){
  if(cat==='fav')return all().filter(s=>fav.includes(s[0]));
  if(cat==='recent')return recent.map(id=>all().find(s=>s[0]===id)).filter(Boolean);
  const c=cats||[cat];return all().filter(s=>s[3].some(i=>c.includes(i)));
}
function open(c,group,name){cat=c;cats=group||null;label=name||'';limit=20;$('mcSearch').value='';if(!group)set('cat',c);render()}
function play(s){
  now=s;queue=list();
  recent=[s[0],...recent.filter(i=>i!==s[0])].slice(0,20);set('recent',recent);
  const f=document.createElement('iframe');f.src='https://open.spotify.com/embed/track/'+s[0];f.title=s[1]+' - '+s[2];f.allow='encrypted-media; fullscreen; clipboard-write';
  $('mcPlayer').replaceChildren(f);$('mcOpen').href='https://open.spotify.com/track/'+s[0];$('mcNow').hidden=false;
  render();$('mcNow').scrollIntoView({behavior:'smooth'});
}
function step(n){const i=queue.findIndex(s=>s[0]===now[0]);if(queue.length)play(queue[(i+n+queue.length)%queue.length])}
function render(){
  $('mcMoods').replaceChildren(...MOODS.map(m=>btn(m[0],()=>open(m[1][0],m[1],m[0]),label===m[0])));
  const chip=(n,i)=>btn(n,()=>open(i),!cats&&cat===i);
  $('mcCatA').replaceChildren(...CATS.slice(0,8).map(chip),chip('♡ Favorite Songs','fav'),chip('Recently Played','recent'));
  $('mcCatB').replaceChildren(...CATS.slice(8).map((n,i)=>chip(n,i+8)));
  const q=$('mcSearch').value.toLowerCase();
  const songs=list().filter(s=>(s[1]+' '+s[2]).toLowerCase().includes(q));
  $('mcTitle').textContent=(cats?label+': '+cats.map(i=>CATS[i]).join(', '):cat==='fav'?'Favorite Songs':cat==='recent'?'Recently Played':CATS[cat])+` (${songs.length})`;
  $('mcList').replaceChildren(...songs.slice(0,limit).map(s=>{
    const li=document.createElement('li'),b=btn('',()=>play(s)),c=document.createElement('span'),t=document.createElement('span'),a=document.createElement('small');
    b.className='song'+(now&&now[0]===s[0]?' on':'');c.className='cover';c.textContent='♫';t.textContent=s[1];a.textContent=s[2];t.append(a);b.append(c,t);cover(c,s[0]);
    const on=fav.includes(s[0]),h=btn(on?'♥':'♡',()=>{fav=on?fav.filter(i=>i!==s[0]):[...fav,s[0]];set('fav',fav);render()},on);
    h.setAttribute('aria-label',(on?'Hapus dari favorit: ':'Favoritkan: ')+s[1]);li.append(b,h);return li}));
  if(!songs.length)$('mcList').textContent='Belum ada lagu di sini. Coba kategori lain.';
  $('mcMore').hidden=songs.length<=limit;
}
$('mcSearch').oninput=()=>{limit=20;render()};
$('mcMore').onclick=()=>{limit+=20;render()};
$('mcShuffle').onclick=()=>{const l=list(),o=l.filter(s=>!now||s[0]!==now[0]),p=o.length?o:l;if(p.length)play(p[Math.random()*p.length|0])};
$('mcPrev').onclick=()=>step(-1);$('mcNext').onclick=()=>step(1);
$('mcAdd').onclick=()=>{
  const m=$('mcUrl').value.match(/track[\/:]([A-Za-z0-9]{22})/),n=$('mcName').value.trim(),a=$('mcArtist').value.trim();
  if(!m||!n||!a){$('mcMsg').textContent='Isi tautan lagu (bukan playlist), judul, dan penyanyi.';return}
  if(all().some(s=>s[0]===m[1])){$('mcMsg').textContent='Lagu itu sudah ada.';return}
  custom.push([m[1],n,a,[typeof cat==='number'?cat:10]]);set('custom',custom);$('mcMsg').textContent='Lagu ditambahkan.';render();
};
const net=()=>$('mcOff').hidden=navigator.onLine;addEventListener('online',net);addEventListener('offline',net);net();
if(!(cat==='fav'||cat==='recent'||CATS[cat]))cat=0;
render();
})();
