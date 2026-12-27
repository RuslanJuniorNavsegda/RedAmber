// Админ-панель RedAmber
{
const {store,esc,money,pic,card,drawing,ground}=window.RA,root=document.getElementById('admin'),q=s=>root.querySelector(s);
let D=null,tab='goods',ed=null,isNew=false,dirty=false,orders=[],find='',filt='',ofilt='',empty=false,set=null,busy=false;
const copy=o=>JSON.parse(JSON.stringify(o)),uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>b.toString(36).padStart(2,'0')).join('').slice(0,12);
const ARTS=[['hookah',0,'Кальян'],['hookah',1,'Кальян низкий'],['hookah',2,'Кальян высокий'],['bowl',0,'Чаша глиняная'],['bowl',1,'Чаша силиконовая'],['coal',0,'Уголь, много'],['coal',1,'Уголь, мало'],['stove',0,'Плитка'],['kaloud',0,'Калауд'],['hose',0,'Шланг'],['tongs',0,'Щипцы'],['tips',0,'Мундштуки'],['brush',0,'Ёршики'],['flask',0,'Колба'],['mix',0,'Банка с листом'],['mix',1,'Банка с камнями']];
const STOCK={yes:'В наличии',order:'Под заказ',no:'Нет в наличии'},ST={new:'Новый',ok:'Подтверждён',done:'Выдан',no:'Отменён'};
const SET=[
['Контакты','Показываются в подвале сайта.',[['city','Город'],['address','Адрес'],['hours','Часы работы','','Например: ежедневно 10:00-22:00'],['phone','Телефон'],['instagram','Ник в Instagram','','Без @. Сюда ведут кнопки «Написать в Direct»'],['telegram','Ник в Telegram','','Без @. Кнопки ведут сюда, если Instagram пустой']]],
['Заказы','',[['ordersOn','Принимать заказы через сайт','check'],['ordersOffText','Что показать, когда приём выключен','area'],['pickup','Самовывоз','check'],['pickupText','Условия самовывоза','area'],['delivery','Доставка','check'],['deliveryText','Условия доставки','area'],['deliveryPrice','Стоимость доставки','','Любой текст: «30 руб.» или «по согласованию»'],['minDelivery','Минимальная сумма для доставки','num','0 - без минимума'],['currency','Валюта'],['orderNote','Пояснение под формой заказа','area']]],
['Тексты сайта','',[['bar','Объявление над шапкой','','Например: «31 декабря работаем до 18:00». Пусто - не показывать'],['heroTitle','Заголовок первого экрана','area'],['heroText','Текст под заголовком','area'],['sample','Показывать пометку «Ассортимент и цены примерные»','check','Выключи, когда внесёшь реальный прайс'],['legal','Текст в подвале','area']]],
['Табак и никотин','Эти позиции выходят чёрно-белым списком по алфавиту, без фото и только с самовывозом.',[['listOn','Показывать перечень на сайте','check'],['listText','Текст рядом с перечнем','area']]],
['Поисковики и статистика','',[['seoTitle','Заголовок страницы в поиске'],['seoText','Описание в поиске','area'],['metrika','Номер счётчика Яндекс Метрики','','Только цифры. Работает на хостинге, цель заказа называется order']]]];

// ---- сообщения
const note=(t,bad)=>{let n=document.getElementById('anote');if(!n){n=document.createElement('p');n.id='anote';n.setAttribute('role','status');document.body.append(n)}n.textContent=t;n.className=bad?'bad':'';n.hidden=false;clearTimeout(note.t);note.t=setTimeout(()=>n.hidden=true,bad?8000:3000)};
const ask=(t,yes)=>new Promise(r=>{const d=document.createElement('dialog');d.className='aask';d.innerHTML=`<p>${esc(t)}</p><div><button class="b red" value="1">${esc(yes)}</button><button class="b" autofocus>Отмена</button></div>`;d.onclick=e=>{const b=e.target.closest('button');if(b){d.returnValue=b.value;d.close()}};d.onclose=()=>{d.remove();r(d.returnValue=='1')};document.body.append(d);d.showModal()});
const run=async(f,ok)=>{if(busy)return false;busy=true;root.classList.add('busy');try{await f();if(ok)note(ok);return true}catch(e){note(e.message,1);if(e.status==401)login();return false}finally{busy=false;root.classList.remove('busy')}};
const site=()=>window.RA.apply(copy(D));
const free=async()=>!dirty||await ask('Изменения не сохранены. Закрыть без сохранения?','Не сохранять');

