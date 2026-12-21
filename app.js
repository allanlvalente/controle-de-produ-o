/* =====================================================================
   CONTROLE DE PRODUÇÃO — versão Supabase
   Arquivos: index.html (telas), config.js (chaves), app.js (este)
   ===================================================================== */
{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(n,d=1)=>Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const ni=n=>Number(n||0).toLocaleString('pt-BR',{maximumFractionDigits:0});
const pad=(n,l=2)=>String(n).padStart(l,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const hoje=()=>ymd(new Date());
const addD=(s,n)=>{const [y,m,d]=s.split('-').map(Number);return ymd(new Date(y,m-1,d+n))};
const br=s=>s?String(s).slice(0,10).split('-').reverse().join('/'):'';
const brs=s=>s?s.slice(8,10)+'/'+s.slice(5,7):'';
const num=id=>{const v=parseFloat(String($(id).value).replace(',','.'));return isNaN(v)?0:v};
const TUR={'1':'1º','2':'2º','3':'3º'};
const turnoAgora=()=>{const h=new Date().getHours();return h>=6&&h<14?'1':h>=14&&h<22?'2':'3'};
const dataTurno=()=>new Date().getHours()<6?addD(hoje(),-1):hoje();
function semana(s){const [y,m,d]=s.split('-').map(Number);const t=new Date(Date.UTC(y,m-1,d));const wd=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-wd);const y0=new Date(Date.UTC(t.getUTCFullYear(),0,1));return t.getUTCFullYear()+'-W'+pad(Math.ceil(((t-y0)/864e5+1)/7))}
function parseCod(c){const m=String(c||'').trim().toUpperCase().replace(/\s/g,'').match(/^BM-?(\d{2})(\d{2})-?(\d{3})-?(\d{3})$/);return m?{codigo:'BM-'+m[1]+m[2]+'-'+m[3]+'-'+m[4]}:null}
const EMAIL=l=>String(l).trim().toLowerCase()+'@producao.local';

let sb=null;
const S={maqs:[],cs:[],users:{},me:null,view:null,pb:[],pi:[{medida:'',caixas:'',kg:''}],rodEdit:false,ult:null,
  B:new Map(),A:new Map(),PC:new Map(),lo:null,hi:null,carregando:null};

function toast(t,e){const el=$('toast');el.textContent=t;el.className=e?'e':'';el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,e?6000:3200)}
function msg(t,p){$('scr-msg').hidden=false;$('scr-entrada').hidden=true;$('scr-app').hidden=true;$('msg-t').textContent=t;$('msg-p').textContent=p||''}
function erroTxt(e){
  const m=e?.message||String(e||'');
  if(/Failed to fetch|NetworkError|Load failed/i.test(m))return 'Sem conexão com a internet ou com o servidor. Tente novamente.';
  if(/Invalid login credentials/i.test(m))return 'Usuário ou senha incorretos.';
  if(/banned/i.test(m))return 'Seu acesso está bloqueado. Fale com o usuário master.';
  if(/row-level security|permission denied/i.test(m))return 'Sem permissão para esta ação.';
  if(/JWT expired/i.test(m))return 'Sua sessão expirou. Entre de novo.';
  if(/Invalid API key/i.test(m))return 'Chave do Supabase inválida (Invalid API key). Confira a chave no config.js: deve ser a "anon public" ou a "publishable", copiada inteira, sem espaço ou ponto no final.';
  return m||'Erro desconhecido.';
}
async function q(promise){const {data,error}=await promise;if(error)throw error;return data}

/* ---------- permissões ---------- */
const P=(u,p)=>!!u&&(u.perm?.master||!!u.perm?.[p]);
const geral=()=>P(S.me,'geral');
const nomeDe=(mat,f)=>S.users[mat]?.nome||f||('Matrícula '+mat);
const VIEWS=[['painel','Painel',()=>true],['extrusao','Extrusão',()=>P(S.me,'ext')],['picotagem','Picotagem',()=>P(S.me,'pic')],['rastrear','Rastrear bobina',()=>true],['relatorios','Relatórios',()=>true],['usuarios','Usuários',()=>P(S.me,'master')]];
const perfil=p=>({id:p.id,mat:p.mat,nome:p.nome,login:p.login,ativo:p.ativo,perm:{ext:p.perm_ext,pic:p.perm_pic,geral:p.perm_geral,master:p.perm_master}});

/* ---------- conversão das linhas do banco ---------- */
const canc=r=>({cancelado:!!r.cancelado,canceladoPor:r.cancelado_por,motivoCancel:r.motivo_cancel});
const rowB=r=>({id:r.codigo,codigo:r.codigo,seq:r.seq,mat:r.mat,data:r.data,turno:r.turno,maquina:r.maquina,peso:+r.peso,boca:+r.boca,espessura:+r.espessura,obs:r.obs||'',criado:r.criado_em,...canc(r)});
const rowA=r=>({id:r.id,mat:r.mat,data:r.data,turno:r.turno,kg:+r.kg,obs:r.obs||'',criado:r.criado_em,...canc(r)});
const rowP=r=>({id:r.id,mat:r.mat,data:r.data,turno:r.turno,maquina:r.maquina,bobinas:r.bobinas||[],codigos:r.codigos||[],itens:r.itens||[],caixas:+r.caixas,kg:+r.kg,pesoRodado:+r.peso_rodado,apara:+r.apara,obs:r.obs||'',criado:r.criado_em,...canc(r)});

/* ---------- leitura de dados ---------- */
async function lerTudo(tabela,de,ate){
  const out=[];
  for(let i=0;;i+=1000){
    const d=await q(sb.from(tabela).select('*').gte('data',de).lte('data',ate).order('data').range(i,i+999));
    out.push(...d);if(d.length<1000)break;
  }
  return out;
}
async function buscarPeriodo(de,ate){
  const [b,a,p]=await Promise.all([lerTudo('bobinas',de,ate),lerTudo('aparas_ext',de,ate),lerTudo('picotagem',de,ate)]);
  b.forEach(r=>S.B.set(r.codigo,rowB(r)));a.forEach(r=>S.A.set(r.id,rowA(r)));p.forEach(r=>S.PC.set(r.id,rowP(r)));
}
/* garante que o período [de, ate] está carregado */
async function garantir(de,ate){
  if(S.lo&&de>=S.lo&&ate<=S.hi)return false;
  const partes=[];
  if(!S.lo)partes.push([de,ate]);
  else{if(de<S.lo)partes.push([de,addD(S.lo,-1)]);if(ate>S.hi)partes.push([addD(S.hi,1),ate])}
  S.lo=S.lo&&S.lo<de?S.lo:de;S.hi=S.hi&&S.hi>ate?S.hi:ate;
  try{for(const [a,b] of partes)await buscarPeriodo(a,b)}catch(e){S.lo=S.hi=null;toast(erroTxt(e),true);return false}
  return true;
}
function precisa(de,ate){garantir(de,ate).then(m=>{if(m)render()})}
async function carregarUsuarios(){
  const d=await q(sb.from('perfis').select('*').order('mat'));
  S.users={};d.forEach(p=>S.users[p.mat]=perfil(p));
}
async function carregarMaquinas(){
  const d=await q(sb.from('maquinas').select('tipo,nome'));
  const ord=(a,b)=>a.localeCompare(b,'pt-BR',{numeric:true});
  S.maqs=d.filter(m=>m.tipo==='ext').map(m=>m.nome).sort(ord);S.cs=d.filter(m=>m.tipo==='cs').map(m=>m.nome).sort(ord);
  fillMaq();if(S.view==='usuarios')rMaq();
}
/* atualização automática a cada minuto (o que os outros lançaram) */
async function atualizar(){
  if(!S.me||document.hidden)return;
  try{
    await carregarUsuarios();
    const eu=Object.values(S.users).find(u=>u.id===S.me.id);
    if(!eu||!eu.ativo){logout('Seu acesso foi bloqueado pelo usuário master.');return}
    S.me=eu;await carregarMaquinas();
    if(S.lo){const de=S.lo>addD(hoje(),-7)?S.lo:addD(hoje(),-7);if(de<=S.hi)await buscarPeriodo(de,S.hi)}
    showApp();
  }catch(e){/* sem conexão: tenta no próximo ciclo */}
}

