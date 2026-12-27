{
const $=i=>document.getElementById(i),all=s=>document.querySelectorAll(s),store=window.RA_STORE;
let S=window.RA_DEFAULTS.settings,CATS=[],GOODS=[],LISTED=[],byId={};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const money=n=>{const[a,b]=(Math.round(n*100)/100).toFixed(2).split('.');return a.replace(/\B(?=(\d{3})+$)/g,'\u00a0')+(b=='00'?'':','+b)+'\u00a0'+S.currency};
const norm=t=>t.toLowerCase().replace(/ё/g,'е');
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const txt=s=>esc(s).replace(/(\d) /g,'$1\u00a0');
let step=1,only=null,cart={},cat='all',want=get('ra-cart')||{},settled=false;
const load=c=>{cart={};for(const k in c||{})if(byId[k]&&byId[k].stock!='no'&&c[k]>0)cart[k]=Math.min(99,c[k]|0)};

// постер
$('rays').innerHTML=Array.from({length:18},(_,i)=>{const a=i*Math.PI/9,r=i%2?235:215;return`<path d="M${Math.cos(a)*188} ${Math.sin(a)*188}L${Math.cos(a)*r} ${Math.sin(a)*r}"/>`}).join('');
const flower=([x,y,s])=>`<g transform="translate(${x} ${y}) scale(${s})">${[0,72,144,216,288].map(a=>`<path transform="rotate(${a})" d="M0 0C-13 -9 -11 -24 -3 -25L0 -21L3 -25C11 -24 13 -9 0 0" fill="#d8141c" stroke="#17110d" stroke-width="1.6"/>`).join('')}<circle r="4" fill="#ecd3a6"/></g>`;
$('sakura').innerHTML=[[60,62,1.1],[150,116,1],[185,72,.8],[300,124,1.1],[258,84,.9],[345,60,1.2],[440,18,.9],[400,28,.7],[480,48,1],[560,66,.8],[110,88,.7],[620,150,.5],[520,130,.45],[40,150,.5]].map(flower).join('');

// Экономный режим для слабых устройств и пауза анимации, когда первый экран не виден
const root=document.documentElement,hero=document.querySelector('.hero');if(navigator.connection?.saveData||navigator.deviceMemory<=1||navigator.deviceMemory<=2&&navigator.hardwareConcurrency<=2)root.classList.add('lite');
if(window.IntersectionObserver)new IntersectionObserver(e=>hero.classList.toggle('rest',!e[0].isIntersecting)).observe(hero);

// рисунки товаров
const K='#17110d',R='#d8141c',P='#f3e3c3';
const cube=(x,y,s,c=R)=>`<g transform="translate(${x} ${y}) scale(${s})" stroke="${K}" stroke-width="3" stroke-linejoin="round"><path d="M0-22L22-11L0 0L-22-11Z" fill="${c}"/><path d="M-22-11L0 0V24L-22 13Z" fill="${c}"/><path d="M22-11L0 0V24L22 13Z" fill="${K}"/></g>`;
const art={
hookah:v=>{const t=[42,80,34][v]||42,b=184;return`<path d="M118 ${t+62}C200 ${t+10} 225 ${t+110} 168 ${t+100}S60 ${t+30} 46 ${t+84}" fill="none" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M46 ${t+84}l-5 22" stroke="${P}" stroke-width="6" stroke-linecap="round"/><path d="M111 ${t+22}h18v${b-t-82}h-18z" fill="${v==2?'#8a4a22':K}"/><path d="M84 ${t+30}h72l-10 8h-52z" fill="${K}"/><path d="M98 ${t}h44q-2 24-14 26h-16q-12-2-14-26z" fill="${K}"/>${cube(110,t-6,.42)}${cube(130,t-6,.42)}<path d="${['M108 118h24c0 22 34 26 34 50q0 16-14 16h-64q-14 0-14-16c0-24 34-28 34-50z','M106 140h28q34 10 26 44h-80q-8-34 26-44z','M106 112h28c-4 30 18 40 26 72h-80c8-32 30-42 26-72z'][v]}" fill="${v==1?K:R}" stroke="${K}" stroke-width="4"/><path d="M88 172q-2-12 10-22" fill="none" stroke="${P}" stroke-width="4" stroke-linecap="round"/>`},
bowl:v=>v?`<path d="M62 62h116q-4 62-40 70v44h-36v-44q-36-8-40-70z" fill="${R}" stroke="${K}" stroke-width="5"/><ellipse cx="120" cy="62" rx="58" ry="15" fill="${K}"/><ellipse cx="120" cy="64" rx="42" ry="9" fill="#9db7bd"/><path d="M80 86q6 24 20 32" stroke="${P}" stroke-width="5" fill="none" stroke-linecap="round"/>`:`<path d="M58 60h124q0 48-42 64l8 56h-56l8-56q-42-16-42-64z" fill="#9c4a26" stroke="${K}" stroke-width="5"/><ellipse cx="120" cy="60" rx="62" ry="17" fill="${K}"/><path d="M106 60q0-16 14-16t14 16z" fill="#9c4a26" stroke="${K}" stroke-width="4"/><path d="M76 86q8 18 24 26M98 146h44" stroke="${P}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
coal:v=>v?cube(94,138,1.5,'#4a3a30')+cube(154,138,1.5,'#4a3a30')+cube(124,92,1.5):cube(74,146,1.5,'#4a3a30')+cube(136,146,1.5)+cube(104,98,1.5)+cube(164,98,1.5,'#4a3a30')+cube(134,52,1.5),
stove:()=>`<path d="M50 104h140l12 66H38z" fill="${K}"/><ellipse cx="120" cy="104" rx="70" ry="24" fill="${K}"/><g fill="none" stroke="${R}" stroke-width="6"><ellipse cx="120" cy="103" rx="54" ry="17"/><ellipse cx="120" cy="103" rx="36" ry="11"/><ellipse cx="120" cy="103" rx="17" ry="5"/></g><circle cx="120" cy="150" r="9" fill="${P}"/>${cube(104,76,.8)}${cube(140,78,.8)}`,
kaloud:()=>`<path d="M56 118h128l-14 44H70z" fill="#c9c4b8" stroke="${K}" stroke-width="5"/><ellipse cx="120" cy="118" rx="64" ry="18" fill="#e9e4d8" stroke="${K}" stroke-width="5"/><path d="M66 92q0-32 54-32t54 32q0 18-54 18T66 92z" fill="${K}"/><path d="M112 46h16v18h-16zM174 88l34-10" stroke="${K}" stroke-width="8" stroke-linecap="round"/><g stroke="${R}" stroke-width="6" stroke-linecap="round"><path d="M88 88l10-10M112 84V74M136 84V74M154 88l-8-10"/></g>`,
hose:()=>`<g fill="none" stroke-linecap="round"><path d="M48 168C20 60 120 20 160 74S140 178 96 142S130 60 196 120" stroke="${K}" stroke-width="17"/><path d="M50 150C36 72 112 40 148 78" stroke="#6b5a4d" stroke-width="4"/><path d="M192 116l24 28" stroke="${P}" stroke-width="11"/><path d="M48 160l2 16" stroke="${R}" stroke-width="22"/></g>`,
tongs:()=>`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M106 40Q74 84 92 128L110 158M134 40Q166 84 148 128L130 158" stroke="${K}" stroke-width="13"/><path d="M104 44Q120 18 136 44" stroke="${K}" stroke-width="13"/><path d="M96 66Q86 92 94 116" stroke="${P}" stroke-width="3.5"/></g>${cube(120,160,.85)}`,
tips:()=>[[70,-14,P],[104,-4,R],[138,6,P],[172,16,R]].map(([x,a,c])=>`<g transform="translate(${x} 105) rotate(${a})" stroke="${K}" stroke-width="4"><path d="M-9-52h18l-2 62h-14z" fill="${c}"/><path d="M-13 10h26l-6 44h-14z" fill="${c}"/><path d="M-10 10h20" /></g>`).join(''),
brush:()=>[[82,-12,1],[156,12,.78]].map(([x,a,s])=>`<g transform="translate(${x} 104) rotate(${a}) scale(${s})" stroke-linecap="round"><path d="M0-78V74" stroke="${K}" stroke-width="7"/><path d="${Array.from({length:15},(_,i)=>{const w=9+17*Math.sin((i+1)*Math.PI/16),y=-74+i*6;return`M${-w} ${y+4}L0 ${y}L${w} ${y+4}`}).join('')}" fill="none" stroke="${x<100?R:K}" stroke-width="4"/><circle cy="80" r="9" fill="none" stroke="${K}" stroke-width="6"/></g>`).join(''),
flask:()=>`<path d="M100 34h40v36c0 26 50 36 50 82q0 32-26 32H76q-26 0-26-32c0-46 50-56 50-82z" fill="#9db7bd" stroke="${K}" stroke-width="5"/><path d="M54 140q34-14 66 0t66 0q8 40-22 42H76q-28-2-22-42z" fill="${R}"/><path d="M92 34h56" stroke="${K}" stroke-width="12" stroke-linecap="round"/><path d="M66 128q6-24 26-38" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`,
mix:v=>`<path d="M62 72h116v100q0 12-12 12H74q-12 0-12-12z" fill="${P}" stroke="${K}" stroke-width="5"/><path d="M54 44h132v30H54z" fill="${K}"/><path d="M62 100h116v54H62z" fill="${v?'#2d4a57':'#59663f'}"/>${v?'<g fill="#ecd3a6"><circle cx="100" cy="128" r="11"/><circle cx="126" cy="121" r="8"/><circle cx="141" cy="136" r="10"/></g>':'<path d="M92 142q4-36 56-34q-6 40-56 34zm0 0l34-22" fill="#ecd3a6" stroke="#17110d" stroke-width="3"/>'}`};
const ground=a=>a=='bowl'?'#2d4a57':['coal','stove','mix'].includes(a)?'#dcb981':'#ecd3a6',sun=a=>['coal','stove','mix'].includes(a)?'#f3e3c3':'#dcb981';
const drawing=g=>`<svg viewBox="0 0 240 204" aria-hidden="true"><circle cx="120" cy="106" r="92" fill="${sun(g.art)}"/>${(art[g.art]||art.mix)(+g.v||0)}</svg>`;
const pic=g=>{const u=store.photo(g.photo);return u?`<div class="pic photo${g.fit?' whole':''}"><img src="${esc(u)}" alt="${esc(g.name)}" loading="lazy"></div>`:`<div class="pic" style="--c:${ground(g.art)}">${drawing(g)}</div>`};

const ctl=g=>cart[g.id]?`<span class="qty"><button type="button" data-dec="${g.id}" aria-label="Убрать одну: ${esc(g.name)}">−</button><output>${cart[g.id]}</output><button type="button" data-inc="${g.id}" aria-label="Добавить ещё: ${esc(g.name)}">+</button></span>`:g.stock=='no'?`<span class="btn add off">Нет в наличии</span>`:`<button class="btn add" type="button" data-inc="${g.id}" aria-label="В заказ: ${esc(g.name)}">В заказ</button>`;
const tags=g=>(g.fresh?'<span class="tag new">Новинка</span>':'')+(g.stock=='no'?'<span class="tag">Нет в наличии</span>':g.stock=='order'?'<span class="tag">Под заказ</span>':g.pickup?'<span class="tag">Только самовывоз</span>':'');
const tagged=g=>pic(g).replace(/<\/div>$/,tags(g)+'</div>');
const card=(g,c=ctl(g))=>`<article class="item${g.stock=='no'?' sold':''}" data-card="${g.id}">${tagged(g)}<div class="txt"><h3><button type="button" data-open="${g.id}">${txt(g.name)}</button></h3><p>${txt(g.note)}</p><div class="buy"><span class="price disp">${money(g.price)}</span><span data-ctl="${g.id}">${c}</span></div></div></article>`;
const tabs=()=>$('tabs').innerHTML=(only?`<button type="button" class="one" data-only="" aria-label="Снять фильтр: ${only[1]}">${only[1]} ×</button>`:'')+[{id:'all',name:'Всё'},...CATS.filter(c=>GOODS.some(g=>g.cat==c.id))].map(c=>`<button type="button" data-cat="${esc(c.id)}" aria-pressed="${!only&&c.id==cat}">${esc(c.name)}</button>`).join('');
const grid=()=>{const q=norm($('q').value).split(/\s+/).filter(Boolean),hit=t=>q.every(w=>norm(t).includes(w)),by=$('sort').value,ci=g=>CATS.findIndex(c=>c.id==g.cat);
let l=GOODS.filter(g=>(only?g.art==only[0]:cat=='all'||g.cat==cat)&&hit(g.name+' '+g.note)).sort((a,b)=>by?(by=='up'?a.price-b.price:b.price-a.price):ci(a)-ci(b)||a.pos-b.pos);
$('grid').innerHTML=l.map(g=>card(g)).join('');
$('none').hidden=l.length>0;$('also').hidden=!(q.length&&LISTED.some(g=>hit(g.name)))};

// Метки на кальяне и плитки категорий
const SPOTS=[['coal','Уголь',73,6,'r'],['bowl','Чаши',21,12.5,'l'],['hookah','Кальяны',24,52,''],['hose','Шланги',76,49,''],['flask','Колбы',88,86,'r']];
const TONES=[['#a80d14','#fff'],['#2d4a57','#fff'],['#17110d','#fff'],['#59663f','#fff'],['#ecd3a6','#17110d']];
const count=n=>{const a=n%10,b=n%100;return n+' '+(a==1&&b!=11?'товар':a>1&&a<5&&(b<12||b>14)?'товара':'товаров')};
const scenery=()=>{$('spots').innerHTML=SPOTS.filter(s=>GOODS.some(g=>g.art==s[0])).map(s=>`<button type="button" class="${s[4]}" data-only="${s[0]}" style="--x:${s[2]}%;--y:${s[3]}%">${s[1]}</button>`).join('');
const l=CATS.map(c=>[c,GOODS.filter(g=>g.cat==c.id).sort((a,b)=>a.pos-b.pos)]).filter(x=>x[1].length);
$('tiles').hidden=l.length<2;$('tiles').innerHTML=l.map(([c,g],i)=>{const[t,o]=TONES[i%5];return`<button type="button" data-tile="${esc(c.id)}" style="--t:${t};--on:${o}">${drawing(g[0])}<span><b>${esc(c.name)}</b>${count(g.length)}</span></button>`}).join('')};
const toShop=()=>{$('q').value='';tabs();grid();$('catalog').scrollIntoView()};

// Просмотр товара
const PAIR={hookah:['bowl','coal','kaloud','tongs'],bowl:['kaloud','coal'],coal:['stove','tongs','kaloud'],stove:['coal','tongs'],kaloud:['bowl','coal'],hose:['tips'],tips:['hose'],tongs:['coal','stove'],brush:['flask'],flask:['brush'],mix:['bowl','coal']};
let shown=null;const product=id=>{const g=byId[id];if(!g||g.listed)return;shown=id;const fit=(PAIR[g.art]||[]).map(a=>GOODS.find(x=>x.art==a&&x.id!=id&&x.stock=='yes')).filter(Boolean).slice(0,3);
const way=[S.pickup&&'самовывоз',S.delivery&&!g.pickup&&'доставка'].filter(Boolean).join(' или ');
$('prod').innerHTML=`<div class="pv">${tagged(g)}<div><button class="x" type="button" data-shut aria-label="Закрыть">×</button><h2 id="pt">${txt(g.name)}</h2><p>${txt(g.note)}</p><dl><dt>Наличие</dt><dd>${{yes:'В наличии',order:'Под заказ',no:'Нет в наличии'}[g.stock]||'В наличии'}</dd>${way?`<dt>Получение</dt><dd>${way[0].toUpperCase()+way.slice(1)}</dd>`:''}</dl><span class="price disp">${money(g.price)}</span><span data-ctl="${g.id}">${ctl(g)}</span>${fit.length?`<div class="fit"><b>Подойдёт к этому товару</b>${fit.map(x=>`<div>${pic(x)}<span>${txt(x.name)}<br>${money(x.price)}</span><button type="button" data-inc="${x.id}" aria-label="Добавить в заказ: ${esc(x.name)}">+</button></div>`).join('')}</div>`:''}</div></div>`;
if(!$('prod').open)$('prod').showModal();$('prod').scrollTop=0};

const NEED=[['coal','уголь'],['tongs','щипцы'],['stove','плитка'],['bowl','чаша'],['kaloud','калауд']];
const total=()=>Object.entries(cart).reduce((s,[k,n])=>s+byId[k].price*n,0);
const draw=()=>{if(settled)put('ra-cart',cart);const ids=Object.keys(cart),has=ids.length>0;
all('.cnt').forEach(e=>e.textContent=ids.reduce((s,k)=>s+cart[k],0));
all('#site [data-ctl],#prod [data-ctl]').forEach(e=>e.innerHTML=byId[e.dataset.ctl]?ctl(byId[e.dataset.ctl]):'');
$('empty').hidden=has||!$('done').hidden;$('form').hidden=!has||!$('done').hidden;
$('lines').innerHTML=ids.map(k=>`<div class="line"><b>${txt(byId[k].name)}</b><span>${money(byId[k].price*cart[k])}</span><span></span>${ctl(byId[k])}</div>`).join('');
const arts=ids.map(k=>byId[k].art),miss=arts.includes('hookah')?NEED.filter(n=>!arts.includes(n[0])).map(n=>[GOODS.find(g=>g.art==n[0]&&g.stock=='yes'),n[1]]).filter(n=>n[0]):[];
$('need').innerHTML=miss.length?`<div class="need">К кальяну ещё понадобятся:<div>${miss.map(([g,n])=>`<button type="button" data-inc="${g.id}">+ ${n}, ${money(g.price)}</button>`).join('')}</div></div>`:'';
$('total').textContent=money(total());if(!has)step=1;$('cart').dataset.step=!$('done').hidden?3:has?step:0;
const pick=ids.some(k=>byId[k].listed||byId[k].pickup),clash=pick&&!S.pickup;
$('w2').disabled=pick||!S.delivery;$('w1').disabled=!S.pickup;$('w2').parentNode.hidden=!S.delivery;$('w1').parentNode.hidden=!S.pickup;
$('why').hidden=!pick||!S.delivery;if(pick&&$('w2').checked||!S.delivery)$('w1').checked=true;else if(!S.pickup)$('w2').checked=true;
$('addrbox').hidden=!$('w2').checked;
const off=!S.ordersOn||clash;$('send').disabled=$('next').disabled=off;if(off){$('err').textContent=S.ordersOn?'Эти товары выдаём только в магазине, а самовывоз сейчас отключён.':S.ordersOffText;$('err').hidden=false}};

// Данные из админ-панели на страницу
const put1=(id,t)=>$(id).textContent=t;
const apply=d=>{S=d.settings;CATS=d.cats.filter(c=>c.on);const live=d.products.filter(g=>g.on);
LISTED=S.listOn?live.filter(g=>g.listed):[];GOODS=live.filter(g=>!g.listed&&CATS.some(c=>c.id==g.cat));byId={};[...GOODS,...LISTED].forEach(g=>byId[g.id]=g);
if(cat!='all'&&!GOODS.some(g=>g.cat==cat))cat='all';load({...want,...cart});
document.title=S.seoTitle||'RedAmber';document.querySelector('meta[name=description]').content=S.seoText;
for(const i of['heroTitle','heroText','listText','pickupText','deliveryText','legal'])put1(i,S[i]);
put1('bar',S.bar);$('bar').hidden=!S.bar;
$('list').hidden=$('navlist').hidden=!LISTED.length;$('way1').hidden=!S.pickup;$('way2').hidden=!S.delivery;
put1('deliveryCost',[S.deliveryPrice&&'Стоимость: '+S.deliveryPrice,S.minDelivery>0&&'Минимальная сумма: '+money(S.minDelivery)].filter(Boolean).join('. '));
$('faq').innerHTML=S.faq.map((f,i)=>`<details${i?'':' open'}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('');$('help').hidden=!S.faq.length;
$('rows').innerHTML=[...LISTED].sort((a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true})).map(g=>`<div class="row"><div>${esc(g.name)}</div><span>${money(g.price)}</span><span data-ctl="${g.id}"></span></div>`).join('');
const ig=S.instagram,tg=S.telegram,url=ig?'https://ig.me/m/'+encodeURIComponent(ig):tg?'https://t.me/'+encodeURIComponent(tg):'',where=ig?'Direct':'Telegram';
all('[data-ig]').forEach(a=>{a.hidden=!url;if(url){a.href=url;a.target='_blank';a.rel='noopener';a.textContent=(a.dataset.ig||'Написать в')+' '+where}});
all('[data-sample]').forEach(e=>e.hidden=!S.sample);
const link=(u,n)=>`<a href="${u+encodeURIComponent(n)}" target="_blank" rel="noopener">@${esc(n)}</a>`;
$('facts').innerHTML=[['Город',S.city],['Адрес',S.address||(url&&'уточни в '+where)],['Часы работы',S.hours||(url&&'уточни в '+where)],['Телефон',S.phone&&`<a href="tel:${esc(S.phone.replace(/[^+\d]/g,''))}">${esc(S.phone)}</a>`,1],['Instagram',ig&&link('https://www.instagram.com/',ig),1],['Telegram',tg&&link('https://t.me/',tg),1]].filter(r=>r[1]).map(r=>`<dt>${r[0]}</dt><dd>${r[2]?r[1]:esc(r[1])}</dd>`).join('');
const save=store.canOrder;put1('step2',save?'Оставь имя и контакт. Магазин увидит состав и сумму заказа.':`Сайт соберёт готовое сообщение. Вставь его в чат с магазином.`);
put1('send',save?'Оформить заказ':'Собрать сообщение');$('contactbox').hidden=!save;put1('orderNote',S.orderNote);$('orderNote').hidden=!save||!S.orderNote;
$('docklist').hidden=!LISTED.length;if(only&&!GOODS.some(g=>g.art==only[0]))only=null;if($('prod').open)$('prod').close();
$('err').hidden=true;scenery();tabs();grid();draw()};

let tm;const say=(g,fresh)=>{$('live').textContent=cart[g.id]?`${g.name}: ${cart[g.id]} шт. в заказе`:`${g.name}: убрано из заказа`;clearTimeout(tm);$('toast').hidden=!fresh||$('cart').open||$('prod').open;if(!$('toast').hidden){$('tt').textContent='Добавлено в заказ';tm=setTimeout(()=>$('toast').hidden=true,4000)}};
document.addEventListener('click',e=>{const p=e.target.closest('.item .pic');if(p&&!p.closest('#admin'))return product(p.parentNode.dataset.card);const b=e.target.closest('button');if(!b||b.closest('#admin'))return;const d=b.dataset;
if(d.open)return product(d.open);if('shut'in d)return $('prod').close();
if(d.tile){only=null;cat=d.tile;return toShop()}
if('only'in d){const s=SPOTS.find(s=>s[0]==d.only);only=s?[s[0],s[1]]:null;cat='all';if(s)return toShop();tabs();grid();return document.querySelector('[data-cat=all]').focus()}
if(d.inc||d.dec){const id=d.inc||d.dec,box=b.closest('[data-ctl],.line,.need,.fit'),inP=$('prod').open&&!$('cart').open,scope=inP?(box?.dataset.ctl?`#prod [data-ctl="${id}"] `:'#prod .fit '):box?.dataset.ctl?`#site [data-ctl="${id}"] `:'#lines ';const fresh=d.inc&&!cart[id];cart[id]=Math.min(99,(cart[id]||0)+(d.inc?1:-1));if(cart[id]<1){delete cart[id];delete want[id]}$('done').hidden=true;$('err').hidden=true;draw();say(byId[id],fresh);(document.querySelector(`${scope}[data-${d.dec&&cart[id]?'dec':'inc'}="${id}"]`)||$('close')).focus({preventScroll:true})}
if(d.cat){only=null;cat=d.cat;tabs();grid();document.querySelector(`[data-cat="${cat}"]`).focus()}});
$('q').oninput=$('sort').onchange=grid;$('reset').onclick=()=>{$('q').value='';only=null;cat='all';tabs();grid();$('q').focus()};
$('go').onclick=()=>{$('cart').close();$('catalog').scrollIntoView()};
const wipe=()=>{cart={};want={};draw()};$('clear').onclick=()=>{wipe();$('go').focus()};
addEventListener('storage',e=>{if(e.key=='ra-cart'){want={};load(get('ra-cart'));$('done').hidden=true;draw()}});
$('form').oninput=()=>{if(!$('send').disabled)$('err').hidden=true;['name','addr','contact'].forEach(i=>$(i).removeAttribute('aria-invalid'))};
$('prod').onclick=e=>{if(e.target==$('prod'))$('prod').close()};$('prod').addEventListener('close',()=>document.querySelector(`#grid [data-open="${shown}"]`)?.focus({preventScroll:true}));
const go=n=>{step=n;$('err').hidden=true;draw();$('cart').scrollTop=0;(n==2?$('w1').disabled?$('w2'):$('w1'):$('next')).focus({preventScroll:true})};$('next').onclick=()=>go(2);$('prev').onclick=()=>go(1);
$('open').onclick=$('open2').onclick=$('topen').onclick=()=>{$('toast').hidden=true;$('cart').showModal();$('cart').scrollTop=0};$('close').onclick=()=>$('cart').close();
$('cart').onclick=e=>{if(e.target==$('cart'))$('cart').close()};
$('cart').addEventListener('close',()=>{if(!$('fin').hidden){$('fin').hidden=true;$('done').hidden=true;draw()}});$('fin').onclick=()=>$('cart').close();
$('w1').onchange=$('w2').onchange=()=>$('addrbox').hidden=!$('w2').checked;
const fail=(t,i)=>{$('err').textContent=t;$('err').hidden=false;if(i){$(i).setAttribute('aria-invalid',true);$(i).focus()}};
$('form').onsubmit=async e=>{e.preventDefault();if(step==1)return go(2);const del=$('w2').checked,v=i=>$(i).value.trim(),save=store.canOrder;
if(!v('name'))return fail('Напиши имя: на него оформят бронь.','name');
if(save&&v('contact').length<4)return fail('Оставь телефон или ник, чтобы магазин мог ответить.','contact');
if(del&&!v('addr'))return fail('Укажи адрес доставки.','addr');
if(del&&total()<S.minDelivery)return fail(`Доставка от ${money(S.minDelivery)}. Добавь товары или выбери самовывоз.`);
const items=Object.entries(cart).map(([id,n])=>({id,n,name:byId[id].name,price:byId[id].price})),sum=total();
$('msg').value=['Здравствуйте! Заказ с сайта RedAmber:','',...items.map(i=>`- ${i.name}, ${i.n} шт. - ${money(i.price*i.n)}`),'',`Итого: ${money(sum)}`,del?`Доставка: ${v('addr')}`:'Самовывоз',`Имя: ${v('name')}`,...(v('note')?[`Комментарий: ${v('note')}`]:[])].join('\n');
let n=0;if(save){$('send').disabled=true;put1('send','Отправляю');try{n=await store.order({name:v('name'),contact:v('contact'),way:del?'delivery':'pickup',addr:del?v('addr'):'',note:v('note'),website:$('site2').value,sum,items:items.map(({id,n})=>({id,n}))},{items,sum,currency:S.currency})}catch(x){fail(x.message);return}finally{$('send').disabled=false;put1('send','Оформить заказ')}}
$('okh').hidden=!n;put1('okh',`Заказ №${n} принят`);put1('okt',n?'Магазин проверит наличие и свяжется с тобой. Копию заказа можно сохранить.':'Сообщение готово, но ещё не отправлено. Скопируй его и вставь в чат с магазином.');
$('back').hidden=!!n;$('fin').hidden=!n;$('done').hidden=false;$('copy').textContent='Скопировать заказ';if(n){$('note').value='';window.ym&&S.metrika&&ym(+S.metrika,'reachGoal','order');step=1;wipe()}else draw();$('cart').scrollTop=0;(n?$('fin'):$('copy')).focus()};
$('back').onclick=()=>{$('done').hidden=true;draw()};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('msg').value);$('copy').textContent='Скопировано'}catch{$('msg').focus();$('msg').select();$('copy').textContent='Текст выделен, скопируй вручную'}};

