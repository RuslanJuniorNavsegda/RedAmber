// Хранилище данных. На хостинге - api.php, в предпросмотре Claude - его база, иначе - стартовые данные.
window.RA_STORE=(()=>{
const clone=o=>JSON.parse(JSON.stringify(o)),D=window.RA_DEFAULTS;
const s={mode:'static',admin:false,setup:false,token:'',https:true,canOrder:false};
const api=async(a,body,raw)=>{
  const o=body===undefined?{}:{method:'POST',body:raw?body:JSON.stringify(body),headers:{'Content-Type':raw?body.type:'application/json','X-RA-Token':s.token}};
  let r,j;try{r=await fetch('api.php?a='+a,{credentials:'same-origin',cache:'no-store',...o})}catch{throw Error('Нет связи с сервером. Проверь интернет и повтори.')}
  try{j=await r.json()}catch{throw Error('Сервер ответил с ошибкой. Проверь, что на хостинге включён PHP 7.4 или новее.')}
  if(r.status==401)s.admin=false;
  if(!r.ok)throw Object.assign(Error(j.error||'Не получилось выполнить действие.'),{status:r.status});
  return j};
let db,assets,ready;
const bad=e=>Error(/permission|denied|forbidden/i.test(e?.code+' '+e?.message)?'Менять данные может только владелец страницы.':'Не сохранилось: '+(e?.message||'нет связи')+'. Повтори ещё раз.');
const w=async f=>{try{return await f()}catch(e){throw bad(e)}};
const full=d=>({settings:{...clone(D.settings),...d.settings},cats:d.cats||clone(D.cats),products:(d.products||[]).sort((a,b)=>a.pos-b.pos)});
const readDb=async()=>{const[c,k,p]=await Promise.all([db.doc('config/settings').get(),db.doc('config/cats').get(),db.collection('products').get()]);
  if(!c.exists)return null; // настройки записываются последними: без них каталог ещё не создан
  return full({settings:c.exists?c.data():{},cats:k.exists?clone(k.data().list):null,products:p.docs.map(x=>clone(x.data()))})};
// Определяет режим и возвращает данные сайта
s.load=()=>ready??=(async()=>{
  if(window.claude?.use){
    db=await window.claude.use('db');if(!db)return full(clone(D));
    s.mode='db';const user=await window.claude.use('user');s.admin=!!(await user?.canEdit?.());s.canOrder=s.admin;
    if(s.admin)assets=await window.claude.use('assets');
    return await readDb()||full(clone(D))}
  if(/^http/.test(location.protocol)){
    try{const j=window.RA_DATA||await api('public');s.mode='php';s.canOrder=true;return full(j)}catch{}}
  return full(clone(D))})();
s.session=async()=>{await s.load();if(s.mode=='php'){const j=await api('session');Object.assign(s,j)}return s};
s.all=async()=>s.mode=='php'?full(await api('all')):await readDb()||full(clone(D));
s.empty=async()=>s.mode=='db'&&!(await readDb());
s.auth=async(a,body)=>Object.assign(s,await api(a,body));
s.call=api;
s.saveProduct=p=>s.mode=='php'?api('product',p):w(()=>db.doc('products/'+p.id).set(clone(p)));
s.deleteProduct=id=>s.mode=='php'?api('product-delete',{id}):w(()=>db.doc('products/'+id).delete());
s.saveSettings=v=>s.mode=='php'?api('settings',v):w(()=>db.doc('config/settings').set(clone(v)));
s.saveCats=v=>s.mode=='php'?api('cats',{list:v}):w(()=>db.doc('config/cats').set({list:clone(v)}));
s.upload=async b=>{if(s.mode=='php')return(await api('upload',b,true)).photo;if(!assets)throw Error('Загрузка фото сейчас недоступна.');return(await w(()=>assets.upload(b))).id};
s.photo=p=>!p?'':/^uploads\/[a-z0-9]+\.(webp|jpg|png)$/.test(p)?p:s.mode=='db'&&/^[\w-]+$/.test(p)?'/_blob/'+p:'';
s.orders=async()=>s.mode=='php'?(await api('orders')).list:(await w(()=>db.collection('orders').get())).docs.map(x=>clone(x.data())).sort((a,b)=>b.n-a.n);
s.setOrder=(o,status)=>s.mode=='php'?api('order-status',{n:o.n,status}):w(()=>db.doc('orders/o'+o.n).set({...o,status}));
s.deleteOrder=o=>s.mode=='php'?api('order-delete',{n:o.n}):w(()=>db.doc('orders/o'+o.n).delete());
s.order=async(o,view)=>{if(s.mode=='php')return(await api('order',o)).n;
  const n=1+(await s.orders()).reduce((m,x)=>Math.max(m,x.n),0);await w(()=>db.doc('orders/o'+n).set({n,at:Date.now(),status:'new',name:o.name,contact:o.contact,way:o.way,addr:o.addr,note:o.note,...view}));return n};
return s})();