// ---- вход
const login=(err='')=>{D=null;const s=store;let h;
if(s.mode=='static')h=`<h1>Админ-панель</h1><p>Это версия сайта без сервера: витрина работает, а сохранять товары и заказы негде. Панель заработает на хостинге с PHP.</p>`;
else if(s.mode=='db')h=`<h1>Админ-панель</h1><p>В этом предпросмотре управлять магазином может только владелец страницы, по своему аккаунту Claude.</p>`;
else h=`<h1>${s.setup?'Первый вход':'Вход в админ-панель'}</h1>${s.https?'':'<p class="warn">Сайт открыт без HTTPS: пароль может перехватить чужая сеть. Включи SSL-сертификат в панели хостинга.</p>'}<form id="alogin">${s.setup?`<p>Введи код из файла config.php и придумай пароль.</p><label>Код из config.php<input id="akey" autocomplete="off" required></label>`:''}<label>${s.setup?'Новый пароль, от 10 символов':'Пароль'}<input id="apass" type="password" autocomplete="${s.setup?'new':'current'}-password" required></label><p class="bad" role="alert">${esc(err)}</p><button class="b main">${s.setup?'Задать пароль и войти':'Войти'}</button></form>`;
root.innerHTML=`<div class="alog"><img src="img/lotus-red.webp" alt="RedAmber" width="180">${h}<a href="#top">Вернуться на сайт</a></div>`;q('#akey,#apass')?.focus()};

// ---- каркас
const fresh=()=>orders.filter(o=>o.status=='new').length;
const shell=body=>{const T=[['goods','Товары'],['cats','Категории'],['orders','Заказы'],['settings','Настройки']];
root.innerHTML=`<div class="ash"><aside><a class="alogo disp" href="#top"><img src="img/lotus-red.webp" alt="" width="52">RedAmber</a><nav aria-label="Разделы панели">${T.map(([k,n])=>`<button data-tab="${k}"${k==tab?' aria-current="page"':''}>${n}${k=='orders'&&fresh()?`<b>${fresh()}</b>`:''}</button>`).join('')}</nav><div class="aend"><a href="#top">Открыть сайт</a>${store.mode=='php'?'<button data-act="logout">Выйти</button>':''}</div></aside><section class="amain">${body}</section></div>`};
const head=(t,btn='')=>`<div class="ahead"><h1>${t}</h1>${btn}</div>`;
const show=()=>{if(ed)return editor();({goods,cats,orders:ordersV,settings})[tab]()};