// 18+ и админ-панель
let adult=get('ra-18'),adminJs;const isAdmin=()=>location.hash=='#admin';
$('gate').addEventListener('cancel',e=>e.preventDefault());$('gate').addEventListener('close',()=>{if(!adult&&!isAdmin())$('gate').showModal()});
$('oops').onclick=()=>{$('deny').hidden=true;$('ask').hidden=false;$('yes').focus()};
$('yes').onclick=()=>{adult=1;put('ra-18',1);$('gate').close()};$('no').onclick=()=>{$('ask').hidden=true;$('deny').hidden=false};
const route=()=>{const a=isAdmin();$('site').hidden=a;$('admin').hidden=!a;if(a){$('toast').hidden=true;['cart','gate','prod'].forEach(i=>$(i).open&&$(i).close());scrollTo(0,0);
if(!adminJs){adminJs=1;$('admin').innerHTML='<p class="aload">Открываю панель</p>';const l=document.createElement('link');l.rel='stylesheet';l.href='css/admin.css';document.head.append(l);const s=document.createElement('script');s.src='js/admin.js';s.onerror=()=>{adminJs=0;$('admin').innerHTML='<p class="aload">Панель не загрузилась. Обнови страницу.</p>'};document.body.append(s)}else window.RA.open?.()}
else if(!adult&&!$('gate').open)$('gate').showModal()};
addEventListener('hashchange',()=>{const was=!$('admin').hidden;if(was&&!isAdmin()&&window.RA.leave&&!window.RA.leave()){return}route();if(was&&!isAdmin())document.getElementById(location.hash.slice(1))?.scrollIntoView()});
window.RA={store,esc,money,pic,card,drawing,ground,apply,route,draft:null};