/* ---------- entrada / sessão ---------- */
async function telaEntrada(){
  try{
    const tem=await q(sb.rpc('tem_usuarios'));
    $('scr-msg').hidden=true;$('scr-app').hidden=true;$('scr-entrada').hidden=false;
    $('f-setup').hidden=tem;$('f-login').hidden=!tem;
  }catch(e){msg('Não foi possível conectar ao banco',erroTxt(e)+' Confira os dados em config.js e se o arquivo banco.sql foi executado no Supabase.')}
}
async function entrar(){
  const {data:{user}}=await sb.auth.getUser();
  if(!user){telaEntrada();return}
  let p;try{p=await q(sb.from('perfis').select('*').eq('id',user.id).maybeSingle())}catch(e){msg('Erro ao carregar seu usuário',erroTxt(e));return}
  if(!p||!p.ativo){await sb.auth.signOut();await telaEntrada();toast(p?'Seu acesso está bloqueado. Fale com o usuário master.':'Usuário sem cadastro no aplicativo.',true);return}
  S.me=perfil(p);S.view=null;S.B.clear();S.A.clear();S.PC.clear();S.lo=S.hi=null;
  msg('Carregando…','Buscando os dados da produção.');
  try{await Promise.all([carregarUsuarios(),carregarMaquinas()])}catch(e){msg('Erro ao carregar',erroTxt(e));return}
  setDefaults();showApp();
}
async function login(e){
  e.preventDefault();const err=$('lg-err');err.textContent='';
  const lg=$('lg-user').value.trim().toLowerCase(),pw=$('lg-pass').value;
  const btn=e.target.querySelector('button');btn.disabled=true;
  try{
    const {error}=await sb.auth.signInWithPassword({email:EMAIL(lg),password:pw});
    if(error)throw error;
    $('lg-pass').value='';await entrar();
  }catch(x){err.textContent=erroTxt(x)}finally{btn.disabled=false}
}
async function logout(m){
  S.me=null;try{await sb.auth.signOut()}catch{}
  $('lg-pass').value='';await telaEntrada();if(m)toast(m,true);
}
/* sai sozinho após inatividade */
let idleT;
function mexeu(){clearTimeout(idleT);if(S.me)idleT=setTimeout(()=>logout('Você saiu por inatividade.'),(window.CONFIG.inatividadeMin||20)*60000)}
for(const ev of ['pointerdown','keydown','scroll'])addEventListener(ev,mexeu,{passive:true,capture:true});

/* ---------- telas ---------- */
function showApp(){
  if(!S.me)return;
  $('scr-msg').hidden=true;$('scr-entrada').hidden=true;$('scr-app').hidden=false;
  $('who').textContent=S.me.nome+' · '+S.me.mat;
  const vs=VIEWS.filter(v=>v[2]());
  if(!S.view||!vs.some(v=>v[0]===S.view))S.view=P(S.me,'ext')&&!geral()?'extrusao':P(S.me,'pic')&&!geral()?'picotagem':'painel';
  const nav=vs.map(v=>`<button data-v="${v[0]}" ${v[0]===S.view?'aria-current="page"':''}>${v[1]}</button>`).join('');
  if($('nav').innerHTML!==nav)$('nav').innerHTML=nav;
  for(const v of VIEWS)$('v-'+v[0]).hidden=v[0]!==S.view;
  $('filtros').hidden=!['painel','relatorios'].includes(S.view);
  $('fl-op-w').hidden=!geral();
  fillOps();render();mexeu();
}
function go(v){S.view=v;showApp();scrollTo(0,0)}

/* ---------- máquinas ---------- */
const MQ={ext:{lista:()=>S.maqs,sel:'ex-maq',px:'mq',nome:'extrusora',vazio:'Nenhuma extrusora cadastrada. Cadastre ao menos uma para liberar os lançamentos de bobina.'},
          cs:{lista:()=>S.cs,sel:'pc-maq',px:'mc',nome:'máquina de corte e solda',vazio:'Nenhuma máquina de corte e solda cadastrada. Cadastre ao menos uma para liberar os lançamentos de picotagem.'}};
function fillMaq(){
  for(const t of Object.values(MQ)){
    const el=$(t.sel),L=t.lista(),v=el.value;
    const h='<option value="">'+(L.length?'Selecione a '+t.nome:'Nenhuma '+t.nome+' cadastrada')+'</option>'+L.map(m=>`<option value="${esc(m)}">${esc(m)}</option>`).join('');
    if(el.dataset.h!==h){el.innerHTML=h;el.dataset.h=h}
    el.value=L.includes(v)?v:'';
  }
}
function rMaq(){
  for(const [k,t] of Object.entries(MQ))$(t.px+'-lista').innerHTML=t.lista().map((m,i)=>`<div class="chip"><b>${esc(m)}</b><button type="button" class="lnk danger" data-rmq="${i}" data-mt="${k}">Remover</button></div>`).join('')||`<p class="muted small" style="margin:0">${t.vazio}</p>`;
}
async function addMaq(e,k){
  e.preventDefault();const t=MQ[k],inp=$(t.px+'-nome'),er=$(t.px+'-err');const n=inp.value.trim().replace(/\s+/g,' ');er.textContent='';
  if(!n){er.textContent='Digite o nome da '+t.nome+'.';return}
  if(t.lista().some(x=>x.toLowerCase()===n.toLowerCase())){er.textContent='Essa '+t.nome+' já está cadastrada.';return}
  try{await q(sb.from('maquinas').insert({tipo:k,nome:n}));inp.value='';await carregarMaquinas();toast(n+' cadastrada')}catch(x){er.textContent=erroTxt(x)}
}
async function removeMaq(k,m){
  if(await ask('Remover '+m+'?','Os lançamentos já feitos nela continuam com esse nome nos relatórios.')===null)return;
  try{await q(sb.from('maquinas').delete().eq('tipo',k).eq('nome',m));await carregarMaquinas();toast(m+' removida')}catch(x){toast(erroTxt(x),true)}
}

/* ---------- dados planos para telas ---------- */
function flat(){
  const srt=(a,b)=>(b.data+b.turno+(b.criado||'')).localeCompare(a.data+a.turno+(a.criado||''));
  const usos={};for(const p of S.PC.values())for(const c of p.codigos)(usos[c]??=[]).push(p);
  const B=[...S.B.values()].map(b=>({...b,nome:nomeDe(b.mat),usos:usos[b.codigo]||[]})).sort(srt);
  const A=[...S.A.values()].map(a=>({...a,nome:nomeDe(a.mat)})).sort(srt);
  const PC=[...S.PC.values()].map(p=>({...p,nome:nomeDe(p.mat)})).sort(srt);
  const med=new Set();PC.forEach(p=>p.itens.forEach(i=>i.medida&&med.add(i.medida)));
  return {B,A,PC,med:[...med]};
}
function periodo(){
  const p=$('fl-per').value,t=hoje();let de=$('fl-de').value,ate=$('fl-ate').value;
  if(p==='hoje'){de=ate=t}else if(p==='ontem'){de=ate=addD(t,-1)}else if(p==='7'){de=addD(t,-6);ate=t}else if(p==='30'){de=addD(t,-29);ate=t}
  else if(p==='mes'){de=t.slice(0,8)+'01';ate=t}else if(p==='mesant'){const d=new Date();de=ymd(new Date(d.getFullYear(),d.getMonth()-1,1));ate=ymd(new Date(d.getFullYear(),d.getMonth(),0))}
  if(p!=='pers'){$('fl-de').value=de;$('fl-ate').value=ate}
  if(!de)de=addD(t,-6);if(!ate)ate=t;if(de>ate)[de,ate]=[ate,de];
  return {de,ate};
}
function filtra(list,txt){
  const {de,ate}=periodo(),op=geral()?$('fl-op').value:S.me.mat,tu=$('fl-tu').value,qq=$('fl-q').value.trim().toLowerCase();
  return list.filter(r=>r.data>=de&&r.data<=ate&&(!op||r.mat===op)&&(!tu||r.turno===tu)&&(!qq||txt(r).toLowerCase().includes(qq)));
}
const ok=r=>!r.cancelado;
const sum=(l,f)=>l.reduce((s,r)=>s+(Number(f(r))||0),0);
const pct=(a,b)=>b>0?nf(a/b*100,1)+'%':'–';
function fillOps(){
  const ops=Object.values(S.users).sort((a,b)=>a.nome.localeCompare(b.nome));
  const h='<option value="">Todos</option>'+ops.map(u=>`<option value="${esc(u.mat)}">${esc(u.nome)} (${esc(u.mat)})</option>`).join('');
  if($('fl-op').dataset.h!==h){const v=$('fl-op').value;$('fl-op').innerHTML=h;$('fl-op').dataset.h=h;$('fl-op').value=v}
}
const txtB=r=>[r.codigo,r.maquina,r.obs,r.nome].join(' ');
const txtA=r=>[r.obs,r.nome].join(' ');
const txtP=r=>[r.maquina,r.obs,r.nome,...r.itens.map(i=>i.medida),...r.codigos].join(' ');