// ---- товары
const catName=p=>p.listed?'Табак и никотин':D.cats.find(c=>c.id==p.cat)?.name||'Без категории';
const goodsList=()=>D.products.filter(p=>(filt==''||(filt=='_t'?p.listed:filt=='_h'?!p.on:filt=='_n'?p.stock=='no':p.cat==filt&&!p.listed))&&(p.name+' '+p.note).toLowerCase().replace(/ё/g,'е').includes(find.toLowerCase().replace(/ё/g,'е')));
const rows=()=>{const l=goodsList();q('#alist').innerHTML=l.map((p,i)=>`<li class="${p.on?'':'hid'}"><div class="th">${p.listed?'<span>18+</span>':pic(p)}</div><div class="nm"><button data-edit="${p.id}">${esc(p.name)}</button><span>${esc(catName(p))}${p.stock!='yes'?', '+STOCK[p.stock].toLowerCase():''}${p.pickup&&!p.listed?', только самовывоз':''}</span></div><strong>${money(p.price)}</strong><label class="sw"><input type="checkbox" data-on="${p.id}"${p.on?' checked':''}><i></i>На сайте</label><div class="acts"><button data-mv="${p.id}" data-d="-1" aria-label="Выше: ${esc(p.name)}"${i?'':' disabled'}>↑</button><button data-mv="${p.id}" data-d="1" aria-label="Ниже: ${esc(p.name)}"${i<l.length-1?'':' disabled'}>↓</button><button data-dup="${p.id}" aria-label="Копировать: ${esc(p.name)}">Копия</button><button data-del="${p.id}" aria-label="Удалить: ${esc(p.name)}">Удалить</button></div></li>`).join('')||`<li class="no">${D.products.length?'По этому фильтру товаров нет.':'Товаров пока нет. Нажми «Добавить товар».'}</li>`;q('#acount').textContent=`Показано ${l.length} из ${D.products.length}`};
const goods=()=>{shell(head('Товары','<button class="b main" data-act="new">Добавить товар</button>')+`<div class="afilt"><input id="afind" type="search" placeholder="Найти товар" aria-label="Найти товар" value="${esc(find)}"><select id="afilt" aria-label="Какие товары показать">${[['','Все товары'],...D.cats.map(c=>[c.id,c.name]),['_t','Табак и никотин'],['_n','Нет в наличии'],['_h','Скрытые']].map(([k,n])=>`<option value="${esc(k)}"${k==filt?' selected':''}>${esc(n)}</option>`).join('')}</select><span id="acount"></span></div><ul id="alist"></ul>`);rows()};