const F=['name','contact','addr','note','q','sort'];
const start=async d=>{if(d?.cart)want=d.cart;if(d?.cat)cat=d.cat;if(d?.step)step=d.step;if(d?.f)F.forEach(i=>$(i).value=d.f[i]||'');if(d?.del)$('w2').checked=true;if(d?.ok)adult=1;if(d?.draft)window.RA.draft=d.draft;route();
$('grid').innerHTML='<p>Загружаю каталог</p>';
const late=setTimeout(()=>apply(JSON.parse(JSON.stringify(window.RA_DEFAULTS))),2500);
let data;try{data=await store.load()}catch{data=JSON.parse(JSON.stringify(window.RA_DEFAULTS))}clearTimeout(late);settled=true;apply(data);
if(d?.open&&!isAdmin())$('cart').showModal();
if(store.mode=='php'&&/^\d+$/.test(S.metrika)){window.ym=window.ym||function(){(ym.a=ym.a||[]).push(arguments)};ym.l=Date.now();const s=document.createElement('script');s.async=true;s.src='https://mc.yandex.ru/metrika/tag.js';document.head.append(s);ym(+S.metrika,'init',{clickmap:true,trackLinks:true,accurateTrackBounce:true})}};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({cart,cat,step,del:$('w2').checked,open:$('cart').open,ok:!!adult,draft:window.RA.getDraft?.()||null,f:Object.fromEntries(F.map(i=>[i,$(i).value]))}));
hot?.ready?hot.ready(start):start(hot?.data);
}