/* ---------- render ---------- */
function render(){
  if(!S.me)return;const F=flat();
  const dmd=F.med.map(m=>`<option value="${esc(m)}">`).join('');if($('dl-med').innerHTML!==dmd)$('dl-med').innerHTML=dmd;
  if(S.view==='painel')rPainel(F);
  if(S.view==='extrusao')rExt(F);
  if(S.view==='picotagem')rPicLista(F);
  if(S.view==='relatorios')rRel(F);
  if(S.view==='usuarios'){rUsers();rMaq()}
}
function resumoOps(B,A,PC){
  const m={};const g=k=>m[k]??={mat:k,nome:nomeDe(k),bob:0,kg:0,apx:0,cx:0,kgp:0,rod:0,app:0};
  B.filter(ok).forEach(r=>{const o=g(r.mat);o.bob++;o.kg+=r.peso});
  A.filter(ok).forEach(r=>g(r.mat).apx+=r.kg);
  PC.filter(ok).forEach(r=>{const o=g(r.mat);o.cx+=r.caixas;o.kgp+=r.kg;o.rod+=r.pesoRodado;o.app+=r.apara});
  return Object.values(m).sort((a,b)=>(b.kg+b.kgp)-(a.kg+a.kgp));
}
function rPainel(F){
  const {de,ate}=periodo();precisa(de,ate);
  const B=filtra(F.B,txtB),A=filtra(F.A,txtA),PC=filtra(F.PC,txtP);
  const b=B.filter(ok),a=A.filter(ok),p=PC.filter(ok);
  const kg=sum(b,r=>r.peso),apx=sum(a,r=>r.kg),cx=sum(p,r=>r.caixas),kgp=sum(p,r=>r.kg),app=sum(p,r=>r.apara);
  const op=geral()?$('fl-op').value:S.me.mat;
  $('pn-tit').textContent=(op?nomeDe(op):'Produção da fábrica')+' · '+(de===ate?br(de):br(de)+' a '+br(ate));
  const K=[];
  if(geral()||P(S.me,'ext'))K.push(['Extrusado',nf(kg,1)+' kg',b.length+' bobinas'],['Aparas da extrusão',nf(apx,1)+' kg',pct(apx,kg+apx)+' do total']);
  if(geral()||P(S.me,'pic'))K.push(['Caixas picotadas',ni(cx),nf(kgp,1)+' kg produzidos'],['Aparas da picotagem',nf(app,1)+' kg',pct(app,kgp+app)+' do total']);
  $('pn-kpis').innerHTML=K.map(k=>`<div><span>${k[0]}</span><strong>${esc(k[1])}</strong><br><em>${esc(k[2])}</em></div>`).join('');
  const dias=[];for(let d=de;d<=ate&&dias.length<400;d=addD(d,1))dias.push(d);
  const porSem=dias.length>45;const key=d=>porSem?semana(d):d;
  const g={};for(const d of dias)g[key(d)]??={e:0,p:0,l:porSem?'S'+key(d).slice(6):brs(d)};
  b.forEach(r=>g[key(r.data)]&&(g[key(r.data)].e+=r.peso));p.forEach(r=>g[key(r.data)]&&(g[key(r.data)].p+=r.kg));
  const vals=Object.values(g),mx=Math.max(1,...vals.map(v=>Math.max(v.e,v.p)));
  $('pn-ch-sub').textContent=porSem?'(agrupado por semana)':'';
  $('pn-chart').innerHTML=vals.map(v=>`<div class="col" title="${esc(v.l)}: extrusão ${nf(v.e)} kg · picotagem ${nf(v.p)} kg"><div class="bs"><i style="height:${v.e/mx*100}%"></i><i class="p" style="height:${v.p/mx*100}%"></i></div><small>${esc(v.l)}</small></div>`).join('');
  const mq={};b.forEach(r=>{const o=mq[r.maquina||'Não informada']??={n:0,kg:0,ops:new Set()};o.n++;o.kg+=r.peso;o.ops.add(r.mat)});
  $('pn-maq').innerHTML='<thead><tr><th>Extrusora</th><th class="n">Bobinas</th><th class="n">Kg extrusado</th><th class="n">Peso médio (kg)</th><th class="n">Operadores</th></tr></thead><tbody>'+
    (Object.entries(mq).sort((x,y)=>y[1].kg-x[1].kg).map(([m,o])=>`<tr><td>${esc(m)}</td><td class="n">${ni(o.n)}</td><td class="n">${nf(o.kg)}</td><td class="n">${nf(o.kg/o.n,2)}</td><td class="n">${o.ops.size}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">Nenhuma bobina no período.</td></tr>')+'</tbody>';
  const cs={};p.forEach(r=>{const o=cs[r.maquina||'Não informada']??={n:0,cx:0,kg:0,ap:0,ops:new Set()};o.n++;o.cx+=r.caixas;o.kg+=r.kg;o.ap+=r.apara;o.ops.add(r.mat)});
  $('pn-cs').innerHTML='<thead><tr><th>Máquina</th><th class="n">Lançamentos</th><th class="n">Caixas</th><th class="n">Kg produzido</th><th class="n">Aparas (kg)</th><th class="n">% aparas</th><th class="n">Operadores</th></tr></thead><tbody>'+
    (Object.entries(cs).sort((x,y)=>y[1].kg-x[1].kg).map(([m,o])=>`<tr><td>${esc(m)}</td><td class="n">${ni(o.n)}</td><td class="n">${ni(o.cx)}</td><td class="n">${nf(o.kg)}</td><td class="n">${nf(o.ap)}</td><td class="n">${pct(o.ap,o.kg+o.ap)}</td><td class="n">${o.ops.size}</td></tr>`).join('')||'<tr><td colspan="7" class="muted">Nenhuma produção de picotagem no período.</td></tr>')+'</tbody>';
  const R=resumoOps(B,A,PC);
  $('pn-op').innerHTML=`<thead><tr><th>Operador</th><th class="n">Bobinas</th><th class="n">Kg extrusado</th><th class="n">Aparas ext. (kg)</th><th class="n">Caixas</th><th class="n">Kg picotado</th><th class="n">Aparas pic. (kg)</th><th class="n">% aparas</th></tr></thead><tbody>`+
    (R.map(o=>`<tr><td>${esc(o.nome)} <span class="muted small">${esc(o.mat)}</span></td><td class="n">${ni(o.bob)}</td><td class="n">${nf(o.kg)}</td><td class="n">${nf(o.apx)}</td><td class="n">${ni(o.cx)}</td><td class="n">${nf(o.kgp)}</td><td class="n">${nf(o.app)}</td><td class="n">${pct(o.apx+o.app,o.kg+o.kgp+o.apx+o.app)}</td></tr>`).join('')||'<tr><td colspan="8" class="muted">Nenhum lançamento no período.</td></tr>')+'</tbody>';
  const dt={};const gk=r=>dt[r.data+'|'+r.turno+'|'+r.mat]??={data:r.data,turno:r.turno,mat:r.mat,bob:0,kg:0,apx:0,cx:0,kgp:0,app:0};
  b.forEach(r=>{const o=gk(r);o.bob++;o.kg+=r.peso});a.forEach(r=>gk(r).apx+=r.kg);p.forEach(r=>{const o=gk(r);o.cx+=r.caixas;o.kgp+=r.kg;o.app+=r.apara});
  const L=Object.values(dt).sort((x,y)=>(y.data+y.turno).localeCompare(x.data+x.turno));
  $('pn-dt').innerHTML=`<thead><tr><th>Data</th><th>Turno</th><th>Operador</th><th class="n">Bobinas</th><th class="n">Kg extr.</th><th class="n">Aparas ext.</th><th class="n">Caixas</th><th class="n">Kg pic.</th><th class="n">Aparas pic.</th></tr></thead><tbody>`+
    (L.slice(0,300).map(o=>`<tr><td>${br(o.data)}</td><td>${TUR[o.turno]||''}</td><td>${esc(nomeDe(o.mat))}</td><td class="n">${ni(o.bob)}</td><td class="n">${nf(o.kg)}</td><td class="n">${nf(o.apx)}</td><td class="n">${ni(o.cx)}</td><td class="n">${nf(o.kgp)}</td><td class="n">${nf(o.app)}</td></tr>`).join('')||'<tr><td colspan="9" class="muted">Nenhum lançamento no período.</td></tr>')+'</tbody>';
  $('pn-nota').textContent=(L.length>300?'Mostrando 300 de '+L.length+' linhas; a lista completa sai nos relatórios. ':'')+'Atualiza sozinho a cada minuto.';
}
function meuTurno(list){const px=S.view==='extrusao'?'ex':'pc';const d=$(px+'-data').value||dataTurno(),t=$(px+'-turno').value;precisa(d,d);return {d,t,l:list.filter(r=>r.mat===S.me.mat&&r.data===d&&r.turno===t)}}
function rExt(F){
  const {d,t,l}=meuTurno(F.B);const a=F.A.filter(r=>r.mat===S.me.mat&&r.data===d&&r.turno===t&&ok(r));const v=l.filter(ok);
  $('ex-meu-sub').textContent=br(d)+' · '+TUR[t]+' turno';
  $('ex-meu').innerHTML=`<span>Bobinas <b>${v.length}</b></span><span>Produzido <b>${nf(sum(v,r=>r.peso))} kg</b></span><span>Aparas <b>${nf(sum(a,r=>r.kg))} kg</b></span>`;
  $('ex-lista').innerHTML='<thead><tr><th>Código</th><th>Extrusora</th><th class="n">Peso</th><th class="n">Boca</th><th class="n">Esp.</th><th></th></tr></thead><tbody>'+
    (l.map(r=>`<tr class="${r.cancelado?'cx':''}"><td><b>${esc(r.codigo)}</b></td><td>${esc(r.maquina)}</td><td class="n">${nf(r.peso,2)} kg</td><td class="n">${nf(r.boca)} cm</td><td class="n">${nf(r.espessura)} µ</td><td><button class="lnk" data-etq="${esc(r.codigo)}">Etiqueta</button></td></tr>`).join('')||'<tr><td colspan="6" class="muted">Nenhuma bobina neste turno ainda.</td></tr>')+'</tbody>';
}
function rPicLista(F){
  const {d,t,l}=meuTurno(F.PC);const v=l.filter(ok);
  $('pc-meu-sub').textContent=br(d)+' · '+TUR[t]+' turno';
  $('pc-meu').innerHTML=`<span>Caixas <b>${ni(sum(v,r=>r.caixas))}</b></span><span>Produzido <b>${nf(sum(v,r=>r.kg))} kg</b></span><span>Aparas <b>${nf(sum(v,r=>r.apara))} kg</b></span>`;
  $('pc-lista').innerHTML='<thead><tr><th>Máquina</th><th>Medidas</th><th class="n">Caixas</th><th class="n">Kg</th><th>Bobinas</th></tr></thead><tbody>'+
    (l.map(r=>`<tr class="${r.cancelado?'cx':''}"><td>${esc(r.maquina||'–')}</td><td>${esc(r.itens.map(i=>i.medida).join(', '))}</td><td class="n">${ni(r.caixas)}</td><td class="n">${nf(r.kg)}</td><td class="small">${esc(r.codigos.join(', '))}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">Nenhum lançamento neste turno ainda.</td></tr>')+'</tbody>';
  rPicForm();
}

/* ---------- extrusão ---------- */
async function salvarBobina(e){
  e.preventDefault();const err=$('ex-err');err.textContent='';
  const data=$('ex-data').value,turno=$('ex-turno').value,peso=num('ex-peso'),boca=num('ex-boca'),esp=num('ex-esp'),maquina=$('ex-maq').value;
  if(!S.maqs.length){err.textContent='Nenhuma extrusora cadastrada. Peça ao usuário master para cadastrar as extrusoras.';return}
  if(!maquina){err.textContent='Selecione a extrusora em que a bobina foi produzida.';$('ex-maq').focus();return}
  if(!data||peso<=0||boca<=0||esp<=0){err.textContent='Preencha data, peso, boca e espessura.';return}
  if(peso>5000||esp>1000||boca>1000){err.textContent='Confira os valores: algum número parece alto demais.';return}
  const btn=$('ex-btn');btn.disabled=true;
  try{
    const r=await q(sb.rpc('nova_bobina',{p_data:data,p_turno:turno,p_maquina:maquina,p_peso:peso,p_boca:boca,p_esp:esp,p_obs:$('ex-obs').value.trim()}));
    const row=Array.isArray(r)?r[0]:r;const b=rowB(row);S.B.set(b.codigo,b);
    S.ult={...b,nome:S.me.nome};showUlt();
    for(const id of ['ex-peso','ex-boca','ex-esp'])$(id).value='';
    $('ex-peso').focus();toast('Bobina '+b.codigo+' salva');render();
  }catch(x){err.textContent=erroTxt(x)}finally{btn.disabled=false}
}
const LIBS={};
function lib(src,g){return LIBS[src]??=new Promise((r,j)=>{const s=document.createElement('script');s.src=src;s.onload=()=>r(window[g]);s.onerror=()=>{delete LIBS[src];j(new Error('Não foi possível carregar a biblioteca. Verifique a internet.'))};document.head.appendChild(s)})}
const libBar=()=>lib('https://cdnjs.cloudflare.com/ajax/libs/jsbarcode/3.11.6/JsBarcode.all.min.js','JsBarcode');
const libPdf=async()=>{await lib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js','jspdf');await lib('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js','jspdf');return window.jspdf};
const libX=()=>lib('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js','XLSX');
async function showUlt(){
  const r=S.ult;if(!r)return;$('ex-ult').hidden=false;$('ex-cod').textContent=r.codigo;
  $('ex-det').textContent=`${r.maquina} · ${br(r.data)} · ${TUR[r.turno]} turno · ${nf(r.peso,2)} kg · boca ${nf(r.boca)} cm · ${nf(r.espessura)} micras`;
  try{(await libBar())('#ex-bar',r.codigo,{format:'CODE128',height:70,displayValue:false,margin:10,width:2})}catch{}
}
function salvar(filename,data){
  const blob=data instanceof Blob?data:new Blob([data],{type:'text/plain;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
}
async function acharBobina(code){
  const p=parseCod(code);if(!p)return null;
  let b=S.B.get(p.codigo);
  if(!b){const r=await q(sb.from('bobinas').select('*').eq('codigo',p.codigo).maybeSingle());if(!r)return null;b=rowB(r)}
  return {...b,nome:nomeDe(b.mat)};
}
/* Etiqueta para etiquetadora térmica.
   - Página do PDF exatamente do tamanho da etiqueta (config.js > etiqueta).
   - Código de barras desenhado em vetor (retângulos), com a largura de cada barra
     ajustada a um número inteiro de pontos da cabeça de impressão (dpi):
     sai nítido e lê fácil no leitor, sem imagem borrada.
   - Tudo em preto sólido; textos encolhem sozinhos para caber. */
function etiquetaPdf(jsPDF,JB,r){
  const E={largura:100,altura:60,dpi:203,margem:3,...(window.CONFIG?.etiqueta||{})};
  const W=+E.largura,H=+E.altura,m=+E.margem,dpmm=(+E.dpi||203)/25.4,PT=0.3528;
  const pdf=new jsPDF({orientation:W>=H?'landscape':'portrait',unit:'mm',format:[W,H],compress:true});
  pdf.setTextColor(0,0,0);pdf.setFillColor(0,0,0);
  const fit=(t,max,size,bold)=>{pdf.setFont('helvetica',bold?'bold':'normal');let s=size;pdf.setFontSize(s);while(s>5&&pdf.getTextWidth(t)>max){s-=0.5;pdf.setFontSize(s)}return s};
  const larg=W-2*m;let y=m;
  // cabeçalho: tipo + data/turno à direita
  const dt=`${br(r.data)} · ${TUR[r.turno]} turno`;
  let s=fit('BOBINA MÃE',larg*0.45,Math.min(10,H*0.16),true);y+=s*PT;pdf.text('BOBINA MÃE',m,y);
  fit(dt,larg*0.5,s,true);pdf.text(dt,W-m,y,{align:'right'});
  // código grande
  s=fit(r.codigo,larg,Math.min(26,H*0.42),true);y+=s*PT*1.08;pdf.text(r.codigo,m,y);
  // código de barras (Code 128) em vetor
  const enc={};JB(enc,r.codigo,{format:'CODE128'});
  const bits=(enc.encodings||[]).map(e=>e.data).join('');
  if(!bits)throw new Error('Não foi possível gerar o código de barras.');
  let mod=Math.floor(larg/(bits.length+20)*dpmm)/dpmm;if(mod<1/dpmm)mod=1/dpmm;   // +20 = zonas de silêncio
  const bw=bits.length*mod,x0=(W-bw)/2,by=y+H*0.025,bh=Math.max(7,H*0.3);
  for(let i=0;i<bits.length;){if(bits[i]==='1'){let j=i;while(bits[j]==='1')j++;pdf.rect(x0+i*mod,by,(j-i)*mod,bh,'F');i=j}else i++}
  y=by+bh;
  // dados da bobina
  const linhas=[`Peso: ${nf(r.peso,2)} kg   Boca: ${nf(r.boca)} cm   Esp.: ${nf(r.espessura)} µm`,
                `Extrusora: ${r.maquina||'-'}`,
                `Extrusor: ${nomeDe(r.mat,r.nome)} (${r.mat})`];
  const resto=H-m-y;let ls=Math.min(12,resto/(linhas.length*1.3*PT));
  ls=Math.min(...linhas.map((t,i)=>fit(t,larg,ls,i===0)));
  linhas.forEach((t,i)=>{pdf.setFont('helvetica',i===0?'bold':'normal');pdf.setFontSize(ls);y+=ls*PT*1.3;pdf.text(t,m,y)});
  return pdf;
}
/* etiqueta: abre o PDF numa nova aba, pronto para imprimir */
async function etiqueta(codigo){
  const aba=window.open('','_blank');
  try{
    const r=S.ult?.codigo===codigo?S.ult:await acharBobina(codigo);if(!r)throw new Error('Bobina não encontrada');
    const {jsPDF}=await libPdf();const JB=await libBar();
    const pdf=etiquetaPdf(jsPDF,JB,r);
    pdf.autoPrint();
    if(aba){aba.location.href=pdf.output('bloburl')}else salvar('etiqueta-'+r.codigo+'.pdf',pdf.output('blob'));
  }catch(e){aba?.close();toast(e.message,true)}
}
async function salvarApara(e){
  e.preventDefault();const err=$('ax-err');err.textContent='';
  const data=$('ax-data').value,turno=$('ax-turno').value,kg=num('ax-kg');
  if(!data||kg<=0){err.textContent='Informe a data e os quilos de aparas.';return}
  const btn=$('ax-btn');btn.disabled=true;
  try{
    const r=await q(sb.from('aparas_ext').insert({mat:S.me.mat,data,turno,kg,obs:$('ax-obs').value.trim()}).select().single());
    S.A.set(r.id,rowA(r));$('ax-kg').value='';$('ax-obs').value='';toast(nf(kg,2)+' kg de aparas salvos');render();
  }catch(x){err.textContent=erroTxt(x)}finally{btn.disabled=false}
}

/* ---------- picotagem ---------- */
async function addBobina(){
  const er=$('pc-cerr');er.textContent='';const p=parseCod($('pc-cod').value);
  if(!p){er.textContent='Código inválido. Formato: BM-2651-007-012';return}
  if(S.pb.some(b=>b.codigo===p.codigo)){er.textContent='Essa bobina já está na lista.';return}
  $('pc-add').disabled=true;
  try{
    const b=await acharBobina(p.codigo);
    if(!b){er.textContent='Bobina '+p.codigo+' não encontrada.';return}
    if(b.cancelado){er.textContent='Essa bobina foi cancelada pelo master.';return}
    const {count}=await sb.from('picotagem').select('id',{count:'exact',head:true}).contains('codigos',[b.codigo]).eq('cancelado',false);
    S.pb.push({codigo:b.codigo,peso:b.peso,boca:b.boca,espessura:b.espessura,extrusor:b.nome,mat:b.mat,data:b.data,turno:b.turno,extrusora:b.maquina,usada:count||0});
    $('pc-cod').value='';$('pc-cod').focus();if(!S.rodEdit)$('pc-rod').value=+sum(S.pb,x=>x.peso).toFixed(2);rPicForm();
  }catch(x){er.textContent=erroTxt(x)}finally{$('pc-add').disabled=false}
}
function rPicForm(){
  $('pc-bobs').innerHTML=S.pb.map((b,i)=>`<div class="chip"><div><b>${esc(b.codigo)}</b> <small>· ${nf(b.peso,2)} kg · boca ${nf(b.boca)} cm · ${nf(b.espessura)} µ · ${esc(b.extrusora||'')} · extrusor ${esc(b.extrusor)}, ${br(b.data)} ${TUR[b.turno]||''}</small>${b.usada?' <span class="tag r">já rodada em outro lançamento</span>':''}</div><button type="button" class="lnk danger" data-rmb="${i}" aria-label="Remover bobina">Remover</button></div>`).join('')||'<p class="muted small" style="margin:0">Nenhuma bobina adicionada.</p>';
  if(S.pi.length!==$('pc-itens').children.length){$('pc-itens').innerHTML=S.pi.map((it,i)=>`<div class="it">
    <div><label for="pi-m-${i}">Medida</label><input id="pi-m-${i}" data-i="${i}" data-f="medida" list="dl-med" placeholder="ex.: 30x40" value="${esc(it.medida)}"></div>
    <div><label for="pi-c-${i}">Caixas</label><input id="pi-c-${i}" data-i="${i}" data-f="caixas" type="number" inputmode="numeric" min="0" step="1" value="${esc(it.caixas)}"></div>
    <div><label for="pi-k-${i}">Kg</label><input id="pi-k-${i}" data-i="${i}" data-f="kg" type="number" inputmode="decimal" min="0" step="0.01" value="${esc(it.kg)}"></div>
    <button type="button" class="lnk danger" data-rmi="${i}" ${S.pi.length<2?'disabled':''} aria-label="Remover medida">Remover</button></div>`).join('')}
  totPic();
}
function totPic(){
  const cx=sum(S.pi,i=>i.caixas),kg=sum(S.pi,i=>i.kg),rod=num('pc-rod'),ap=num('pc-ap');
  $('pc-tot').innerHTML=`<span>Total caixas <b>${ni(cx)}</b></span><span>Total produzido <b>${nf(kg,2)} kg</b></span><span>Aparas <b>${nf(ap,2)} kg</b></span>${rod?`<span>Diferença rodado − (produzido + aparas) <b>${nf(rod-kg-ap,2)} kg</b></span>`:''}`;
}
async function salvarPic(e){
  e.preventDefault();const err=$('pc-err');err.textContent='';
  const data=$('pc-data').value,turno=$('pc-turno').value;
  const itens=S.pi.map(i=>({medida:String(i.medida||'').trim(),caixas:Math.round(+i.caixas||0),kg:+(+i.kg||0).toFixed(3)})).filter(i=>i.medida||i.caixas||i.kg);
  if(!data){err.textContent='Informe a data.';return}
  if(!S.cs.length){err.textContent='Nenhuma máquina de corte e solda cadastrada. Peça ao usuário master para cadastrar as máquinas.';return}
  const maquina=$('pc-maq').value;if(!maquina){err.textContent='Selecione a máquina de corte e solda que você operou.';$('pc-maq').focus();return}
  if(!S.pb.length){err.textContent='Adicione pelo menos uma bobina mãe rodada.';return}
  if(!itens.length||itens.some(i=>!i.medida||i.caixas<=0)){err.textContent='Cada medida precisa do nome da medida e da quantidade de caixas.';return}
  const btn=$('pc-btn');btn.disabled=true;
  try{
    const rec={mat:S.me.mat,data,turno,maquina,bobinas:S.pb.map(({usada,...b})=>b),codigos:S.pb.map(b=>b.codigo),itens,
      caixas:sum(itens,i=>i.caixas),kg:+sum(itens,i=>i.kg).toFixed(3),peso_rodado:num('pc-rod'),apara:num('pc-ap'),obs:$('pc-obs').value.trim()};
    const r=await q(sb.from('picotagem').insert(rec).select().single());S.PC.set(r.id,rowP(r));
    S.pb=[];S.pi=[{medida:'',caixas:'',kg:''}];S.rodEdit=false;$('pc-itens').innerHTML='';
    for(const f of ['pc-rod','pc-ap','pc-obs'])$(f).value='';
    rPicForm();render();toast('Produção salva: '+ni(rec.caixas)+' caixas, '+nf(rec.kg,2)+' kg');
  }catch(x){err.textContent=erroTxt(x)}finally{btn.disabled=false}
}

/* ---------- rastrear ---------- */
async function rastrear(e){
  e?.preventDefault();const out=$('rs-res');const p=parseCod($('rs-cod').value);
  if(!p){out.innerHTML='<p class="err">Código inválido. Formato: BM-2651-007-012</p>';return}
  out.innerHTML='<p class="muted">Buscando…</p>';
  try{
    const b=await acharBobina(p.codigo);
    if(!b){out.innerHTML='<p class="err">Bobina '+esc(p.codigo)+' não encontrada.</p>';return}
    const usos=(await q(sb.from('picotagem').select('*').contains('codigos',[b.codigo]).order('data'))).map(rowP);
    out.innerHTML=`<div class="two"><div class="card">
      <p class="small muted" style="margin:0">Bobina mãe ${b.cancelado?'<span class="tag r">cancelada</span>':''}</p><div class="code">${esc(b.codigo)}</div>
      <table><tbody>
      <tr><th>Extrusor</th><td>${esc(b.nome)} (${esc(b.mat)})</td></tr><tr><th>Data e turno</th><td>${br(b.data)} · ${TUR[b.turno]||''} turno</td></tr>
      <tr><th>Extrusora</th><td>${esc(b.maquina||'–')}</td></tr><tr><th>Peso</th><td>${nf(b.peso,2)} kg</td></tr><tr><th>Boca</th><td>${nf(b.boca)} cm</td></tr><tr><th>Espessura</th><td>${nf(b.espessura)} micras</td></tr>
      <tr><th>Observação</th><td>${esc(b.obs||'–')}</td></tr><tr><th>Lançado em</th><td>${esc(b.criado?new Date(b.criado).toLocaleString('pt-BR'):'')}</td></tr></tbody></table>
      <p><button class="pri" data-etq="${esc(b.codigo)}">Imprimir etiqueta</button></p></div>
      <div><h3>Onde foi rodada</h3>${usos.map(u=>`<div class="chip"><div><b>${br(u.data)} · ${TUR[u.turno]||''} turno</b> · ${esc(nomeDe(u.mat))} · <b>${esc(u.maquina)}</b>${u.cancelado?' <span class="tag r">cancelado</span>':''}<br><small>${esc(u.itens.map(i=>i.medida+': '+ni(i.caixas)+' cx').join(' · '))} · total ${nf(u.kg)} kg, aparas ${nf(u.apara)} kg</small></div></div>`).join('')}
      ${!usos.length?'<p class="muted">Ainda não foi rodada na picotagem.</p>':''}</div></div>`;
  }catch(x){out.innerHTML='<p class="err">'+esc(erroTxt(x))+'</p>'}
}

/* ---------- relatórios ---------- */
function relDados(F){
  const t=$('rl-tipo').value;let cols,rows;
  if(t==='bob'){const L=filtra(F.B,txtB);cols=['Código','Data','Turno','Extrusor','Matrícula','Extrusora','Peso (kg)','Boca (cm)','Espessura (µ)','Rodada na picotagem','Observação','Situação'];
    rows=L.map(r=>({_r:r,_s:'bob',v:[r.codigo,br(r.data),TUR[r.turno],r.nome,r.mat,r.maquina||'',r.peso,r.boca,r.espessura,r.usos.length?'Sim':'Não',r.obs,r.cancelado?'Cancelado':'']}))}
  else if(t==='apx'){const L=filtra(F.A,txtA);cols=['Data','Turno','Extrusor','Matrícula','Aparas (kg)','Motivo','Situação'];
    rows=L.map(r=>({_r:r,_s:'apx',v:[br(r.data),TUR[r.turno],r.nome,r.mat,r.kg,r.obs,r.cancelado?'Cancelado':'']}))}
  else if(t==='pic'){const L=filtra(F.PC,txtP);cols=['Data','Turno','Picotador','Matrícula','Corte e solda','Medidas','Caixas','Kg produzido','Peso rodado (kg)','Aparas (kg)','Bobinas mães','Observação','Situação'];
    rows=L.map(r=>({_r:r,_s:'pic',v:[br(r.data),TUR[r.turno],r.nome,r.mat,r.maquina||'',r.itens.map(i=>i.medida+' ('+i.caixas+' cx)').join('; '),r.caixas,r.kg,r.pesoRodado,r.apara,r.codigos.join('; '),r.obs,r.cancelado?'Cancelado':'']}))}
  else if(t==='med'){const L=filtra(F.PC,txtP).filter(ok);const m={};L.forEach(r=>r.itens.forEach(i=>{const o=m[i.medida+'|'+r.mat]??={med:i.medida,nome:r.nome,mat:r.mat,cx:0,kg:0,n:0};o.cx+=+i.caixas||0;o.kg+=+i.kg||0;o.n++}));
    cols=['Medida','Picotador','Matrícula','Lançamentos','Caixas','Kg'];rows=Object.values(m).sort((a,b)=>a.med.localeCompare(b.med)||b.cx-a.cx).map(o=>({v:[o.med,o.nome,o.mat,o.n,o.cx,+o.kg.toFixed(2)]}))}
  else{const R=resumoOps(filtra(F.B,txtB),filtra(F.A,txtA),filtra(F.PC,txtP));cols=['Operador','Matrícula','Bobinas','Kg extrusado','Aparas extrusão (kg)','Caixas','Kg picotado','Peso rodado (kg)','Aparas picotagem (kg)','% aparas'];
    rows=R.map(o=>({v:[o.nome,o.mat,o.bob,+o.kg.toFixed(2),+o.apx.toFixed(2),o.cx,+o.kgp.toFixed(2),+o.rod.toFixed(2),+o.app.toFixed(2),pct(o.apx+o.app,o.kg+o.kgp+o.apx+o.app)]}))}
  return {t,cols,rows,titulo:$('rl-tipo').selectedOptions[0].textContent};
}
const NUMC=new Set(['Peso (kg)','Boca (cm)','Espessura (µ)','Aparas (kg)','Caixas','Kg produzido','Peso rodado (kg)','Lançamentos','Kg','Bobinas','Kg extrusado','Aparas extrusão (kg)','Kg picotado','Aparas picotagem (kg)']);
const INT=new Set(['Caixas','Lançamentos','Bobinas']);
function rRel(F){
  const {de,ate}=periodo();precisa(de,ate);
  const R=relDados(F),m=P(S.me,'master')&&['bob','apx','pic'].includes(R.t);
  const op=geral()?$('fl-op').value:S.me.mat;
  $('rl-sub').textContent=`${R.rows.length} linhas · ${br(de)} a ${br(ate)}${op?' · '+nomeDe(op):''}${$('fl-tu').value?' · '+TUR[$('fl-tu').value]+' turno':''}`;
  const fmt=(c,v)=>typeof v==='number'?(INT.has(c)?ni(v):nf(v,2)):esc(v);
  $('rl-tab').innerHTML='<thead><tr>'+R.cols.map(c=>`<th class="${NUMC.has(c)?'n':''}">${esc(c)}</th>`).join('')+(m?'<th></th>':'')+'</tr></thead><tbody>'+
    (R.rows.slice(0,500).map((r,i)=>`<tr class="${r._r?.cancelado?'cx':''}">${r.v.map((v,j)=>`<td class="${NUMC.has(R.cols[j])?'n':''}">${fmt(R.cols[j],v)}</td>`).join('')}${m?`<td>${r._r.cancelado?'':`<button class="lnk danger" data-cx="${i}">Cancelar</button>`}</td>`:''}</tr>`).join('')||`<tr><td colspan="${R.cols.length}" class="muted">Nenhum dado no período.</td></tr>`)+'</tbody>';
  if(R.rows.length>500)$('rl-sub').textContent+=' · tela mostra 500; os arquivos levam todas';
  rRel.last=R;
}
async function exportar(tipo){
  const R=relDados(flat());const {de,ate}=periodo();const nome='relatorio-'+R.t+'-'+de+'_a_'+ate;
  const txt=(c,v)=>typeof v==='number'?String(v).replace('.',','):String(v??'');
  if(tipo==='copy'){const tsv=[R.cols,...R.rows.map(r=>r.v)].map(l=>l.map((v,j)=>txt(R.cols[j],v)).join('\t')).join('\n');try{await navigator.clipboard.writeText(tsv);toast('Tabela copiada. Cole no Excel ou Google Planilhas.')}catch{toast('Não foi possível copiar.',true)}return}
  if(tipo==='csv'){const qv=v=>{const s=txt('',v);return /[";\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};salvar(nome+'.csv','\ufeff'+[R.cols,...R.rows.map(r=>r.v)].map(l=>l.map(qv).join(';')).join('\r\n'));return}
  try{
    if(tipo==='xlsx'){const X=await libX();const wb=X.utils.book_new();
      const ws=X.utils.aoa_to_sheet([[R.titulo+' · '+br(de)+' a '+br(ate)],[],R.cols,...R.rows.map(r=>r.v)]);ws['!cols']=R.cols.map(c=>({wch:Math.max(10,c.length+2)}));X.utils.book_append_sheet(wb,ws,R.titulo.slice(0,31));
      if(R.t!=='res'){const F=flat();const RS=resumoOps(filtra(F.B,txtB),filtra(F.A,txtA),filtra(F.PC,txtP));X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['Operador','Matrícula','Bobinas','Kg extrusado','Aparas extrusão (kg)','Caixas','Kg picotado','Peso rodado (kg)','Aparas picotagem (kg)'],...RS.map(o=>[o.nome,o.mat,o.bob,+o.kg.toFixed(2),+o.apx.toFixed(2),o.cx,+o.kgp.toFixed(2),+o.rod.toFixed(2),+o.app.toFixed(2)])]),'Resumo por operador')}
      salvar(nome+'.xlsx',new Blob([X.write(wb,{type:'array',bookType:'xlsx'})]));}
    if(tipo==='pdf'){const {jsPDF}=await libPdf();const pdf=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
      pdf.setFont('helvetica','bold');pdf.setFontSize(15);pdf.text(R.titulo,12,14);pdf.setFont('helvetica','normal');pdf.setFontSize(10);
      pdf.text(`Período: ${br(de)} a ${br(ate)} · Gerado por ${S.me.nome} em ${new Date().toLocaleString('pt-BR')}`,12,20);
      pdf.autoTable({startY:25,head:[R.cols],body:R.rows.map(r=>r.v.map((v,j)=>typeof v==='number'?(INT.has(R.cols[j])?ni(v):nf(v,2)):String(v??''))),styles:{fontSize:8,cellPadding:1.6},headStyles:{fillColor:[0,168,98]},margin:{left:12,right:12}});
      salvar(nome+'.pdf',pdf.output('blob'));}
  }catch(e){toast(e.message,true)}
}
async function cancelar(i){
  const r=rRel.last?.rows[i];if(!r?._r)return;const x=r._r;
  const why=await ask('Cancelar lançamento','O lançamento fica no histórico marcado como cancelado e sai dos totais.','Motivo do cancelamento','');if(why===null)return;
  const c={cancelado:true,cancelado_por:S.me.mat,cancelado_em:new Date().toISOString(),motivo_cancel:why};
  try{
    if(r._s==='bob'){const d=await q(sb.from('bobinas').update(c).eq('codigo',x.codigo).select().single());S.B.set(d.codigo,rowB(d))}
    else if(r._s==='apx'){const d=await q(sb.from('aparas_ext').update(c).eq('id',x.id).select().single());S.A.set(d.id,rowA(d))}
    else{const d=await q(sb.from('picotagem').update(c).eq('id',x.id).select().single());S.PC.set(d.id,rowP(d))}
    toast('Lançamento cancelado');render();
  }catch(e){toast(erroTxt(e),true)}
}

/* ---------- usuários ---------- */
function rUsers(){
  const L=Object.values(S.users).sort((a,b)=>a.mat.localeCompare(b.mat));
  const pp=[['ext','Extrusão'],['pic','Picotagem'],['geral','Vê tudo'],['master','Master']];
  $('us-tab').innerHTML='<thead><tr><th>Matrícula</th><th>Nome</th><th>Usuário</th><th>Acessos</th><th>Situação</th><th>Ações</th></tr></thead><tbody>'+L.map(u=>`<tr>
    <td>${esc(u.mat)}</td><td><b>${esc(u.nome)}</b></td><td>${esc(u.login)}</td>
    <td><div class="perm">${pp.map(([k,l])=>`<label><input type="checkbox" data-um="${esc(u.mat)}" data-up="${k}" ${u.perm[k]?'checked':''} ${u.mat===S.me.mat&&k==='master'?'disabled':''}> ${l}</label>`).join('')}</div></td>
    <td>${u.ativo?'<span class="tag">Autorizado</span>':'<span class="tag r">Bloqueado</span>'}</td>
    <td>${u.mat===S.me.mat?'<span class="muted small">você</span>':`<button class="lnk ${u.ativo?'danger':''}" data-ua="${esc(u.mat)}">${u.ativo?'Bloquear acesso':'Autorizar acesso'}</button>`}<button class="lnk" data-us="${esc(u.mat)}">Nova senha</button><button class="lnk" data-un="${esc(u.mat)}">Renomear</button></td></tr>`).join('')+'</tbody>';
}
async function novoUsuario(e,master){
  e.preventDefault();const px=master?'su':'us';const err=$(px+'-err');err.textContent='';
  const nome=$(px+'-nome').value.trim(),login=$(px+'-user').value.trim().toLowerCase(),senha=$(px+'-pass').value;
  if(nome.length<2||!/^[a-z0-9._-]{3,30}$/.test(login)){err.textContent='Usuário com 3 a 30 letras minúsculas, números, ponto, hífen ou sublinhado.';return}
  if(senha.length<6){err.textContent='A senha precisa ter pelo menos 6 caracteres.';return}
  if(master&&senha!==$('su-pass2').value){err.textContent='As senhas não conferem.';return}
  const btn=e.submitter||e.target.querySelector('button[type=submit]');btn.disabled=true;
  try{
    if(master){
      await q(sb.rpc('criar_primeiro_master',{p_nome:nome,p_login:login,p_senha:senha}));
      const {error}=await sb.auth.signInWithPassword({email:EMAIL(login),password:senha});if(error)throw error;
      for(const f of ['su-pass','su-pass2'])$(f).value='';await entrar();toast('Usuário master criado. Cadastre as máquinas e os operadores.');
    }else{
      const p=await q(sb.rpc('criar_usuario',{p_nome:nome,p_login:login,p_senha:senha,p_ext:$('us-p-ext').checked,p_pic:$('us-p-pic').checked,p_geral:$('us-p-geral').checked,p_master:$('us-p-master').checked}));
      for(const f of ['us-nome','us-user','us-pass'])$(f).value='';
      await carregarUsuarios();fillOps();render();toast('Usuário '+nome+' cadastrado com matrícula '+(Array.isArray(p)?p[0]:p).mat);
    }
  }catch(x){err.textContent=erroTxt(x)}finally{btn.disabled=false}
}
function ask(t,p,l,v,pw){return new Promise(res=>{const d=$('dlg');$('dlg-t').textContent=t;$('dlg-p').textContent=p||'';$('dlg-l').textContent=l||'';$('dlg-in-w').hidden=!l;$('dlg-in').type=pw?'password':'text';$('dlg-in').value=v||'';$('dlg-err').textContent='';
  const done=x=>{res(x);$('dlg-ok').onclick=$('dlg-no').onclick=null;d.close()};
  $('dlg-no').onclick=()=>done(null);$('dlg-ok').onclick=ev=>{ev.preventDefault();if(pw&&$('dlg-in').value.length<6){$('dlg-err').textContent='Mínimo de 6 caracteres.';return}done(l?$('dlg-in').value.trim():'')};
  d.onclose=()=>res(null);try{d.showModal()}catch{d.setAttribute('open','')};if(l)setTimeout(()=>$('dlg-in').focus(),30)})}
async function userAct(el){
  const run=async(fn,m)=>{try{await fn();await carregarUsuarios();render();toast(m)}catch(e){toast(erroTxt(e),true)}};
  const masters=()=>Object.values(S.users).filter(x=>x.ativo&&x.perm.master).length;
  if(el.dataset.ua){const u=S.users[el.dataset.ua];if(!u)return;
    if(u.ativo&&u.perm.master&&masters()<2){toast('É preciso manter pelo menos um master ativo.',true);return}
    run(()=>q(sb.rpc('definir_ativo',{p_id:u.id,p_ativo:!u.ativo})),u.ativo?'Acesso de '+u.nome+' bloqueado':'Acesso de '+u.nome+' autorizado')}
  if(el.dataset.us){const u=S.users[el.dataset.us];const s=await ask('Nova senha para '+u.nome,'Passe a nova senha ao operador pessoalmente.','Nova senha','',true);if(!s)return;run(()=>q(sb.rpc('redefinir_senha',{p_id:u.id,p_senha:s})),'Senha de '+u.nome+' redefinida')}
  if(el.dataset.un){const u=S.users[el.dataset.un];const n=await ask('Renomear usuário','O nome aparece no painel e nos relatórios.','Nome completo',u.nome);if(!n||n===u.nome)return;run(()=>q(sb.from('perfis').update({nome:n}).eq('id',u.id)),'Nome atualizado')}
}
async function minhaSenha(){
  const s=await ask('Trocar minha senha','A nova senha vale a partir do próximo acesso.','Nova senha','',true);if(!s)return;
  const {error}=await sb.auth.updateUser({password:s});toast(error?erroTxt(error):'Senha alterada',!!error);
}

/* ---------- eventos ---------- */
$('f-login').addEventListener('submit',login);
$('f-setup').addEventListener('submit',e=>novoUsuario(e,true));
$('f-us').addEventListener('submit',e=>novoUsuario(e,false));
$('f-ext').addEventListener('submit',salvarBobina);
$('f-apx').addEventListener('submit',salvarApara);
$('f-pic').addEventListener('submit',salvarPic);
$('f-ras').addEventListener('submit',rastrear);
$('f-maq').addEventListener('submit',e=>addMaq(e,'ext'));
$('f-maqcs').addEventListener('submit',e=>addMaq(e,'cs'));
$('sair').addEventListener('click',()=>logout());
$('minha-senha').addEventListener('click',minhaSenha);
$('pc-add').addEventListener('click',addBobina);
$('pc-cod').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addBobina()}});
$('pc-addit').addEventListener('click',()=>{S.pi.push({medida:'',caixas:'',kg:''});rPicForm();$('pi-m-'+(S.pi.length-1)).focus()});
$('pc-rod').addEventListener('input',()=>{S.rodEdit=true;totPic()});
$('pc-ap').addEventListener('input',totPic);
$('pc-itens').addEventListener('input',e=>{const t=e.target;if(t.dataset.i!=null){S.pi[+t.dataset.i][t.dataset.f]=t.value;totPic()}});
$('ex-ult').addEventListener('click',e=>{if(e.target.id==='ex-etq')etiqueta(S.ult.codigo);if(e.target.id==='ex-cop')navigator.clipboard.writeText(S.ult.codigo).then(()=>toast('Código copiado'),()=>toast('Não foi possível copiar',true))});
for(const id of ['ex-data','ex-turno','pc-data','pc-turno'])$(id).addEventListener('change',render);
for(const id of ['fl-per','fl-de','fl-ate','fl-op','fl-tu','rl-tipo'])$(id).addEventListener('change',e=>{if(e.target.id==='fl-de'||e.target.id==='fl-ate')$('fl-per').value='pers';render()});
let rT;$('fl-q').addEventListener('input',()=>{clearTimeout(rT);rT=setTimeout(render,150)});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.v)go(b.dataset.v);
  if(b.dataset.etq)etiqueta(b.dataset.etq);
  if(b.dataset.rmb!=null){S.pb.splice(+b.dataset.rmb,1);if(!S.rodEdit)$('pc-rod').value=S.pb.length?+sum(S.pb,x=>x.peso).toFixed(2):'';rPicForm()}
  if(b.dataset.rmi!=null){S.pi.splice(+b.dataset.rmi,1);$('pc-itens').innerHTML='';rPicForm()}
  if(b.dataset.exp)exportar(b.dataset.exp);
  if(b.dataset.rmq!=null){const k=b.dataset.mt;removeMaq(k,MQ[k].lista()[+b.dataset.rmq])}
  if(b.dataset.cx!=null)cancelar(+b.dataset.cx);
  if(b.dataset.ua||b.dataset.us||b.dataset.un)userAct(b);
});
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset.um)return;const u=S.users[t.dataset.um];if(!u)return;
  if(t.dataset.up==='master'&&!t.checked&&Object.values(S.users).filter(x=>x.ativo&&x.perm.master).length<2){t.checked=true;toast('É preciso manter pelo menos um master.',true);return}
  try{await q(sb.from('perfis').update({['perm_'+t.dataset.up]:t.checked}).eq('id',u.id));await carregarUsuarios();toast('Acesso de '+u.nome+' atualizado')}catch(x){t.checked=!t.checked;toast(erroTxt(x),true)}});

/* ---------- início ---------- */
function setDefaults(){for(const p of ['ex','ax','pc']){$(p+'-data').value=dataTurno();$(p+'-turno').value=turnoAgora()}}
async function start(){
  setDefaults();rPicForm();periodo();
  const C=window.CONFIG;
  if(!C||!C.url||/COLE_AQUI/.test(C.url+C.key)){msg('Configuração pendente','Abra o arquivo config.js e cole a Project URL e a chave anon do seu projeto Supabase.');return}
  if(!window.supabase?.createClient){msg('Sem conexão','Não foi possível carregar o sistema. Verifique a internet e recarregue a página.');return}
  /* tolera erros comuns de cópia: espaços, /rest/v1 no fim do endereço, ponto no fim da chave */
  const url=String(C.url).trim().replace(/\/(rest|auth)\/v1\/?.*$/,'').replace(/\/+$/,'');
  const key=String(C.key).trim().replace(/[.\s]+$/,'');
  sb=window.supabase.createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true}});
  const {data:{session}}=await sb.auth.getSession();
  if(session)await entrar();else await telaEntrada();
  setInterval(atualizar,60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)atualizar()});
}
start();
}
