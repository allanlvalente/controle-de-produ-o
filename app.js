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
const S={maqs:[],cs:[],users:{},me:null,view:null,pb:[],pi:[],sit:{},piId:null,AB:[],NM:[],ult:null,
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
  if(/cancelar_lancamento/i.test(m))return 'O banco de dados precisa ser atualizado: rode o arquivo atualizacao-02-cancelar-e-desfazer.sql no SQL Editor do Supabase.';
  if(/(column|coluna).*(status|pic_)|abrir_producao|fechar_producao|adicionar_bobina|Could not find the function|schema cache/i.test(m))return 'O banco de dados precisa ser atualizado: rode o arquivo atualizacao-01-producao-em-aberto.sql no SQL Editor do Supabase.';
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
const canc=r=>({cancelado:!!r.cancelado,canceladoPor:r.cancelado_por,canceladoEm:r.cancelado_em,motivoCancel:r.motivo_cancel,reativadoPor:r.reativado_por,reativadoEm:r.reativado_em});
const rowB=r=>({id:r.codigo,codigo:r.codigo,seq:r.seq,mat:r.mat,data:r.data,turno:r.turno,maquina:r.maquina,peso:+r.peso,boca:+r.boca,espessura:+r.espessura,obs:r.obs||'',criado:r.criado_em,picStatus:r.pic_status||null,picMaquina:r.pic_maquina,picMat:r.pic_mat,picEm:r.pic_em,...canc(r)});
const rowA=r=>({id:r.id,mat:r.mat,data:r.data,turno:r.turno,kg:+r.kg,obs:r.obs||'',criado:r.criado_em,...canc(r)});
const rowP=r=>({id:r.id,mat:r.mat,data:r.data,turno:r.turno,maquina:r.maquina,bobinas:r.bobinas||[],codigos:r.codigos||[],itens:r.itens||[],caixas:+r.caixas,kg:+r.kg,pesoRodado:+r.peso_rodado,apara:+r.apara,obs:r.obs||'',criado:r.criado_em,status:r.status||'fechada',abertoEm:r.aberto_em,fechadoEm:r.fechado_em,...canc(r)});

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
    S.me=eu;await carregarMaquinas();await carregarAbertas();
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
  try{await Promise.all([carregarUsuarios(),carregarMaquinas()]);await carregarAbertas()}catch(e){msg('Erro ao carregar',erroTxt(e));return}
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
const ok=r=>!r.cancelado&&r.status!=='aberta';   // produção em aberto ainda não entra nos totais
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
  rAgora();
  const PB=porBoca(p);
  $('pn-boca').innerHTML='<thead><tr><th>Boca (cm)</th><th class="n">Caixas</th><th class="n">Kg produzido</th><th class="n">Bobinas que terminaram</th><th class="n">Kg dessas bobinas</th><th class="n">Rendimento</th></tr></thead><tbody>'+
    (PB.map(o=>`<tr><td>${o.boca==null?'<span class="muted">sem boca (lançamento antigo)</span>':nf(o.boca)}</td><td class="n">${ni(o.cx)}</td><td class="n">${nf(o.kg)}</td><td class="n">${ni(o.nb)}</td><td class="n">${nf(o.kb)}</td><td class="n">${pct(o.kg,o.kb)}</td></tr>`).join('')||'<tr><td colspan="6" class="muted">Nenhuma produção de picotagem fechada no período.</td></tr>')+'</tbody>';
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
/* kg por boca: o que saiu em caixas × o que entrou de bobina mãe (só as que terminaram) */
function porBoca(p){
  const m={};const g=b=>m[b??'x']??={boca:b,cx:0,kg:0,nb:0,kb:0};
  p.forEach(r=>{r.itens.forEach(i=>{const o=g(i.boca!=null&&i.boca!==''?+i.boca:null);o.cx+=+i.caixas||0;o.kg+=+i.kg||0});
    r.bobinas.forEach(b=>{if(b.situacao==='terminou'){const o=g(+b.boca);o.nb++;o.kb+=+b.peso||0}})});
  return Object.values(m).sort((a,b)=>(a.boca??1e9)-(b.boca??1e9));
}
/* o que está em cada máquina de corte e solda agora */
function rAgora(){
  const w=$('pn-agora-w');w.hidden=!geral();if(!geral())return;
  const ms=[...new Set([...S.cs,...S.AB.map(p=>p.maquina),...S.NM.map(b=>b.pic_maquina)])],agora=Date.now();
  $('pn-agora').innerHTML='<thead><tr><th>Máquina</th><th>Situação</th><th>Operador</th><th>Desde</th><th>Bobinas na máquina</th><th></th></tr></thead><tbody>'+
    (ms.map(m=>{const ab=abertaNa(m),hd=naMaq(m);
      if(ab){const h=ab.abertoEm?(agora-new Date(ab.abertoEm))/36e5:0;
        return `<tr><td><b>${esc(m)}</b></td><td><span class="tag">Em produção</span>${h>12?` <span class="tag r">aberta há ${ni(h)} h — esqueceram de fechar?</span>`:''}</td><td>${esc(nomeDe(ab.mat))}</td><td>${dataHora(ab.abertoEm)}</td><td class="small">${ab.bobinas.map(b=>esc(b.codigo)+' · boca '+nf(b.boca)).join('<br>')}</td><td>${P(S.me,'master')?`<button class="lnk danger" data-dsc="${esc(ab.id)}">Descartar</button>`:''}</td></tr>`}
      if(hd.length)return `<tr><td><b>${esc(m)}</b></td><td><span class="tag a">Parada com bobina</span></td><td>${esc(nomeDe(hd[0].pic_mat))} deixou</td><td>${dataHora(hd[0].pic_em)}</td><td class="small">${hd.map(b=>esc(b.codigo)+' · boca '+nf(b.boca)).join('<br>')}</td><td></td></tr>`;
      return `<tr><td><b>${esc(m)}</b></td><td class="muted">Livre</td><td></td><td></td><td></td><td></td></tr>`}).join('')||'<tr><td colspan="6" class="muted">Nenhuma máquina de corte e solda cadastrada.</td></tr>')+'</tbody>';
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
  const ab=minha();
  const d=ab?ab.data:($('pc-data').value||dataTurno()),t=ab?ab.turno:$('pc-turno').value;precisa(d,d);
  const l=F.PC.filter(r=>r.mat===S.me.mat&&r.data===d&&r.turno===t),v=l.filter(ok);
  $('pc-meu-sub').textContent=br(d)+' · '+TUR[t]+' turno';
  $('pc-meu').innerHTML=`<span>Caixas <b>${ni(sum(v,r=>r.caixas))}</b></span><span>Produzido <b>${nf(sum(v,r=>r.kg))} kg</b></span><span>Aparas <b>${nf(sum(v,r=>r.apara))} kg</b></span>`;
  $('pc-lista').innerHTML='<thead><tr><th>Máquina</th><th>Medidas</th><th class="n">Caixas</th><th class="n">Kg</th><th>Bobinas</th></tr></thead><tbody>'+
    (l.map(r=>`<tr class="${r.cancelado?'cx':''}"><td>${esc(r.maquina||'–')}${r.status==='aberta'?' <span class="tag a">em aberto</span>':''}</td><td>${esc(r.itens.map(i=>i.medida+' ('+ni(i.caixas)+' cx)').join(', '))}</td><td class="n">${ni(r.caixas)}</td><td class="n">${nf(r.kg)}</td><td class="small">${r.bobinas.map(b=>esc(b.codigo)+(b.situacao==='ficou'?' <span class="tag a">ficou</span>':'')).join(', ')}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">Nenhuma produção neste turno ainda.</td></tr>')+'</tbody>';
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
async function acharBobina(code,fresco){
  const p=parseCod(code);if(!p)return null;
  let b=fresco?null:S.B.get(p.codigo);
  if(!b){const r=await q(sb.from('bobinas').select('*').eq('codigo',p.codigo).maybeSingle());if(!r)return null;b=rowB(r);S.B.set(b.codigo,b)}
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

/* ---------- picotagem: ABRIR no início do turno, FECHAR no fim ---------- */
const UCX=()=>Math.max(1,Math.round(+window.CONFIG?.unidadesPorCaixa||6));
const nfx=s=>parseFloat(String(s??'').replace(',','.'));
const hora=ts=>ts?new Date(ts).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'';
const dataHora=ts=>ts?new Date(ts).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
const minha=()=>S.AB.find(p=>p.mat===S.me?.mat);
const abertaNa=m=>S.AB.find(p=>p.maquina===m);
const naMaq=m=>S.NM.filter(b=>b.pic_status==='na_maquina'&&b.pic_maquina===m);
const bocasDe=ab=>[...new Set(ab.bobinas.map(b=>+b.boca))].sort((a,b)=>a-b);
const novoIt=ab=>{const bs=ab?bocasDe(ab):[];return {boca:bs.length===1?String(bs[0]):'',comprimento:'',caixas:'',peso_un:''}};
function calcIt(it){const cx=Math.round(nfx(it.caixas)),pu=nfx(it.peso_un),ok=it.boca!==''&&nfx(it.comprimento)>0&&cx>0&&pu>0,pcx=UCX()*pu/1000;return {ok,cx:ok?cx:0,pcx:ok?pcx:0,kg:ok?cx*pcx:0}}
/* rascunho do fechamento guardado no computador (não perde se a página recarregar) */
const RK=id=>'pic-rascunho-'+id;
function lerRasc(id){try{return JSON.parse(localStorage.getItem(RK(id)))}catch{return null}}
function guardaRasc(){const p=minha();if(!p)return;try{localStorage.setItem(RK(p.id),JSON.stringify({pi:S.pi,sit:S.sit,ap:$('pc-ap').value,obs:$('pc-obs').value}))}catch{}}
function apagaRasc(id){try{localStorage.removeItem(RK(id))}catch{}}

async function carregarAbertas(){
  const [a,n]=await Promise.all([
    q(sb.from('picotagem').select('*').eq('status','aberta').eq('cancelado',false)),
    q(sb.from('bobinas').select('codigo,boca,peso,espessura,maquina,mat,pic_status,pic_maquina,pic_mat,pic_em').in('pic_status',['em_uso','na_maquina']))]);
  S.AB=a.map(rowP);S.NM=n;S.AB.forEach(p=>S.PC.set(p.id,p));
  for(const id of [...S.PC.keys()]){const p=S.PC.get(id);if(p.status==='aberta'&&!S.AB.some(x=>x.id===id))S.PC.delete(id)}
}
async function aposPic(r){const p=rowP(Array.isArray(r)?r[0]:r);S.PC.set(p.id,p);try{await carregarAbertas()}catch{}render();return p}
function avisoBob(b,maq){
  if(b.cancelado)return 'A bobina '+b.codigo+' foi cancelada pelo master.';
  if(b.picStatus==='finalizada')return 'A bobina '+b.codigo+' já foi finalizada em outra produção.';
  if(b.picStatus==='em_uso')return 'A bobina '+b.codigo+' está em uso agora na máquina '+b.picMaquina+'.';
  if(b.picStatus==='na_maquina'&&b.picMaquina!==maq)return 'A bobina '+b.codigo+' ficou montada na máquina '+b.picMaquina+'. Ela só pode continuar lá.';
  return '';
}
async function addBobina(){
  const er=$('pc-cerr');er.textContent='';const p=parseCod($('pc-cod').value);
  if(!p){er.textContent='Código inválido. Formato: BM-2651-007-012';return}
  const ab=minha();$('pc-add').disabled=true;
  try{
    if(ab){
      if(ab.codigos.includes(p.codigo)){er.textContent='Essa bobina já está nesta produção.';return}
      await aposPic(await q(sb.rpc('adicionar_bobina',{p_id:ab.id,p_codigo:p.codigo})));toast('Bobina '+p.codigo+' entrou na produção');
    }else{
      if(S.pb.some(b=>b.codigo===p.codigo)||naMaq($('pc-maq').value).some(b=>b.codigo===p.codigo)){er.textContent='Essa bobina já está na lista.';return}
      const r=await q(sb.from('bobinas').select('*').eq('codigo',p.codigo).maybeSingle());
      if(!r){er.textContent='Bobina '+p.codigo+' não encontrada.';return}
      const b=rowB(r);S.B.set(b.codigo,b);
      const av=avisoBob(b,$('pc-maq').value);if(av){er.textContent=av;return}
      S.pb.push({codigo:b.codigo,peso:b.peso,boca:b.boca,espessura:b.espessura,extrusor:nomeDe(b.mat),mat:b.mat,data:b.data,turno:b.turno,extrusora:b.maquina});
      rPicForm();
    }
    $('pc-cod').value='';$('pc-cod').focus();
  }catch(x){er.textContent=erroTxt(x)}finally{$('pc-add').disabled=false}
}
async function tirarBobina(cod){
  const ab=minha();
  if(!ab){S.pb=S.pb.filter(b=>b.codigo!==cod);rPicForm();return}
  if(await ask('Tirar a bobina '+cod+' desta produção?','Use só se ela foi lida por engano. Ela volta para onde estava antes.')===null)return;
  try{delete S.sit[cod];guardaRasc();await aposPic(await q(sb.rpc('remover_bobina',{p_id:ab.id,p_codigo:cod})));toast('Bobina retirada da produção')}catch(x){toast(erroTxt(x),true)}
}
async function descartar(id){
  const p=S.AB.find(x=>x.id===id);if(!p)return;
  if(await ask('Descartar a produção aberta?',`${p.maquina}, aberta por ${nomeDe(p.mat)}. As bobinas voltam para onde estavam. Use só se a produção foi aberta por engano.`)===null)return;
  try{await q(sb.rpc('descartar_producao',{p_id:id}));apagaRasc(id);S.PC.delete(id);if(S.piId===id)S.piId=null;await carregarAbertas();render();toast('Abertura descartada')}catch(x){toast(erroTxt(x),true)}
}
function bobChips(L,fe){
  const h=L.map((b,i)=>{const s=S.sit[b.codigo];return `<div class="chip ${fe&&!s?'pend':''}"><div><b>${esc(b.codigo)}</b> <small>· boca ${nf(b.boca)} cm · ${nf(b.peso,2)} kg · ${nf(b.espessura)} µ · ${esc(b.extrusora||'')} · extrusor ${esc(b.extrusor||nomeDe(b.mat))}</small>${b.herdada?` <span class="tag a">veio do turno anterior${b.deixada_por?' · '+esc(nomeDe(b.deixada_por)):''}</span>`:''}
    ${fe?`<div class="sit" role="radiogroup" aria-label="Situação da bobina ${esc(b.codigo)} no fim do turno"><label><input type="radio" name="sit-${i}" data-sit="${esc(b.codigo)}" value="terminou" ${s==='terminou'?'checked':''}> Terminou</label><label><input type="radio" name="sit-${i}" data-sit="${esc(b.codigo)}" value="ficou" ${s==='ficou'?'checked':''}> Ficou na máquina</label></div>`:''}</div>
    <button type="button" class="lnk danger" data-rmb="${esc(b.codigo)}" aria-label="Tirar a bobina ${esc(b.codigo)}">Remover</button></div>`}).join('')||'<p class="muted small" style="margin:0">Nenhuma bobina lida ainda.</p>';
  if($('pc-bobs').innerHTML!==h)$('pc-bobs').innerHTML=h;
}
function rItens(ab){
  const bs=bocasDe(ab),sig=ab.id+'|'+bs.join(',')+'|'+S.pi.length,el=$('pc-itens');
  if(el.dataset.sig!==sig){el.dataset.sig=sig;
    el.innerHTML=S.pi.map((it,i)=>`<div class="it">
    <div><label for="pi-b-${i}">Boca (cm)</label><select id="pi-b-${i}" data-i="${i}" data-f="boca"><option value="">Escolha</option>${bs.map(x=>`<option value="${x}" ${it.boca!==''&&+it.boca===x?'selected':''}>${nf(x)}</option>`).join('')}</select></div>
    <div><label for="pi-c-${i}">Comprimento (cm)</label><input id="pi-c-${i}" data-i="${i}" data-f="comprimento" type="number" inputmode="decimal" min="0" step="0.1" value="${esc(it.comprimento)}"></div>
    <div><label for="pi-x-${i}">Caixas</label><input id="pi-x-${i}" data-i="${i}" data-f="caixas" type="number" inputmode="numeric" min="0" step="1" value="${esc(it.caixas)}"></div>
    <div><label for="pi-p-${i}">Peso da unidade (g)</label><input id="pi-p-${i}" data-i="${i}" data-f="peso_un" type="number" inputmode="decimal" min="0" step="0.1" value="${esc(it.peso_un)}"></div>
    <button type="button" class="lnk danger" data-rmi="${i}" ${S.pi.length<2?'disabled':''} aria-label="Remover medida">Remover</button>
    <p class="calc" id="pi-calc-${i}"></p></div>`).join('')}
  S.pi.forEach((it,i)=>{const c=calcIt(it),o=$('pi-calc-'+i);if(o)o.innerHTML=c.ok?`Caixa: ${UCX()} un × ${nf(nfx(it.peso_un),1)} g = <b>${nf(c.pcx,3)} kg</b> · Total: ${ni(c.cx)} caixas × ${nf(c.pcx,3)} kg = <b>${nf(c.kg,2)} kg</b>`:'Preencha boca, comprimento, caixas e peso da unidade.'});
}
function totPic(){
  const ab=minha();if(!ab){$('pc-tot').innerHTML='';return}
  const C=S.pi.map(calcIt),cx=sum(C,c=>c.cx),kg=sum(C,c=>c.kg),ap=num('pc-ap'),pb={};
  S.pi.forEach((it,i)=>{if(C[i].ok)pb[it.boca]=(pb[it.boca]||0)+C[i].kg});
  $('pc-tot').innerHTML=`<span>Caixas <b>${ni(cx)}</b></span><span>Produzido <b>${nf(kg,2)} kg</b></span><span>Aparas <b>${nf(ap,2)} kg</b></span><span>% aparas <b>${pct(ap,kg+ap)}</b></span>`+
    (Object.keys(pb).length?`<span class="small" style="flex-basis:100%;font-weight:500">${Object.entries(pb).sort((a,b)=>a[0]-b[0]).map(([b,k])=>'Boca '+nf(+b)+': '+nf(k,2)+' kg').join(' · ')}</span>`:'');
}
function rPicForm(){
  if(!S.me)return;
  const ab=minha(),fe=!!ab;
  $('pc-tit').textContent=fe?'Produção em aberto':'Abrir produção';
  $('pc-ajuda').textContent=fe?'No fim do turno: lance as medidas produzidas e as aparas, e marque se cada bobina terminou ou ficou na máquina. Se colocar outra bobina durante o turno, leia o código dela aqui.'
    :'No início do turno: escolha a máquina e leia o código de barras das bobinas mães que vai rodar. Caixas, quilos e aparas você lança no fim do turno.';
  document.querySelectorAll('#f-pic .pc-ab').forEach(e=>e.hidden=fe);
  document.querySelectorAll('#f-pic .pc-fe').forEach(e=>e.hidden=!fe);
  $('pc-cab').hidden=!fe;$('pc-btn').textContent=fe?'Fechar produção':'Abrir produção';
  $('pc-codtxt').textContent=fe?'(leia aqui se colocar mais uma bobina na máquina)':'(leia o código de barras da etiqueta ou digite)';
  if(fe){
    if(S.piId!==ab.id){const r=lerRasc(ab.id);S.piId=ab.id;S.pi=r?.pi?.length?r.pi:[novoIt(ab)];S.sit=r?.sit||{};$('pc-ap').value=r?.ap||'';$('pc-obs').value=r?.obs||'';$('pc-itens').dataset.sig=''}
    for(const k of Object.keys(S.sit))if(!ab.codigos.includes(k))delete S.sit[k];
    $('pc-cab').innerHTML=`<b>${esc(ab.maquina)}</b> · ${br(ab.data)}, ${TUR[ab.turno]} turno${ab.abertoEm?' · aberta às '+hora(ab.abertoEm):''}`;
    $('pc-ucx').textContent='(cada caixa tem '+UCX()+' unidades)';
    bobChips(ab.bobinas,true);rItens(ab);
  }else{
    if(S.piId){S.piId=null;S.pi=[];S.sit={}}
    const m=$('pc-maq').value,hd=m?naMaq(m):[],oc=m?abertaNa(m):null;
    $('pc-maqinfo').hidden=!(hd.length||oc);
    $('pc-maqinfo').innerHTML=oc?`<p class="err" style="margin:0">A ${esc(m)} já tem produção em aberto de ${esc(nomeDe(oc.mat))}. Ela precisa fechar antes de você abrir.</p>`
      :hd.length?`<div class="aberta"><b>Ficou bobina nesta máquina</b> — ela entra sozinha na sua produção:<br>${hd.map(b=>`<span class="small">${esc(b.codigo)} · boca ${nf(b.boca)} cm · ${nf(b.peso,2)} kg · deixada por ${esc(nomeDe(b.pic_mat))}${b.pic_em?' em '+dataHora(b.pic_em):''}</span>`).join('<br>')}</div>`:'';
    bobChips(S.pb,false);
  }
  totPic();
}
async function salvarPic(e){
  e.preventDefault();const err=$('pc-err');err.textContent='';const ab=minha(),btn=$('pc-btn');
  if(!ab){
    const data=$('pc-data').value,turno=$('pc-turno').value,maquina=$('pc-maq').value;
    if(!data){err.textContent='Informe a data.';return}
    if(!S.cs.length){err.textContent='Nenhuma máquina de corte e solda cadastrada. Peça ao usuário master para cadastrar as máquinas.';return}
    if(!maquina){err.textContent='Selecione a máquina de corte e solda.';$('pc-maq').focus();return}
    const oc=abertaNa(maquina);if(oc){err.textContent='A '+maquina+' já tem produção em aberto de '+nomeDe(oc.mat)+'.';return}
    if(!S.pb.length&&!naMaq(maquina).length){err.textContent='Leia o código de pelo menos uma bobina mãe.';$('pc-cod').focus();return}
    btn.disabled=true;
    try{await aposPic(await q(sb.rpc('abrir_producao',{p_data:data,p_turno:turno,p_maquina:maquina,p_codigos:S.pb.map(b=>b.codigo)})));S.pb=[];rPicForm();
      toast('Produção aberta na '+maquina+'. No fim do turno, volte aqui para fechar.')}
    catch(x){err.textContent=erroTxt(x)}finally{btn.disabled=false}
    return;
  }
  const L=S.pi.map(it=>({it,c:calcIt(it)})).filter(({it})=>it.boca!==''||it.comprimento||it.caixas||it.peso_un);
  if(!L.length){err.textContent='Lance pelo menos uma medida produzida.';return}
  if(L.some(x=>!x.c.ok)){err.textContent='Cada medida precisa de boca, comprimento, caixas e peso da unidade.';return}
  const falta=ab.bobinas.find(b=>!S.sit[b.codigo]);
  if(falta){err.textContent='Marque se a bobina '+falta.codigo+' terminou ou ficou na máquina.';return}
  const ap=num('pc-ap');if(ap<0){err.textContent='Aparas não podem ser negativas.';return}
  const cx=sum(L,x=>x.c.cx),kg=sum(L,x=>x.c.kg),fic=ab.bobinas.filter(b=>S.sit[b.codigo]==='ficou').length;
  if(await ask('Fechar a produção?',`${ni(cx)} caixas · ${nf(kg,2)} kg · ${nf(ap,2)} kg de aparas.${fic?' '+fic+' bobina(s) ficam na máquina para o próximo turno.':''} Depois de fechar, só o master corrige.`)===null)return;
  btn.disabled=true;
  try{
    await aposPic(await q(sb.rpc('fechar_producao',{p_id:ab.id,p_apara:ap,p_obs:$('pc-obs').value.trim(),p_situacao:S.sit,
      p_itens:L.map(({it})=>({boca:nfx(it.boca),comprimento:nfx(it.comprimento),caixas:Math.round(nfx(it.caixas)),peso_un:nfx(it.peso_un),un_cx:UCX()}))})));
    apagaRasc(ab.id);S.piId=null;S.pi=[];S.sit={};$('pc-ap').value='';$('pc-obs').value='';$('pc-itens').dataset.sig='';$('pc-itens').innerHTML='';
    rPicForm();toast('Produção fechada: '+ni(cx)+' caixas, '+nf(kg,2)+' kg');
  }catch(x){err.textContent=erroTxt(x)}finally{btn.disabled=false}
}

/* ---------- rastrear ---------- */
async function rastrear(e){
  e?.preventDefault();const out=$('rs-res');const p=parseCod($('rs-cod').value);
  if(!p){out.innerHTML='<p class="err">Código inválido. Formato: BM-2651-007-012</p>';return}
  out.innerHTML='<p class="muted">Buscando…</p>';
  try{
    const b=await acharBobina(p.codigo,true);
    if(!b){out.innerHTML='<p class="err">Bobina '+esc(p.codigo)+' não encontrada.</p>';return}
    const usos=(await q(sb.from('picotagem').select('*').contains('codigos',[b.codigo]).order('data'))).map(rowP);
    const ms=P(S.me,'master'),st=b.picStatus;
    const sit=st==='em_uso'?`<span class="tag">Em uso</span> na ${esc(b.picMaquina)} · ${esc(nomeDe(b.picMat))} · desde ${dataHora(b.picEm)}`
      :st==='na_maquina'?`<span class="tag a">Ficou na máquina</span> ${esc(b.picMaquina)} · deixada por ${esc(nomeDe(b.picMat))} em ${dataHora(b.picEm)}`
      :st==='finalizada'?`<span class="tag">Finalizada</span>${b.picEm?' em '+dataHora(b.picEm):''}`:'Disponível — ainda não entrou na picotagem';
    const acoes=ms&&st==='na_maquina'?`<button class="lnk" data-lib="${esc(b.codigo)}" data-fin="1">Marcar como terminada</button><button class="lnk danger" data-lib="${esc(b.codigo)}" data-fin="0">Tirar da máquina (fica disponível)</button>`
      :ms&&st==='finalizada'?`<button class="lnk danger" data-lib="${esc(b.codigo)}" data-fin="0">Liberar de novo (fica disponível)</button>`:'';
    const sitUso=u=>{const x=u.bobinas.find(y=>y.codigo===b.codigo)?.situacao;return u.status==='aberta'?' <span class="tag a">produção em aberto</span>':x==='terminou'?' · <b>terminou aqui</b>':x==='ficou'?' · ficou na máquina':''};
    out.innerHTML=`<div class="two"><div class="card">
      <p class="small muted" style="margin:0">Bobina mãe ${b.cancelado?'<span class="tag r">cancelada</span>':''}</p><div class="code">${esc(b.codigo)}</div>
      <table><tbody>
      <tr><th>Extrusor</th><td>${esc(b.nome)} (${esc(b.mat)})</td></tr><tr><th>Data e turno</th><td>${br(b.data)} · ${TUR[b.turno]||''} turno</td></tr>
      <tr><th>Extrusora</th><td>${esc(b.maquina||'–')}</td></tr><tr><th>Peso</th><td>${nf(b.peso,2)} kg</td></tr><tr><th>Boca</th><td>${nf(b.boca)} cm</td></tr><tr><th>Espessura</th><td>${nf(b.espessura)} micras</td></tr>
      <tr><th>Observação</th><td>${esc(b.obs||'–')}</td></tr><tr><th>Lançado em</th><td>${esc(b.criado?new Date(b.criado).toLocaleString('pt-BR'):'')}</td></tr>
      <tr><th>Na picotagem</th><td>${sit}${acoes?'<br>'+acoes:''}</td></tr></tbody></table>
      <p><button class="pri" data-etq="${esc(b.codigo)}">Imprimir etiqueta</button></p></div>
      <div><h3>Onde foi rodada</h3>${usos.map(u=>`<div class="chip"><div><b>${br(u.data)} · ${TUR[u.turno]||''} turno</b> · ${esc(nomeDe(u.mat))} · <b>${esc(u.maquina)}</b>${sitUso(u)}${u.cancelado?' <span class="tag r">cancelado</span>':''}<br><small>${u.status==='aberta'?'Caixas e quilos são lançados quando o operador fechar a produção.':esc(u.itens.map(i=>i.medida+': '+ni(i.caixas)+' cx'+(i.kg?' ('+nf(i.kg)+' kg)':'')).join(' · '))+' · total da produção '+nf(u.kg)+' kg, aparas '+nf(u.apara)+' kg'}</small></div></div>`).join('')}
      ${!usos.length?'<p class="muted">Ainda não foi rodada na picotagem.</p>':''}</div></div>`;
  }catch(x){out.innerHTML='<p class="err">'+esc(erroTxt(x))+'</p>'}
}

/* ---------- relatórios ---------- */
function relDados(F){
  const t=$('rl-tipo').value;let cols,rows;
  if(t==='bob'){const L=filtra(F.B,txtB);cols=['Código','Data','Turno','Extrusor','Matrícula','Extrusora','Peso (kg)','Boca (cm)','Espessura (µ)','Rodada na picotagem','Observação','Situação'];
    rows=L.map(r=>({_r:r,_s:'bob',v:[r.codigo,br(r.data),TUR[r.turno],r.nome,r.mat,r.maquina||'',r.peso,r.boca,r.espessura,r.usos.length?'Sim':'Não',r.obs,sitTxt(r)]}))}
  else if(t==='apx'){const L=filtra(F.A,txtA);cols=['Data','Turno','Extrusor','Matrícula','Aparas (kg)','Motivo','Situação'];
    rows=L.map(r=>({_r:r,_s:'apx',v:[br(r.data),TUR[r.turno],r.nome,r.mat,r.kg,r.obs,sitTxt(r)]}))}
  else if(t==='pic'){const L=filtra(F.PC,txtP);cols=['Data','Turno','Picotador','Matrícula','Corte e solda','Medidas','Caixas','Kg produzido','Peso rodado (kg)','Aparas (kg)','Bobinas mães','Observação','Situação'];
    rows=L.map(r=>({_r:r,_s:'pic',v:[br(r.data),TUR[r.turno],r.nome,r.mat,r.maquina||'',r.itens.map(i=>i.medida+' ('+i.caixas+' cx'+(i.peso_un?', '+String(i.peso_un).replace('.',',')+' g/un':'')+')').join('; '),r.caixas,r.kg,r.pesoRodado,r.apara,r.bobinas.map(b=>b.codigo+(b.situacao==='ficou'?' (ficou na máquina)':b.situacao==='terminou'?' (terminou)':'')).join('; ')||r.codigos.join('; '),r.obs,sitTxt(r)]}))}
  else if(t==='boca'){const PB=porBoca(filtra(F.PC,txtP).filter(ok));cols=['Boca (cm)','Caixas','Kg produzido','Bobinas que terminaram','Kg dessas bobinas','Rendimento'];
    rows=PB.map(o=>({v:[o.boca==null?'sem boca (antigo)':o.boca,o.cx,+o.kg.toFixed(2),o.nb,+o.kb.toFixed(2),pct(o.kg,o.kb)]}))}
  else if(t==='med'){const L=filtra(F.PC,txtP).filter(ok);const m={};L.forEach(r=>r.itens.forEach(i=>{const o=m[i.medida+'|'+r.mat]??={med:i.medida,nome:r.nome,mat:r.mat,cx:0,kg:0,n:0};o.cx+=+i.caixas||0;o.kg+=+i.kg||0;o.n++}));
    cols=['Medida','Picotador','Matrícula','Lançamentos','Caixas','Kg'];rows=Object.values(m).sort((a,b)=>a.med.localeCompare(b.med)||b.cx-a.cx).map(o=>({v:[o.med,o.nome,o.mat,o.n,o.cx,+o.kg.toFixed(2)]}))}
  else{const R=resumoOps(filtra(F.B,txtB),filtra(F.A,txtA),filtra(F.PC,txtP));cols=['Operador','Matrícula','Bobinas','Kg extrusado','Aparas extrusão (kg)','Caixas','Kg picotado','Peso rodado (kg)','Aparas picotagem (kg)','% aparas'];
    rows=R.map(o=>({v:[o.nome,o.mat,o.bob,+o.kg.toFixed(2),+o.apx.toFixed(2),o.cx,+o.kgp.toFixed(2),+o.rod.toFixed(2),+o.app.toFixed(2),pct(o.apx+o.app,o.kg+o.kgp+o.apx+o.app)]}))}
  return {t,cols,rows,titulo:$('rl-tipo').selectedOptions[0].textContent};
}
const NUMC=new Set(['Boca (cm)','Bobinas que terminaram','Kg dessas bobinas','Rendimento','Peso (kg)','Boca (cm)','Espessura (µ)','Aparas (kg)','Caixas','Kg produzido','Peso rodado (kg)','Lançamentos','Kg','Bobinas','Kg extrusado','Aparas extrusão (kg)','Kg picotado','Aparas picotagem (kg)']);
const INT=new Set(['Caixas','Lançamentos','Bobinas','Bobinas que terminaram']);
/* situação do lançamento, com motivo e autor do cancelamento */
function sitTxt(r){
  if(r.cancelado)return 'Cancelado: '+(r.motivoCancel||'sem motivo')+' ('+nomeDe(r.canceladoPor)+(r.canceladoEm?', '+dataHora(r.canceladoEm):'')+')';
  if(r.status==='aberta')return 'Em aberto';
  if(r.reativadoPor)return 'Cancelamento desfeito ('+nomeDe(r.reativadoPor)+(r.reativadoEm?', '+dataHora(r.reativadoEm):'')+')';
  return '';
}
function rRel(F){
  const {de,ate}=periodo();precisa(de,ate);
  const R=relDados(F),m=P(S.me,'master')&&['bob','apx','pic'].includes(R.t);
  const op=geral()?$('fl-op').value:S.me.mat;
  $('rl-sub').textContent=`${R.rows.length} linhas · ${br(de)} a ${br(ate)}${op?' · '+nomeDe(op):''}${$('fl-tu').value?' · '+TUR[$('fl-tu').value]+' turno':''}`;
  const fmt=(c,v)=>typeof v==='number'?(INT.has(c)?ni(v):nf(v,2)):esc(v);
  $('rl-tab').innerHTML='<thead><tr>'+R.cols.map(c=>`<th class="${NUMC.has(c)?'n':''}">${esc(c)}</th>`).join('')+(m?'<th></th>':'')+'</tr></thead><tbody>'+
    (R.rows.slice(0,500).map((r,i)=>`<tr class="${r._r?.cancelado?'cx':''}">${r.v.map((v,j)=>`<td class="${NUMC.has(R.cols[j])?'n':''}">${fmt(R.cols[j],v)}</td>`).join('')}${m?`<td class="ac">${r._r.status==='aberta'?'':r._r.cancelado?`<button class="lnk" data-rv="${i}">Desfazer cancelamento</button>`:`<button class="lnk danger" data-cx="${i}">Cancelar</button>`}</td>`:''}</tr>`).join('')||`<tr><td colspan="${R.cols.length}" class="muted">Nenhum dado no período.</td></tr>`)+'</tbody>';
  if(R.rows.length>500)$('rl-sub').textContent+=' · tela mostra 500; os arquivos levam todas';
  if(P(S.me,'master')&&!m)$('rl-sub').textContent+=' · este relatório é um resumo: para cancelar ou desfazer, abra Bobinas extrusadas, Aparas da extrusão ou Produção de picotagem';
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
/* cancelar (com motivo obrigatório) ou desfazer o cancelamento */
async function cancelar(i,desfazer){
  const r=rRel.last?.rows[i];if(!r?._r)return;const x=r._r,id=r._s==='bob'?x.codigo:x.id;
  const oQue=r._s==='bob'?'a bobina '+x.codigo:r._s==='apx'?'as aparas de '+nomeDe(x.mat)+' ('+br(x.data)+')':'a produção de '+nomeDe(x.mat)+' na '+x.maquina+' ('+br(x.data)+')';
  let why='';
  if(desfazer){
    if(await ask('Desfazer o cancelamento?',`${oQue[0].toUpperCase()+oQue.slice(1)} volta a valer e entra de novo nos totais.${r._s==='pic'?' As bobinas mães voltam para a situação que essa produção deixou.':''} Motivo do cancelamento: ${x.motivoCancel||'–'}.`)===null)return;
  }else{
    for(;;){
      why=await ask('Cancelar '+oQue+'?',`O lançamento fica no histórico como cancelado e sai dos totais. Dá para desfazer depois.${r._s==='pic'?' As bobinas mães voltam para onde estavam antes dessa produção.':''}`,'Motivo do cancelamento (obrigatório)','');
      if(why===null)return;if(why.trim().length>=3)break;toast('Escreva o motivo do cancelamento.',true);
    }
  }
  try{
    await q(sb.rpc('cancelar_lancamento',{p_tipo:r._s,p_id:String(id),p_motivo:why,p_cancelar:!desfazer}));
    if(r._s==='bob'){const d=await q(sb.from('bobinas').select('*').eq('codigo',id).single());S.B.set(d.codigo,rowB(d))}
    else if(r._s==='apx'){const d=await q(sb.from('aparas_ext').select('*').eq('id',id).single());S.A.set(d.id,rowA(d))}
    else{const d=await q(sb.from('picotagem').select('*').eq('id',id).single());S.PC.set(d.id,rowP(d));try{await carregarAbertas()}catch{}}
    toast(desfazer?'Cancelamento desfeito':'Lançamento cancelado');render();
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
  const done=x=>{res(x);$('dlg-ok').onclick=$('dlg-no').onclick=d.onclose=null;d.close()};
  $('dlg-no').onclick=()=>done(null);$('dlg-ok').onclick=ev=>{ev.preventDefault();if(pw&&$('dlg-in').value.length<6){$('dlg-err').textContent='Mínimo de 6 caracteres.';return}done(l?$('dlg-in').value.trim():'')};
  /* "if(!d.open)": ignora o aviso de fechamento atrasado de uma janela anterior */
  d.onclose=()=>{if(!d.open)res(null)};try{d.showModal()}catch{d.setAttribute('open','')};if(l)setTimeout(()=>$('dlg-in').focus(),30)})}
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
$('pc-addit').addEventListener('click',()=>{S.pi.push(novoIt(minha()));guardaRasc();rPicForm();$('pi-b-'+(S.pi.length-1))?.focus()});
for(const id of ['pc-ap','pc-obs'])$(id).addEventListener('input',()=>{totPic();guardaRasc()});
for(const ev of ['input','change'])$('pc-itens').addEventListener(ev,e=>{const t=e.target;const ab=minha();if(t.dataset.i!=null&&S.pi[+t.dataset.i]&&ab){S.pi[+t.dataset.i][t.dataset.f]=t.value;rItens(ab);totPic();guardaRasc()}});
$('pc-maq').addEventListener('change',()=>{$('pc-cerr').textContent='';rPicForm()});
$('pc-desc').addEventListener('click',()=>{const ab=minha();if(ab)descartar(ab.id)});
$('pc-bobs').addEventListener('change',e=>{const t=e.target;if(t.dataset.sit){S.sit[t.dataset.sit]=t.value;t.closest('.chip')?.classList.remove('pend');guardaRasc();$('pc-err').textContent=''}});
async function liberar(cod,fin){
  if(await ask(fin?'Marcar '+cod+' como terminada?':'Liberar a bobina '+cod+'?',fin?'Ela sai da máquina e conta como bobina terminada.':'Ela sai da máquina e volta a ficar disponível para ser lida em qualquer corte e solda.')===null)return;
  try{await q(sb.rpc('liberar_bobina',{p_codigo:cod,p_finalizar:fin}));await carregarAbertas();toast('Bobina '+cod+' atualizada');rastrear();render()}catch(x){toast(erroTxt(x),true)}
}
$('ex-ult').addEventListener('click',e=>{if(e.target.id==='ex-etq')etiqueta(S.ult.codigo);if(e.target.id==='ex-cop')navigator.clipboard.writeText(S.ult.codigo).then(()=>toast('Código copiado'),()=>toast('Não foi possível copiar',true))});
for(const id of ['ex-data','ex-turno','pc-data','pc-turno'])$(id).addEventListener('change',render);
for(const id of ['fl-per','fl-de','fl-ate','fl-op','fl-tu','rl-tipo'])$(id).addEventListener('change',e=>{if(e.target.id==='fl-de'||e.target.id==='fl-ate')$('fl-per').value='pers';render()});
let rT;$('fl-q').addEventListener('input',()=>{clearTimeout(rT);rT=setTimeout(render,150)});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.v)go(b.dataset.v);
  if(b.dataset.etq)etiqueta(b.dataset.etq);
  if(b.dataset.rmb)tirarBobina(b.dataset.rmb);
  if(b.dataset.rmi!=null){S.pi.splice(+b.dataset.rmi,1);$('pc-itens').dataset.sig='';guardaRasc();rPicForm()}
  if(b.dataset.dsc)descartar(b.dataset.dsc);
  if(b.dataset.lib)liberar(b.dataset.lib,b.dataset.fin==='1');
  if(b.dataset.exp)exportar(b.dataset.exp);
  if(b.dataset.rmq!=null){const k=b.dataset.mt;removeMaq(k,MQ[k].lista()[+b.dataset.rmq])}
  if(b.dataset.cx!=null)cancelar(+b.dataset.cx,false);
  if(b.dataset.rv!=null)cancelar(+b.dataset.rv,true);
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
