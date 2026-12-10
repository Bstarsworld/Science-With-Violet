// The grown-up dashboard: who's online, reports to check, and the big off switch.
export const adminPage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Planet Violet · Grown-up dashboard</title>
<style>
body{font:15px/1.45 system-ui,sans-serif;margin:0;background:#1b1036;color:#f4efff}
header{background:#3b1a8a;padding:14px 20px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}
h1{font-size:20px;margin:0}h2{font-size:17px;margin:24px 0 8px}
main{padding:12px 20px 40px;max-width:1100px}
input,select,button{font:inherit;border-radius:8px;border:0;padding:6px 10px}
button{background:#ffd23f;color:#2b1a4a;font-weight:600;cursor:pointer}button.alt{background:#e7e0ff}button.red{background:#ff6b8a;color:#fff}
.cards{display:flex;gap:10px;flex-wrap:wrap}.card{background:#2a1a52;border-radius:12px;padding:10px 14px;min-width:120px}
.big{font-size:26px;font-weight:700}table{border-collapse:collapse;width:100%}td,th{padding:6px 8px;border-bottom:1px solid #3d2b6e;text-align:left;vertical-align:top}
small{opacity:.7}pre{white-space:pre-wrap;margin:0;font-size:12px;opacity:.85}.pill{background:#3d2b6e;border-radius:99px;padding:1px 8px;font-size:12px}
</style></head><body>
<header><h1>🪐 Planet Violet · Grown-up dashboard</h1>
<input id="tok" type="password" placeholder="Admin token" size="28"><button onclick="save()">Unlock</button><span id="msg"></span></header>
<main>
<div class="cards" id="cards"></div>
<h2>Online play switch</h2>
<p><button id="sw" onclick="toggle()">…</button> <input id="closed" placeholder="Message kids see while it's off" size="50"></p>
<h2>Message to everyone online</h2>
<p><input id="ann" placeholder="e.g. Planet Violet restarts in 5 minutes!" size="60" maxlength="200"> <button onclick="announce()">Send</button>
<button class="alt" onclick="motd()">Set as welcome note</button></p>
<h2>Reports to check <small id="rc"></small></h2>
<table id="reports"></table>
<h2>Who's online</h2>
<table id="players"></table>
<h2>Find a player (parent requests)</h2>
<p><input id="fcode" placeholder="Friend code, e.g. ABCD-EFGH" size="24" maxlength="12"> <button onclick="find()">Find</button> <span id="found"></span></p>
<h2>Last 14 days</h2>
<table id="days"></table>
<p><button class="alt" onclick="api('/api/backup',{}).then(r=>flash('Backup saved: '+r.file))">Back up now</button></p>
</main>
<script>
const $=id=>document.getElementById(id);$('tok').value=sessionStorage.getItem('tok')||'';
function save(){sessionStorage.setItem('tok',$('tok').value);load()}
function flash(t){$('msg').textContent=t;setTimeout(()=>$('msg').textContent='',4000)}
async function api(u,b){const r=await fetch(u,{method:b?'POST':'GET',headers:{authorization:'Bearer '+$('tok').value,'content-type':'application/json'},body:b?JSON.stringify(b):undefined});if(r.status===401){flash('Wrong admin token');throw 0}return r.json()}
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const when=t=>new Date(t).toLocaleString();
async function find(){const r=await api('/api/find',{code:$('fcode').value});const f=$('found');if(r.none){f.textContent='No player with that code (maybe already deleted).';return}
f.innerHTML='<b>'+esc(r.nick)+'</b> <span class="pill">'+esc(r.code)+'</span> <small>last played '+when(r.seen)+(r.online?' · online now':'')+(r.muted_until>Date.now()?' · muted':'')+(r.banned_until>Date.now()?' · paused':'')+'</small> '+
'<button class="alt" onclick="unlock('+r.id+')">Unlock</button> <button class="red" onclick="eraseP('+r.id+')">Erase everything</button>'}
async function unlock(id){await api('/api/unmute',{id});await api('/api/unban',{id});flash('Unlocked');find()}
async function eraseP(id){if(!confirm('Erase this player and all their online data? This cannot be undone.'))return;await api('/api/erase',{id});$('found').textContent='Erased.';load()}
let open=true;
async function load(){
 const s=await api('/api/stats');open=s.open;
 $('sw').textContent=s.open?'🟢 Online play is ON · turn it off':'🔴 Online play is OFF · turn it on';$('sw').className=s.open?'red':'';
 $('cards').innerHTML=[['Online now',s.online],['CPU',s.load.cpuPct+'%'],['Memory',s.load.memMB+' MB'],['Upload',s.load.outKBs+' KB/s'],['Scientists',s.scientists],['Friendships',s.friendships],['Open reports',s.openReports]]
  .map(([k,v])=>'<div class="card"><small>'+k+'</small><div class="big">'+esc(v)+'</div></div>').join('');
 $('players').innerHTML='<tr><th>#</th><th>Nickname</th><th>Where</th><th></th></tr>'+s.players.map(p=>'<tr><td>'+p.id+'</td><td>'+esc(p.nick)+(p.muted?' <span class="pill">muted</span>':'')+(p.fo?' <span class="pill">friends only</span>':'')+'</td><td>'+esc(p.where)+'</td><td>'+acts(p.id)+'</td></tr>').join('');
 $('days').innerHTML='<tr><th>Day</th><th>Most online at once</th><th>Scientists who played</th></tr>'+s.days.map(d=>'<tr><td>'+d.day+'</td><td>'+d.peak+'</td><td>'+d.players+'</td></tr>').join('');
 const r=await api('/api/reports',{});$('rc').textContent='('+r.length+' open)';
 $('reports').innerHTML='<tr><th>When</th><th>About</th><th>Why</th><th>What they did lately</th><th></th></tr>'+r.map(x=>'<tr><td>'+when(x.at)+'<br><small>from '+esc(x.src_nick)+' · '+esc(x.place)+'</small></td><td>'+esc(x.dst_nick)+' <small>#'+x.dst+'</small></td><td>'+esc(REASONS[x.reason])+'</td><td><pre>'+esc((x.recent||[]).slice(-12).join('\\n'))+'</pre></td><td>'+acts(x.dst)+'<br><button class="alt" onclick="act(\\'/api/resolve\\','+x.id+',{action:\\'ok\\'})">Done</button></td></tr>').join('');
}
const REASONS=['Being mean with phrases or emotes','Following me after I asked them to stop','Spamming','Cheating in a race','Something else that felt wrong'];
function acts(id){return '<button class="alt" onclick="act(\\'/api/mute\\','+id+',{hours:24})">Mute 1 day</button> <button class="alt" onclick="act(\\'/api/kick\\','+id+')">Send home</button> <button class="red" onclick="if(confirm(\\'Pause online play for 7 days?\\'))act(\\'/api/ban\\','+id+',{days:7})">Pause 7 days</button> <button class="red" onclick="if(confirm(\\'Pause this player for good? Use this for anything that looks like an adult or someone trying to get a kid\\u2019s contact details.\\'))act(\\'/api/ban\\','+id+',{days:9999})">Pause for good</button>'}
async function act(u,id,extra){await api(u,Object.assign({id},extra||{}));flash('Done');load()}
async function toggle(){await api('/api/open',{open:!open,msg:$('closed').value});load()}
async function announce(){if($('ann').value)await api('/api/announce',{msg:$('ann').value});flash('Sent');$('ann').value=''}
async function motd(){await api('/api/motd',{msg:$('ann').value});flash('Welcome note set')}
if($('tok').value)load();setInterval(()=>{if($('tok').value)load().catch(()=>{})},15000);
</script></body></html>`;