const blank=()=>({id:uid(),name:'',note:'',price:'',cat:D.cats.some(c=>c.id==filt)?filt:D.cats[0]?.id||'',art:'hookah',v:0,photo:'',fit:false,stock:'yes',pickup:false,fresh:false,listed:filt=='_t',on:true,pos:Math.max(0,...D.products.map(p=>p.pos))+10});
const edit=(p,n)=>{ed=copy(p);isNew=n;dirty=false;editor();scrollTo(0,0);q('#ename').focus()};
const preview=()=>{const p={...ed,name:ed.name||'Название товара',price:+String(ed.price).replace(',','.')||0};q('#eprev').innerHTML=ed.listed?`<div class="lrow"><span>${esc(p.name)}</span><b>${money(p.price)}</b></div><p class="hint">Позиция выйдет в чёрно-белом перечне, без фото и описания.</p>`:card(p,`<span class="btn add">${p.stock=='no'?'Нет в наличии':'В заказ'}</span>`)};
const editor=()=>{const p=ed;shell(`<form id="eform" novalidate>${head(isNew?'Новый товар':'Товар','<button type="button" class="b" data-act="back">К списку</button>')}<div class="ecols"><div>
<fieldset class="seg"><legend>Куда поместить</legend><label><input type="radio" name="kind" id="ek1" value=""${p.listed?'':' checked'}>Обычный каталог</label><label><input type="radio" name="kind" id="ek2" value="1"${p.listed?' checked':''}>Содержит табак или никотин</label></fieldset>
<label>Название<input id="ename" data-f="name" maxlength="120" value="${esc(p.name)}"></label>
<div class="two"><label>Цена, ${esc(D.settings.currency)}<input id="eprice" data-f="price" inputmode="decimal" value="${esc(String(p.price).replace('.',','))}"></label><label>Наличие<select id="estock" data-f="stock">${Object.entries(STOCK).map(([k,n])=>`<option value="${k}"${k==p.stock?' selected':''}>${n}</option>`).join('')}</select></label></div>
<div id="eshop"${p.listed?' hidden':''}>
<label>Категория<select id="ecat" data-f="cat">${D.cats.map(c=>`<option value="${esc(c.id)}"${c.id==p.cat?' selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
<label>Описание<textarea id="enote" data-f="note" rows="3" maxlength="400">${esc(p.note)}</textarea></label>
<div class="ph"><b>Фото</b><div id="edrop"><p>Перетащи фото сюда или выбери файл. JPG, PNG или WebP.</p><div class="dbtn"><input type="file" id="efile" accept="image/jpeg,image/png,image/webp"><label for="efile" class="b main">Выбрать файл</label><button type="button" class="b" data-act="nophoto" id="enoph"${p.photo?'':' hidden'}>Убрать фото</button></div></div><label class="ck"><input type="checkbox" id="efit" data-f="fit"${p.fit?' checked':''}>Вписать фото целиком, не обрезая края</label></div>
<fieldset class="arts"><legend>Тип товара</legend><p class="hint">Рисунок стоит на карточке, пока нет фото. По типу сайт подсказывает, чего не хватает к кальяну.</p><div>${ARTS.map(([a,v,n],i)=>`<label title="${n}"><input type="radio" name="art" id="ea${i}" value="${a}:${v}"${a==p.art&&v==p.v?' checked':''} aria-label="${n}"><span style="background:${ground(a)}">${drawing({art:a,v})}</span></label>`).join('')}</div></fieldset>
<label class="ck"><input type="checkbox" id="efresh" data-f="fresh"${p.fresh?' checked':''}>Метка «Новинка» на фото</label><label class="ck"><input type="checkbox" id="epick" data-f="pickup"${p.pickup?' checked':''}>Только самовывоз</label></div>
<label class="ck"><input type="checkbox" id="eon" data-f="on"${p.on?' checked':''}>Показывать на сайте</label>
<p class="bad" id="eerr" role="alert"></p><div class="esave"><button class="b main">${isNew?'Создать товар':'Сохранить'}</button>${isNew?'':`<button type="button" class="b red" data-del="${p.id}">Удалить</button>`}</div>
</div><div class="eside"><b>Так увидит покупатель</b><div id="eprev"></div></div></div></form>`);preview()};
const shrink=async f=>{if(!/^image\/(jpeg|png|webp)$/.test(f.type))throw Error('Подойдёт JPG, PNG или WebP. Фото с iPhone в формате HEIC сначала сохрани как JPG.');
let b;try{b=await createImageBitmap(f,{imageOrientation:'from-image'})}catch{throw Error('Файл не открылся как изображение. Попробуй другой.')}
const k=Math.min(1,1200/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.width*k));c.height=Math.max(1,Math.round(b.height*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);
const to=t=>new Promise(r=>c.toBlob(r,t,.86));let o=await to('image/webp');if(o?.type!='image/webp')o=await to('image/jpeg');return o};
const photo=f=>f&&run(async()=>{note('Загружаю фото');const id=ed.id,p=await store.upload(await shrink(f));if(ed?.id!=id)return;ed.photo=p;dirty=true;q('#enoph').hidden=false;preview()},'Фото загружено. Не забудь сохранить товар');
const saveEd=async()=>{const err=(t,i)=>{q('#eerr').textContent=t;q(i).focus()};const price=Number(String(ed.price).replace(/\s/g,'').replace(',','.'));
if(!ed.name.trim())return err('Напиши название товара.','#ename');if(String(ed.price).trim()===''||!(price>=0)||price>1e7)return err('Укажи цену числом, например 120 или 99,50.','#eprice');if(!ed.listed&&!D.cats.some(c=>c.id==ed.cat))return err('Выбери категорию.','#ecat');
const p={...ed,name:ed.name.trim(),note:ed.listed?'':ed.note.trim(),price:Math.round(price*100)/100,...(ed.listed?{cat:'',photo:'',pickup:true,fresh:false}:{})};
if(await run(async()=>{await ensure();await store.saveProduct(p)},isNew?'Товар создан':'Товар сохранён')){const i=D.products.findIndex(x=>x.id==p.id);i<0?D.products.push(p):D.products[i]=p;ed=null;dirty=false;site();goods()}};
// Если база пустая, сначала записывает стартовые данные, чтобы каталог не пропал
const ensure=async()=>{if(!empty)return;await store.saveCats(D.cats);for(const p of D.products)await store.saveProduct(p);await store.saveSettings(D.settings);empty=false};

// ---- категории
const cats=()=>{shell(head('Категории')+`<p class="hint">Порядок здесь - порядок кнопок и товаров на сайте. Пустые категории покупатель не видит.</p><ul id="clist">${D.cats.map((c,i)=>`<li><input value="${esc(c.name)}" data-cn="${i}" maxlength="60" aria-label="Название категории"><span>${D.products.filter(p=>p.cat==c.id&&!p.listed).length} шт.</span><label class="sw"><input type="checkbox" data-co="${i}"${c.on?' checked':''}><i></i>На сайте</label><div class="acts"><button data-cm="${i}" data-d="-1" aria-label="Выше: ${esc(c.name)}"${i?'':' disabled'}>↑</button><button data-cm="${i}" data-d="1" aria-label="Ниже: ${esc(c.name)}"${i<D.cats.length-1?'':' disabled'}>↓</button><button data-cd="${i}" aria-label="Удалить: ${esc(c.name)}">Удалить</button></div></li>`).join('')}</ul><form id="cform"><label>Новая категория<input id="cnew" maxlength="60"></label><button class="b main">Добавить</button></form>`)};
const saveCats=async(l,t)=>{if(await run(async()=>{await ensure();await store.saveCats(l)},t)){D.cats=l;site()}cats()};

// ---- заказы
const ordersV=()=>{const l=orders.filter(o=>!ofilt||o.status==ofilt);shell(head('Заказы','<button class="b" data-act="reload">Обновить</button>')+(store.mode=='db'?'<p class="hint">В предпросмотре сохраняются только твои пробные заказы. На хостинге сюда попадут заказы всех покупателей.</p>':'')+`<div class="afilt"><select id="ofilt" aria-label="Какие заказы показать">${[['','Все заказы'],...Object.entries(ST)].map(([k,n])=>`<option value="${k}"${k==ofilt?' selected':''}>${n}</option>`).join('')}</select></div><div id="olist">${l.map(o=>`<article class="${o.status}"><header><h2>№${o.n}</h2><time>${new Date(o.at).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}</time><select data-os="${o.n}" aria-label="Статус заказа ${o.n}">${Object.entries(ST).map(([k,n])=>`<option value="${k}"${k==o.status?' selected':''}>${n}</option>`).join('')}</select></header><ul>${o.items.map(i=>`<li><span>${esc(i.name)}, ${+i.n} шт.</span><b>${money(i.price*i.n)}</b></li>`).join('')}<li class="t"><span>Итого</span><b>${money(o.sum)}</b></li></ul><dl><dt>Покупатель</dt><dd>${esc(o.name)}</dd><dt>Контакт</dt><dd>${esc(o.contact)}</dd><dt>Получение</dt><dd>${o.way=='delivery'?'Доставка: '+esc(o.addr):'Самовывоз'}</dd>${o.note?`<dt>Комментарий</dt><dd>${esc(o.note)}</dd>`:''}</dl><button class="lnk" data-od="${o.n}">Удалить заказ</button></article>`).join('')||`<p>${orders.length?'С таким статусом заказов нет.':'Заказов пока нет. Новые появятся здесь.'}</p>`}</div>`)};
const loadOrders=()=>store.orders().then(l=>{orders=l});

// ---- настройки
const field=([k,l,t='',h=''])=>{const v=set[k],i=`id="s-${k}" data-s="${k}"`,hint=h?`<small>${esc(h)}</small>`:'';return t=='check'?`<label class="ck"><input type="checkbox" ${i}${v?' checked':''}><span>${esc(l)}${hint}</span></label>`:`<label>${esc(l)}${t=='area'?`<textarea ${i} rows="3" maxlength="1500">${esc(v)}</textarea>`:`<input ${i}${t=='num'?' inputmode="decimal"':''} maxlength="300" value="${esc(v)}">`}${hint}</label>`};
const faqV=()=>set.faq.map((f,i)=>`<div class="fq"><label>Вопрос<input id="fq${i}" data-fq="${i}" data-k="q" maxlength="200" value="${esc(f.q)}"></label><label>Ответ<textarea id="fa${i}" data-fq="${i}" data-k="a" rows="3" maxlength="2000">${esc(f.a)}</textarea></label><button type="button" class="lnk" data-fd="${i}">Удалить вопрос</button></div>`).join('');
const settings=()=>{set??=copy(D.settings);const php=store.mode=='php';shell(head('Настройки')+`<form id="sform" novalidate>${SET.map(([t,h,f])=>`<fieldset><legend>${t}</legend>${h?`<p class="hint">${h}</p>`:''}${f.map(field).join('')}</fieldset>`).join('')}<fieldset><legend>Вопросы и ответы</legend><div id="faqs">${faqV()}</div><button type="button" class="b" data-act="faq">Добавить вопрос</button></fieldset><div class="ssave"><button class="b main">Сохранить настройки</button><span id="sdirty"${dirty?'':' hidden'}>Есть несохранённые изменения</span></div></form>
<div class="sextra">${php?`<form id="nform"><h2>Уведомления в Telegram</h2><p class="hint">Создай бота в @BotFather, нажми у него Start и вставь токен. Свой ID подскажет бот вроде @userinfobot. Чтобы выключить, очисти ID чата.</p><label>Токен бота<input id="ntok" type="password" autocomplete="off" placeholder="Загружаю"></label><label>ID чата<input id="nchat"></label><button class="b">Сохранить и проверить</button></form><form id="pform"><h2>Пароль</h2><label>Текущий пароль<input id="pold" type="password" autocomplete="current-password"></label><label>Новый пароль, от 10 символов<input id="pnew" type="password" autocomplete="new-password"></label><button class="b">Сменить пароль</button></form>`:'<div><h2>Пароль и уведомления</h2><p>Здесь тебя узнаёт аккаунт Claude. Вход по паролю и уведомления о заказах в Telegram появятся после загрузки сайта на хостинг.</p></div>'}
<form id="bform"><h2>Резервная копия</h2><p class="hint">Товары, категории и настройки одним текстом. Фото и заказы не входят.</p><button type="button" class="b" data-act="export">Скопировать данные</button><label>Вставь сохранённую копию<textarea id="bdata" rows="4"></textarea></label><button class="b">Восстановить из копии</button></form></div>`);
if(php)store.call('notify').then(j=>{if(q('#nchat')){q('#nchat').value=j.chat;q('#ntok').placeholder=j.hasToken?'Сохранён, вводить заново не нужно':'123456:ABC...'}}).catch(()=>{})};
const saveSet=async()=>{const s=copy(set),m=Number(String(s.minDelivery).replace(',','.')||0);if(!(m>=0))return note('Минимальная сумма должна быть числом.',1);s.minDelivery=m;s.metrika=String(s.metrika).replace(/\D/g,'');for(const k of['instagram','telegram'])s[k]=s[k].trim().replace(/^https?:\/\/[^/]+\//,'').replace(/[/?].*$/,'').replace(/[^\w.]/g,'');
if(!s.pickup&&!s.delivery)return note('Оставь хотя бы один способ получения.',1);s.faq=s.faq.filter(f=>f.q.trim()&&f.a.trim());
if(await run(async()=>{await ensure();await store.saveSettings(s)},'Настройки сохранены')){D.settings=s;set=null;dirty=false;site();const y=scrollY;settings();scrollTo(0,y)}};
const restore=async t=>{let j;try{j=JSON.parse(t);if(!j.settings||!Array.isArray(j.cats)||!j.cats.length||!Array.isArray(j.products)||!j.products.every(p=>/^[a-z0-9]{1,24}$/.test(p.id)&&typeof p.name=='string'))throw 0}catch{return note('Это не похоже на копию данных RedAmber.',1)}
if(!await ask(`Заменить текущий каталог (${D.products.length} шт.) и настройки данными из копии (${j.products.length} шт.)?`,'Заменить'))return;
await run(async()=>{await store.saveSettings({...D.settings,...j.settings});await store.saveCats(j.cats);for(const p of j.products)await store.saveProduct({...blank(),...p});const keep=new Set(j.products.map(p=>p.id));for(const p of D.products)if(!keep.has(p.id))await store.deleteProduct(p.id)},'Данные восстановлены');
empty=false;D=await store.all();set=null;dirty=false;site();settings()};

// ---- события
const byId=id=>D.products.find(p=>p.id==id);
root.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled||busy)return;const d=b.dataset,a=d.act;
if(d.tab){if(!await free())return;ed=null;dirty=false;set=null;tab=d.tab;show();scrollTo(0,0);if(tab=='orders'&&await run(loadOrders)&&tab=='orders')ordersV()}
else if(a=='new')edit(blank(),true);
else if(d.edit)edit(byId(d.edit),false);
else if(d.dup){const p=byId(d.dup);edit({...p,id:uid(),name:p.name+' (копия)',pos:p.pos+1},true);dirty=true}
else if(d.del){const p=byId(d.del);if(await ask(`Удалить «${p.name}»? Вернуть товар не получится. Чтобы временно убрать его, выключи «На сайте».`,'Удалить')&&await run(async()=>{await ensure();await store.deleteProduct(p.id)},'Товар удалён')){D.products=D.products.filter(x=>x!=p);ed=null;dirty=false;site();goods()}}
else if(d.mv){const l=goodsList(),i=l.findIndex(p=>p.id==d.mv),o=l[i+ +d.d],p=l[i];if(!o)return;const all=copy(D.products);const fi=all.findIndex(x=>x.id==p.id),[m]=all.splice(fi,1);all.splice(all.findIndex(x=>x.id==o.id)+(d.d>0?1:0),0,m);const ch=[];all.forEach((x,k)=>{if(x.pos!=(k+1)*10){x.pos=(k+1)*10;ch.push(x)}});if(await run(async()=>{await ensure();for(const x of ch)await store.saveProduct(x)})){D.products=all;site();rows();(q(`[data-mv="${p.id}"][data-d="${d.d}"]:not(:disabled)`)||q(`[data-mv="${p.id}"]:not(:disabled)`))?.focus()}}
else if(a=='back'){if(await free()){ed=null;dirty=false;goods()}}
else if(a=='nophoto'){ed.photo='';dirty=true;b.hidden=true;q('#efile').value='';preview()}
else if(d.cm){const l=copy(D.cats),i=+d.cm;l.splice(i+ +d.d,0,l.splice(i,1)[0]);saveCats(l)}
else if(d.cd){const c=D.cats[d.cd],n=D.products.filter(p=>p.cat==c.id&&!p.listed).length;if(n)return note(`В категории «${c.name}» есть товары: ${n} шт. Сначала перенеси или удали их.`,1);if(D.cats.length<2)return note('Нужна хотя бы одна категория.',1);if(await ask(`Удалить категорию «${c.name}»?`,'Удалить'))saveCats(D.cats.filter(x=>x!=c),'Категория удалена')}
else if(d.od){const o=orders.find(x=>x.n==d.od);if(await ask(`Удалить заказ №${o.n} вместе с контактом покупателя?`,'Удалить')&&await run(()=>store.deleteOrder(o),'Заказ удалён')){orders=orders.filter(x=>x!=o);ordersV()}}
else if(a=='reload'){if(await run(loadOrders,'Список обновлён'))ordersV()}
else if(a=='faq'){set.faq.push({q:'',a:''});q('#faqs').innerHTML=faqV();mark();q('#fq'+(set.faq.length-1)).focus()}
else if(d.fd){set.faq.splice(d.fd,1);q('#faqs').innerHTML=faqV();mark()}
else if(a=='export'){const t=JSON.stringify(D);try{await navigator.clipboard.writeText(t);note('Скопировано. Сохрани текст в файл')}catch{q('#bdata').value=t;q('#bdata').select();note('Текст в поле ниже, скопируй его вручную')}}
else if(a=='logout'){if(await free()){await run(()=>store.auth('logout',{}));ed=null;set=null;dirty=false;await store.session();login()}}});
const mark=()=>{dirty=true;const m=q('#sdirty');if(m)m.hidden=false};
root.addEventListener('input',e=>{const t=e.target,d=t.dataset,v=t.type=='checkbox'?t.checked:t.value;
if(t.id=='afind'){find=t.value;rows()}else if(d.f){ed[d.f]=v;dirty=true;q('#eerr').textContent='';preview()}else if(d.s){set[d.s]=v;mark()}else if(d.fq){set.faq[d.fq][d.k]=v;mark()}});
root.addEventListener('change',async e=>{const t=e.target,d=t.dataset;
if(t.id=='afilt'){filt=t.value;rows()}
else if(t.id=='ofilt'){ofilt=t.value;ordersV();q('#ofilt').focus()}
else if(t.name=='kind'){ed.listed=!!t.value;dirty=true;q('#eshop').hidden=ed.listed;preview()}
else if(t.name=='art'){const[a,v]=t.value.split(':');ed.art=a;ed.v=+v;dirty=true;preview()}
else if(t.id=='efile'){await photo(t.files[0]);t.value=''}
else if(d.on){const p=byId(d.on),n={...p,on:t.checked};if(await run(async()=>{await ensure();await store.saveProduct(n)},n.on?'Товар на сайте':'Товар скрыт')){D.products[D.products.indexOf(p)]=n;site()}rows();q(`[data-on="${n.id}"]`)?.focus()}
else if(d.cn||d.co){const l=copy(D.cats),i=+(d.cn??d.co);if(d.cn){if(!t.value.trim()){t.value=l[i].name;return}l[i].name=t.value.trim()}else l[i].on=t.checked;saveCats(l,'Категория сохранена')}
else if(d.os){const o=orders.find(x=>x.n==d.os),s=t.value;if(await run(()=>store.setOrder(o,s),'Статус изменён'))o.status=s;ordersV();q(`[data-os="${o.n}"]`)?.focus()}});
root.addEventListener('submit',async e=>{e.preventDefault();const f=e.target.id,v=i=>q(i).value;
if(f=='alogin'){const b=e.target.querySelector('button');b.disabled=true;try{await store.auth(store.setup?'setup':'login',{key:q('#akey')?.value.trim(),password:v('#apass')});await enter()}catch(x){b.disabled=false;q('.bad').textContent=x.message;q('#apass').select()}}
if(f=='eform')saveEd();if(f=='sform')saveSet();
if(f=='cform'){const n=v('#cnew').trim();if(!n)return q('#cnew').focus();saveCats([...D.cats,{id:uid(),name:n,on:true}],'Категория добавлена')}
if(f=='bform')restore(v('#bdata'));
if(f=='nform')run(async()=>{const j=await store.call('notify',{token:v('#ntok').trim(),chat:v('#nchat').trim()});note(j.text)});
if(f=='pform')if(await run(()=>store.auth('password',{old:v('#pold'),password:v('#pnew')}),'Пароль изменён'))e.target.reset()});
root.addEventListener('dragover',e=>{if(e.target.closest('#edrop')){e.preventDefault();q('#edrop').classList.add('over')}});
root.addEventListener('dragleave',()=>q('#edrop')?.classList.remove('over'));
root.addEventListener('drop',e=>{if(e.target.closest('#edrop')){e.preventDefault();q('#edrop').classList.remove('over');photo(e.dataTransfer.files[0])}});
addEventListener('beforeunload',e=>{if(dirty&&!root.hidden)e.preventDefault()});

// ---- запуск
const enter=async()=>{D=await store.all();empty=await store.empty();try{await loadOrders()}catch{}
const dr=window.RA.draft;if(dr){window.RA.draft=null;tab=dr.tab;if(dr.ed){ed=dr.ed;isNew=dr.isNew;dirty=true}if(dr.set){set=dr.set;dirty=true}}show()};
const open=async()=>{if(D)return show();try{await store.session();store.admin?await enter():login()}catch(e){root.innerHTML=`<div class="alog"><h1>Панель не открылась</h1><p>${esc(e.message)}</p><a href="#top">Вернуться на сайт</a></div>`}};
window.RA.open=open;window.RA.getDraft=()=>D&&dirty?{tab,ed,isNew,set}:null;
// Уход на сайт с несохранёнными правками: сначала вопрос
window.RA.leave=()=>{if(!dirty)return true;const to=location.hash;location.hash='#admin';free().then(ok=>{if(ok){dirty=false;ed=null;set=null;location.hash=to||'#top'}});return false};
open();
}
