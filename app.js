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
function parseCod(c){const m=String(c||'').trim().toUpperCase().replace(/\s/g,'').match(/BM-?(\d{2})(\d{2})-?(\d{3})-?(\d{3})$/);return m?{codigo:'BM-'+m[1]+m[2]+'-'+m[3]+'-'+m[4]}:null}
const EMAIL=l=>String(l).trim().toLowerCase()+'@producao.local';

let sb=null;
const S={maqs:[],cs:[],users:{},me:null,view:null,pb:[],pi:[],sit:'',fb:null,piId:null,AB:[],NM:[],ult:null,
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
  if(/Could not query the database/i.test(m))return 'O banco de dados está fora do ar no momento. Aguarde alguns minutos e tente de novo.';
  if(/Could not find the|schema cache|(column|function|relation) .*does not exist/i.test(m))return 'O banco de dados está desatualizado. Avise o responsável pelo app: ele deve rodar o arquivo banco.sql mais novo, inteiro, no Supabase (não rode os arquivos de atualização antigos).';
  if(/Invalid API key/i.test(m))return 'Chave do Supabase inválida (Invalid API key). Confira a chave no config.js: deve ser a "anon public" ou a "publishable", copiada inteira, sem espaço ou ponto no final.';
  return m||'Erro desconhecido.';
}
async function q(promise){const {data,error}=await promise;if(error)throw error;return data}

/* ---------- permissões ---------- */
const P=(u,p)=>!!u&&(u.perm?.master||!!u.perm?.[p]);
const geral=()=>P(S.me,'geral');
const nomeDe=(mat,f)=>S.users[mat]?.nome||f||('Matrícula '+mat);
const VIEWS=[['painel','Painel',()=>true],['extrusao','Extrusão',()=>P(S.me,'ext')],['picotagem','Picotagem',()=>P(S.me,'pic')],['calculadora','Calculadora',()=>P(S.me,'ext')],['rastrear','Rastrear bobina',()=>true],['relatorios','Relatórios',()=>true],['usuarios','Usuários',()=>P(S.me,'master')]];
const perfil=p=>({id:p.id,mat:p.mat,nome:p.nome,login:p.login,ativo:p.ativo,perm:{ext:p.perm_ext,pic:p.perm_pic,geral:p.perm_geral,master:p.perm_master}});

/* ---------- conversão das linhas do banco ---------- */
const canc=r=>({cancelado:!!r.cancelado,canceladoPor:r.cancelado_por,canceladoEm:r.cancelado_em,motivoCancel:r.motivo_cancel,reativadoPor:r.reativado_por,reativadoEm:r.reativado_em});
const rowB=r=>({id:r.codigo,codigo:r.codigo,seq:r.seq,mat:r.mat,data:r.data,turno:r.turno,maquina:r.maquina,peso:+r.peso,saldo:r.saldo==null?null:+r.saldo,boca:+r.boca,espessura:+r.espessura,obs:r.obs||'',criado:r.criado_em,picStatus:r.pic_status||null,picMaquina:r.pic_maquina,picMat:r.pic_mat,picEm:r.pic_em,...canc(r)});
const rowA=r=>({id:r.id,mat:r.mat,data:r.data,turno:r.turno,kg:+r.kg,obs:r.obs||'',criado:r.criado_em,...canc(r)});
const rowP=r=>({id:r.id,mat:r.mat,data:r.data,turno:r.turno,maquina:r.maquina,bobinas:r.bobinas||[],codigos:r.codigos||[],itens:r.itens||[],caixas:+r.caixas,kg:+r.kg,pesoRodado:+r.peso_rodado,apara:+r.apara,obs:r.obs||'',criado:r.criado_em,status:r.status||'fechada',abertoEm:r.aberto_em,fechadoEm:r.fechado_em,...canc(r)});

/* ---------- leitura de dados ---------- */
async function lerTudo(tabela,de,ate){
  const out=[];
  for(let i=0;;i+=1000){
    const d=await q(sb.from(tabela).select('*').gte('data',de).lte('data',ate).order('data').order(tabela==='bobinas'?'codigo':'id').range(i,i+999));
    out.push(...d);if(d.length<1000)break;
  }
  return out;
}
/* cada consulta e cada gravação recebe um número em ordem: uma resposta atrasada não passa por cima de um dado mais novo */
let nv=0;const vis=new Map();
const poe=(M,id,v,n=++nv)=>{if((vis.get(id)||0)>n)return;vis.set(id,n);M.set(id,v)};
const tira=(M,id,n=++nv)=>{if((vis.get(id)||0)>n)return;vis.set(id,n);M.delete(id)};
async function buscarPeriodo(de,ate){
  const n=++nv;
  const [b,a,p]=await Promise.all([lerTudo('bobinas',de,ate),lerTudo('aparas_ext',de,ate),lerTudo('picotagem',de,ate)]);
  b.forEach(r=>poe(S.B,r.codigo,rowB(r),n));a.forEach(r=>poe(S.A,r.id,rowA(r),n));p.forEach(r=>poe(S.PC,r.id,rowP(r),n));
}
/* ano digitado pela metade (0002, 0202...) não pode baixar o histórico inteiro, e depois de amanhã não há o que buscar */
const dentro=({de,ate})=>({de:de<'2020-01-01'?'2020-01-01':de,ate:ate>addD(hoje(),1)?addD(hoje(),1):ate});
/* garante que o período [de, ate] está carregado */
async function garantir(de,ate){
  ({de,ate}=dentro({de,ate}));if(de>ate)return false;
  if(S.lo&&de>=S.lo&&ate<=S.hi)return false;
  const partes=[];
  if(!S.lo)partes.push([de,ate]);
  else{if(de<S.lo)partes.push([de,addD(S.lo,-1)]);if(ate>S.hi)partes.push([addD(S.hi,1),ate])}
  S.lo=S.lo&&S.lo<de?S.lo:de;S.hi=S.hi&&S.hi>ate?S.hi:ate;
  try{for(const [a,b] of partes)await buscarPeriodo(a,b)}catch(e){S.lo=S.hi=null;toast(erroTxt(e),true);return false}
  return true;
}
/* os últimos 7 dias se atualizam a cada minuto; o que é mais antigo, ao abrir a tela, trocar o período, exportar e a cada 5 minutos */
let antigo={k:'',em:0};
async function refresca(ms=0){
  const {de,ate}=dentro(periodo()),lim=addD(hoje(),-8),fim=ate<lim?ate:lim,k=de+ate;
  if(!S.me||!S.lo||de>fim||de<S.lo||fim>S.hi||(antigo.k===k&&Date.now()-antigo.em<ms))return false;
  await buscarPeriodo(de,fim);antigo={k,em:Date.now()};return true;
}
const naTela=()=>['painel','relatorios'].includes(S.view);
const refrescaTela=()=>{if(naTela())refresca(15000).then(m=>{if(m)render()},()=>{})};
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
  if(venceu()){sairInativo();return}
  virouTurno();
  try{
    await carregarUsuarios();
    const eu=Object.values(S.users).find(u=>u.id===S.me.id);
    if(!eu||!eu.ativo){logout('Seu acesso foi bloqueado pelo usuário master.');return}
    S.me=eu;await carregarMaquinas();await carregarAbertas();
    if(S.lo){const de=S.lo>addD(hoje(),-7)?S.lo:addD(hoje(),-7);if(de<=S.hi)await buscarPeriodo(de,S.hi)}
    if(naTela())await refresca(290000);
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
  if(!p||!p.ativo){await encerraSessao();await telaEntrada();toast(p?'Seu acesso está bloqueado. Fale com o usuário master.':'Usuário sem cadastro no aplicativo.',true);return}
  S.me=perfil(p);S.view=null;limpaTela();ultUso=Date.now();mexeu();S.B.clear();S.A.clear();S.PC.clear();S.lo=S.hi=null;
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
  S.me=null;clearTimeout(idleT);if($('dlg').open)$('dlg').close();$('dlg-in').value='';limpaTela();await encerraSessao();
  $('lg-pass').value='';await telaEntrada();if(m)toast(m,true);
}
/* encerra só neste computador e funciona também sem internet */
const apagaChaves=st=>{try{for(const k of Object.keys(st))if(/^sb-.*-auth-token/.test(k))st.removeItem(k)}catch{}};
async function encerraSessao(){try{await sb.auth.signOut({scope:'local'})}catch{}apagaChaves(sessionStorage)}
const saiu=ses=>ses!==S.ses;
const naoSalvou=(ses,x,el)=>{if(saiu(ses))toast('Atenção: o último lançamento do operador que saiu pode não ter sido salvo. Confira ao entrar de novo.',true);else el.textContent=erroTxt(x)};
/* o que o operador anterior leu ou digitou não passa para o próximo */
function limpaTela(){
  S.ses=(S.ses||0)+1;S.outra=null; /* o que ainda estava sendo salvo não mexe mais na tela */
  for(const id of ['ex-btn','ax-btn','pc-btn','pc-add'])$(id).disabled=false;
  window.zeraCalculadora?.();
  S.pb=[];S.fb=null;S.piId=null;S.ult=null;S.sol=null;$('ex-ult').hidden=true;$('av-turno').hidden=true;
  for(const id of ['ex-peso','ex-boca','ex-esp','ex-obs','ax-kg','ax-obs','pc-cod','pc-obs','pc-ap'])$(id).value='';
  for(const id of ['ex-err','ax-err','pc-err','pc-cerr','us-err'])$(id).textContent='';
  /* máquina, filtros, relatório e rastreio voltam ao padrão: cada um escolhe a sua máquina */
  for(const id of ['ex-maq','pc-maq','fl-per','fl-op','fl-tu','rl-tipo']){const el=$(id),o=[...el.options];el.value=(o.find(x=>x.defaultSelected)||o[0])?.value??''}
  for(const id of ['fl-q','fl-de','fl-ate','rs-cod'])$(id).value='';
  $('rs-res').innerHTML='';$('f-us').reset();
}
/* sai sozinho após inatividade: só conta o uso de verdade (clique, tecla, roda do mouse, toque) */
let idleT,ultUso=0;
const LIM=()=>(window.CONFIG.inatividadeMin||20)*60000;
const venceu=()=>!!S.me&&Date.now()-ultUso>=LIM();
const sairInativo=()=>logout('Você saiu por inatividade.');
function mexeu(){if(!S.me)return;if(venceu()){sairInativo();return}ultUso=Date.now();clearTimeout(idleT);idleT=setTimeout(sairInativo,LIM())}
for(const ev of ['pointerdown','keydown','wheel','touchmove'])addEventListener(ev,mexeu,{passive:true,capture:true});

/* roda do mouse em cima de um campo de número mudava o valor digitado: agora só rola a página */
addEventListener('wheel',()=>{const a=document.activeElement;if(a?.type==='number')a.blur()},{passive:true,capture:true});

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
  fillOps();render();
}
function go(v,outra){S.outra=outra||null;S.view=v;showApp();scrollTo(0,0);refrescaTela()}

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
  const p=$('fl-per').value,t=dataTurno();let de=$('fl-de').value,ate=$('fl-ate').value;
  if(p==='hoje'){de=ate=t}else if(p==='ontem'){de=ate=addD(t,-1)}else if(p==='7'){de=addD(t,-6);ate=t}else if(p==='30'){de=addD(t,-29);ate=t}
  else if(p==='mes'){de=t.slice(0,8)+'01';ate=t}else if(p==='mesant'){const [y,m]=t.split('-').map(Number);de=ymd(new Date(y,m-2,1));ate=ymd(new Date(y,m-1,0))}
  if(p!=='pers'){$('fl-de').value=de;$('fl-ate').value=ate}
  if(!de)de=addD(t,-6);if(!ate)ate=t;if(de>ate)[de,ate]=[ate,de];
  return {de,ate};
}
function filtra(list,txt){
  const {de,ate}=periodo(),op=geral()?$('fl-op').value:S.me.mat,tu=$('fl-tu').value,qq=$('fl-q').value.trim().toLowerCase();
  return list.filter(r=>r.data>=de&&r.data<=ate&&(!op||r.mat===op)&&(!tu||r.turno===tu)&&(!qq||txt(r).toLowerCase().includes(qq)));
}
/* busca por medida ou código: soma só a parte da produção que corresponde.
   Numa bobina com várias medidas, a apara e o consumo entram na proporção dos quilos. */
const busca=()=>$('fl-q').value.trim().toLowerCase();
function recorta(r){
  const qq=busca();if(!qq||[r.maquina,r.obs,r.nome].join(' ').toLowerCase().includes(qq))return r;
  const casa=i=>String(i.medida||'').toLowerCase().includes(qq),temCod=c=>c.toLowerCase().includes(qq);
  if(r.bobinas.length&&r.bobinas.every(b=>b.itens&&b.consumido!=null)){
    const bobinas=r.bobinas.map(b=>{if(temCod(b.codigo))return b;const I=b.itens.filter(casa);if(!I.length)return null;
      const kg=sum(I,i=>i.kg),f=+b.kg>0?kg/b.kg:0;return {...b,itens:I,kg,caixas:sum(I,i=>i.caixas),apara:b.apara*f,consumido:b.consumido*f}}).filter(Boolean);
    return {...r,bobinas,codigos:bobinas.map(b=>b.codigo),itens:bobinas.flatMap(b=>b.itens),caixas:sum(bobinas,b=>b.caixas),kg:sum(bobinas,b=>b.kg),apara:sum(bobinas,b=>b.apara),pesoRodado:sum(bobinas,b=>b.consumido)}}
  /* lançamento antigo, sem dados por bobina: dá para separar por medida, não por código */
  if(r.codigos.some(temCod))return r;
  const I=r.itens.filter(casa),kg=sum(I,i=>i.kg),f=r.kg>0?kg/r.kg:0,kb=(L,b)=>sum(L.filter(i=>+i.boca===+b.boca),i=>i.kg);
  return {...r,itens:I,kg,caixas:sum(I,i=>i.caixas),apara:r.apara*f,pesoRodado:r.pesoRodado*f,bobinas:r.bobinas.filter(b=>kb(I,b)>0).map(b=>({...b,peso:b.peso*kb(I,b)/kb(r.itens,b)}))};
}
const filtraPC=F=>filtra(F.PC,txtP).map(recorta);
const notaBusca=()=>busca()?' Com a busca, os totais somam só a parte que corresponde a ela; em bobina com várias medidas, a apara é dividida na proporção dos quilos.':'';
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
  const m={};const g=k=>m[k]??={mat:k,nome:nomeDe(k),bob:0,kg:0,apx:0,I:[],kgp:0,rod:0,app:0};
  B.filter(ok).forEach(r=>{const o=g(r.mat);o.bob++;o.kg+=r.peso});
  A.filter(ok).forEach(r=>g(r.mat).apx+=r.kg);
  PC.filter(ok).forEach(r=>{const o=g(r.mat);o.I.push(...r.itens);o.kgp+=r.kg;o.rod+=r.pesoRodado;o.app+=r.apara});
  return Object.values(m).map(comUni).sort((a,b)=>(b.kg+b.kgp)-(a.kg+a.kgp));
}
function rPainel(F){
  const {de,ate}=periodo();precisa(de,ate);
  const B=filtra(F.B,txtB),A=filtra(F.A,txtA),PC=filtraPC(F);
  const b=B.filter(ok),a=A.filter(ok),p=PC.filter(ok);
  const kg=sum(b,r=>r.peso),apx=sum(a,r=>r.kg),cx=uni(p.flatMap(r=>r.itens)),kgp=sum(p,r=>r.kg),app=sum(p,r=>r.apara);
  const op=geral()?$('fl-op').value:S.me.mat;
  $('pn-tit').textContent=(op?nomeDe(op):'Produção da fábrica')+' · '+(de===ate?br(de):br(de)+' a '+br(ate));
  const K=[];
  if(geral()||P(S.me,'ext'))K.push(['Extrusado',nf(kg,1)+' kg',b.length+' bobinas'],['Aparas da extrusão',nf(apx,1)+' kg',pct(apx,kg+apx)+' do total']);
  if(geral()||P(S.me,'pic'))K.push(['Caixas picotadas',cxu(cx),nf(kgp,1)+' kg produzidos'],['Aparas da picotagem',nf(app,1)+' kg',pct(app,kgp+app)+' do total']);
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
  const cs={};p.forEach(r=>{const o=cs[r.maquina||'Não informada']??={n:0,I:[],kg:0,ap:0,ops:new Set()};o.n++;o.I.push(...r.itens);o.kg+=r.kg;o.ap+=r.apara;o.ops.add(r.mat)});
  $('pn-cs').innerHTML='<thead><tr><th>Máquina</th><th class="n">Lançamentos</th><th class="n">Caixas</th><th class="n">Kg produzido</th><th class="n">Aparas (kg)</th><th class="n">% aparas</th><th class="n">Operadores</th></tr></thead><tbody>'+
    (Object.entries(cs).map(([m,o])=>[m,comUni(o)]).sort((x,y)=>y[1].kg-x[1].kg).map(([m,o])=>`<tr><td>${esc(m)}</td><td class="n">${ni(o.n)}</td><td class="n">${cxu(o)}</td><td class="n">${nf(o.kg)}</td><td class="n">${nf(o.ap)}</td><td class="n">${pct(o.ap,o.kg+o.ap)}</td><td class="n">${o.ops.size}</td></tr>`).join('')||'<tr><td colspan="7" class="muted">Nenhuma produção de picotagem no período.</td></tr>')+'</tbody>';
  rAgora();
  const PB=porBoca(p);
  $('pn-boca').innerHTML='<thead><tr><th>Boca (cm)</th><th class="n">Caixas</th><th class="n">Kg produzido</th><th class="n">Bobinas que terminaram</th><th class="n">Kg consumido das bobinas</th><th class="n">Rendimento</th></tr></thead><tbody>'+
    (PB.map(o=>`<tr><td>${o.boca==null?'<span class="muted">sem boca (lançamento antigo)</span>':nf(o.boca)}</td><td class="n">${cxu(o)}</td><td class="n">${nf(o.kg)}</td><td class="n">${ni(o.nb)}</td><td class="n">${nf(o.kb)}</td><td class="n">${pct(o.kg,o.kb)}</td></tr>`).join('')||'<tr><td colspan="6" class="muted">Nenhuma produção de picotagem fechada no período.</td></tr>')+'</tbody>';
  const R=resumoOps(B,A,PC);
  $('pn-op').innerHTML=`<thead><tr><th>Operador</th><th class="n">Bobinas</th><th class="n">Kg extrusado</th><th class="n">Aparas ext. (kg)</th><th class="n">Caixas</th><th class="n">Kg picotado</th><th class="n">Aparas pic. (kg)</th><th class="n">% aparas</th></tr></thead><tbody>`+
    (R.map(o=>`<tr><td>${esc(o.nome)} <span class="muted small">${esc(o.mat)}</span></td><td class="n">${ni(o.bob)}</td><td class="n">${nf(o.kg)}</td><td class="n">${nf(o.apx)}</td><td class="n">${cxu(o)}</td><td class="n">${nf(o.kgp)}</td><td class="n">${nf(o.app)}</td><td class="n">${pct(o.apx+o.app,o.kg+o.kgp+o.apx+o.app)}</td></tr>`).join('')||'<tr><td colspan="8" class="muted">Nenhum lançamento no período.</td></tr>')+'</tbody>';
  const dt={};const gk=r=>dt[r.data+'|'+r.turno+'|'+r.mat]??={data:r.data,turno:r.turno,mat:r.mat,bob:0,kg:0,apx:0,I:[],kgp:0,app:0};
  b.forEach(r=>{const o=gk(r);o.bob++;o.kg+=r.peso});a.forEach(r=>gk(r).apx+=r.kg);p.forEach(r=>{const o=gk(r);o.I.push(...r.itens);o.kgp+=r.kg;o.app+=r.apara});
  const L=Object.values(dt).map(comUni).sort((x,y)=>(y.data+y.turno).localeCompare(x.data+x.turno));
  $('pn-dt').innerHTML=`<thead><tr><th>Data</th><th>Turno</th><th>Operador</th><th class="n">Bobinas</th><th class="n">Kg extr.</th><th class="n">Aparas ext.</th><th class="n">Caixas</th><th class="n">Kg pic.</th><th class="n">Aparas pic.</th></tr></thead><tbody>`+
    (L.slice(0,300).map(o=>`<tr><td>${br(o.data)}</td><td>${TUR[o.turno]||''}</td><td>${esc(nomeDe(o.mat))}</td><td class="n">${ni(o.bob)}</td><td class="n">${nf(o.kg)}</td><td class="n">${nf(o.apx)}</td><td class="n">${cxu(o)}</td><td class="n">${nf(o.kgp)}</td><td class="n">${nf(o.app)}</td></tr>`).join('')||'<tr><td colspan="9" class="muted">Nenhum lançamento no período.</td></tr>')+'</tbody>';
  $('pn-nota').textContent=(L.length>300?'Mostrando 300 de '+L.length+' linhas; a lista completa sai nos relatórios. ':'')+'Atualiza sozinho: últimos 7 dias a cada minuto, dias mais antigos a cada 5 minutos.'+notaBusca();
}
/* kg por boca: o que saiu em caixas × o que foi consumido das bobinas mães (nos lançamentos antigos, só as que terminaram) */
function porBoca(p){
  const m={};const g=b=>m[b??'x']??={boca:b,I:[],kg:0,nb:0,kb:0};
  p.forEach(r=>{r.itens.forEach(i=>{const o=g(i.boca!=null&&i.boca!==''?+i.boca:null);o.I.push(i);o.kg+=+i.kg||0});
    r.bobinas.forEach(b=>{const o=g(+b.boca);if(b.situacao==='terminou')o.nb++;o.kb+=fechou(b)?+b.consumido:b.situacao==='terminou'?+b.peso||0:0})});
  return Object.values(m).map(comUni).sort((a,b)=>(a.boca??1e9)-(b.boca??1e9));
}
/* ---------- aproveitamento da bobina mãe ----------
   terminou: kg produzido ÷ peso que o operador recebeu
   ficou:    kg produzido ÷ (kg produzido + apara), o que ele tirou do rolo
   Lançamentos feitos antes da atualização 03 não têm apara por bobina e ficam de fora. */
const fechou=b=>b?.consumido!=null;
const saldoB=b=>+(b.saldo??b.peso);
const usosBob=L=>L.filter(ok).flatMap(p=>p.bobinas.filter(fechou).map(b=>({p,b,kg:+b.kg,ap:+b.apara,cons:+b.consumido,dif:b.situacao==='terminou'?+b.consumido-b.kg-b.apara:0})));
function aprOps(U){
  const m={};U.forEach(({p,b,kg,ap,cons,dif})=>{const o=m[p.mat]??={nome:p.nome||nomeDe(p.mat),mat:p.mat,n:0,te:0,I:[],cons:0,kg:0,ap:0,dif:0};o.n++;if(b.situacao==='terminou')o.te++;o.I.push(...b.itens);o.cons+=cons;o.kg+=kg;o.ap+=ap;o.dif+=dif});
  return Object.values(m).map(comUni).sort((a,b)=>(b.cons?b.kg/b.cons:0)-(a.cons?a.kg/a.cons:0));
}
/* caixas e unidades soltas: soltas da MESMA medida que somam uma caixa contam como caixa (4 de um turno + 2 do outro = 1 caixa) */
const uni=I=>{const m={};I.forEach(i=>{const u=+i.un_cx||UCX(),o=m[i.medida+'|'+u]??={u,n:0};o.n+=(+i.caixas||0)*u+(+i.soltas||0)});
  return Object.values(m).reduce((t,o)=>({cx:t.cx+Math.floor(o.n/o.u),un:t.un+o.n%o.u}),{cx:0,un:0})};
const comUni=o=>Object.assign(o,uni(o.I));
const cxu=o=>ni(o.cx)+(o.un?' + '+ni(o.un)+' un':'');                                             /* em coluna que já se chama Caixas */
const cxTxt=o=>[o.cx||!o.un?ni(o.cx)+' cx':'',o.un?ni(o.un)+' un':''].filter(Boolean).join(' + ');  /* em texto corrido */
const juntaMed=I=>{const m={};I.forEach(i=>{const o=m[i.medida+'|'+(i.peso_un||'')]??={...i,I:[],kg:0};o.I.push(i);o.kg+=+i.kg||0});return Object.values(m).map(comUni)};
/* o que está em cada máquina de corte e solda agora */
function rAgora(){
  const w=$('pn-agora-w');w.hidden=!geral();if(!geral())return;
  const ms=[...new Set([...S.cs,...S.AB.map(p=>p.maquina),...S.NM.map(b=>b.pic_maquina)])],agora=Date.now();
  $('pn-agora').innerHTML='<thead><tr><th>Máquina</th><th>Situação</th><th>Operador</th><th>Desde</th><th>Bobinas na máquina</th><th></th></tr></thead><tbody>'+
    (ms.map(m=>{const ab=abertaNa(m),hd=naMaq(m);
      if(ab){const h=ab.abertoEm?(agora-new Date(ab.abertoEm))/36e5:0;
        return `<tr><td><b>${esc(m)}</b></td><td><span class="tag">Em produção</span>${h>12?` <span class="tag r">aberta há ${ni(h)} h — esqueceram de fechar?</span>`:''}</td><td>${esc(nomeDe(ab.mat))}</td><td>${dataHora(ab.abertoEm)}</td><td class="small">${ab.bobinas.map(b=>esc(b.codigo)+' · boca '+nf(b.boca)).join('<br>')}</td><td>${P(S.me,'master')?`${ab.mat!==S.me.mat?`<button class="lnk" data-outra="${esc(ab.id)}">Fechar pelo operador</button>`:''}<button class="lnk danger" data-dsc="${esc(ab.id)}">Descartar</button>`:''}</td></tr>`}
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
  const l=F.PC.filter(r=>r.mat===(ab||S.me).mat&&r.data===d&&r.turno===t),v=l.filter(ok);
  $('pc-meu-sub').textContent=(ab&&ab.mat!==S.me.mat?nomeDe(ab.mat)+' · ':'')+br(d)+' · '+TUR[t]+' turno';
  $('pc-meu').innerHTML=`<span>Caixas <b>${cxu(uni(v.flatMap(r=>r.itens)))}</b></span><span>Produzido <b>${nf(sum(v,r=>r.kg))} kg</b></span><span>Aparas <b>${nf(sum(v,r=>r.apara))} kg</b></span>`;
  $('pc-lista').innerHTML='<thead><tr><th>Máquina</th><th>Medidas</th><th class="n">Caixas</th><th class="n">Kg</th><th>Bobinas</th></tr></thead><tbody>'+
    (l.map(r=>`<tr class="${r.cancelado?'cx':''}"><td>${esc(r.maquina||'–')}${r.status==='aberta'?' <span class="tag a">em aberto</span>':''}</td><td>${esc(juntaMed(r.itens).map(i=>i.medida+' ('+cxTxt(i)+')').join(', '))}</td><td class="n">${cxu(uni(r.itens))}</td><td class="n">${nf(r.kg)}</td><td class="small">${r.bobinas.map(b=>esc(b.codigo)+(fechou(b)?' '+pct(+b.kg,+b.consumido):'')+(b.situacao==='ficou'?' <span class="tag a">ficou</span>':'')).join(', ')}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">Nenhuma produção neste turno ainda.</td></tr>')+'</tbody>';
  rPicForm();
}

/* data aceita: de 60 dias atrás até hoje (o banco confere também) */
const DIAS=60,APARA_MAX=1000; /* kg por lançamento de apara da extrusão */
function dataRuim(d){return !d?'Informe a data.':d>hoje()?'A data '+br(d)+' ainda não chegou. Confira o dia, o mês e o ano.':d<addD(hoje(),-DIAS)?'A data '+br(d)+' é antiga demais (mais de '+DIAS+' dias). Confira o dia, o mês e o ano.':''}

/* ---------- extrusão ---------- */
async function salvarBobina(e){
  e.preventDefault();const err=$('ex-err');err.textContent='';
  const data=$('ex-data').value,turno=$('ex-turno').value,peso=num('ex-peso'),boca=num('ex-boca'),esp=num('ex-esp'),maquina=$('ex-maq').value;
  if(!S.maqs.length){err.textContent='Nenhuma extrusora cadastrada. Peça ao usuário master para cadastrar as extrusoras.';return}
  if(!maquina){err.textContent='Selecione a extrusora em que a bobina foi produzida.';$('ex-maq').focus();return}
  if(dataRuim(data)){err.textContent=dataRuim(data);$('ex-data').focus();return}
  if(peso<=0||boca<=0||esp<=0){err.textContent='Preencha peso, boca e espessura.';return}
  if(peso>5000||esp>1000||boca>1000){err.textContent='Confira os valores: algum número parece alto demais.';return}
  const btn=$('ex-btn'),ses=S.ses;btn.disabled=true;
  try{
    const r=await q(sb.rpc('nova_bobina',{p_data:data,p_turno:turno,p_maquina:maquina,p_peso:peso,p_boca:boca,p_esp:esp,p_obs:$('ex-obs').value.trim()}));
    const row=Array.isArray(r)?r[0]:r;const b=rowB(row);poe(S.B,b.codigo,b);if(saiu(ses))return;
    S.ult={...b,nome:S.me.nome};showUlt();
    for(const id of ['ex-peso','ex-boca','ex-esp'])$(id).value='';virouTurno();
    $('ex-peso').focus();toast('Bobina '+b.codigo+' salva');render();
  }catch(x){naoSalvou(ses,x,err)}finally{if(!saiu(ses))btn.disabled=false}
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
  if(!b){const r=await q(sb.from('bobinas').select('*').eq('codigo',p.codigo).maybeSingle());if(!r)return null;b=rowB(r);poe(S.B,b.codigo,b)}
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
  if(dataRuim(data)){err.textContent=dataRuim(data);$('ax-data').focus();return}
  if(kg<=0){err.textContent='Informe os quilos de aparas.';return}
  if(kg>APARA_MAX){err.textContent='Confira o valor: um lançamento de apara vai até '+ni(APARA_MAX)+' kg.';$('ax-kg').focus();return}
  const btn=$('ax-btn'),ses=S.ses;btn.disabled=true;
  try{
    const r=await q(sb.from('aparas_ext').insert({mat:S.me.mat,data,turno,kg,obs:$('ax-obs').value.trim()}).select().single());
    poe(S.A,r.id,rowA(r));if(saiu(ses))return;$('ax-kg').value='';$('ax-obs').value='';virouTurno();toast(nf(kg,2)+' kg de aparas salvos');render();
  }catch(x){naoSalvou(ses,x,err)}finally{if(!saiu(ses))btn.disabled=false}
}

/* ---------- picotagem: ABRIR no início do turno, fechar CADA BOBINA, ENCERRAR no fim ---------- */
const UCX=()=>Math.max(1,Math.round(+window.CONFIG?.unidadesPorCaixa||6));
const nfx=s=>parseFloat(String(s??'').replace(',','.'));
const hora=ts=>ts?new Date(ts).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'';
const dataHora=ts=>ts?new Date(ts).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
/* a minha produção aberta, ou a de outro operador que o master escolheu fechar no Painel */
const minha=()=>(S.outra&&P(S.me,'master')&&S.AB.find(p=>p.id===S.outra))||S.AB.find(p=>p.mat===S.me?.mat);
const abertaNa=m=>S.AB.find(p=>p.maquina===m);
const naMaq=m=>S.NM.filter(b=>b.pic_status==='na_maquina'&&b.pic_maquina===m);
const novoIt=()=>({comprimento:'',caixas:'',soltas:'',peso_un:''});
const cheio=it=>it.comprimento||it.caixas||it.soltas||it.peso_un;
/* total de unidades = caixas × 6 + soltas (0 a 5: com 6 já é uma caixa) */
function calcIt(it){
  const n=v=>String(v??'').trim()===''?0:nfx(v),cx=Math.round(n(it.caixas)),so=n(it.soltas),pu=nfx(it.peso_un),u=UCX();
  const erro=so>=u?`Unidades soltas vai de 0 a ${u-1}: ${u} unidades já fecham uma caixa.`:so<0||so%1?'Unidades soltas precisa ser um número inteiro, de 0 a '+(u-1)+'.':'';
  const ok=!erro&&nfx(it.comprimento)>0&&cx>=0&&cx+so>0&&pu>0,un=cx*u+so;
  return {ok,erro,cx:ok?cx:0,so:ok?so:0,un:ok?un:0,pcx:ok?u*pu/1000:0,kg:ok?un*pu/1000:0}}
/* rascunho da bobina que está sendo preenchida, guardado no computador (não perde se a página recarregar) */
const RK=(id,cod)=>'pic-rascunho-'+id+'-'+cod;
function lerRasc(id,cod){try{return JSON.parse(localStorage.getItem(RK(id,cod)))}catch{return null}}
function guardaRasc(){const p=minha();if(!p||!S.fb||fechou(p.bobinas.find(b=>b.codigo===S.fb)))return;try{localStorage.setItem(RK(p.id,S.fb),JSON.stringify({pi:S.pi,sit:S.sit,ap:$('pc-ap').value}))}catch{}}
function apagaRasc(id,cod){try{for(const k of Object.keys(localStorage))if(k.startsWith(cod?RK(id,cod):'pic-rascunho-'+id))localStorage.removeItem(k)}catch{}}

/* unidades soltas guardadas, esperando completar a caixa: o banco soma por medida, de todos os turnos e máquinas
   (a sobra é guardada até a medida voltar, ou vai para quem estiver rodando a mesma medida em outra máquina) */
async function buscaSoltas(){
  if(S.sol&&Date.now()-S.sol.em<60000)return;
  const o=S.sol={em:Date.now(),L:S.sol?.L||[]};
  try{
    const L=await q(sb.rpc('soltas_guardadas'))||[];
    if(S.sol!==o)return;
    if(JSON.stringify(L)!==JSON.stringify(o.L)){o.L=L;rPicForm()}
  }catch{}
}
/* aviso só das medidas com a mesma boca das bobinas que estão na produção */
function solTxt(B){
  const s=(S.sol?.L||[]).filter(x=>B.some(b=>+b.boca===+x.boca));
  return s.length?`<b>Unidades soltas guardadas desta boca, esperando completar a caixa:</b> ${s.map(x=>ni(x.un)+' de '+esc(x.medida)+' <span class="small">('+esc(nomeDe(x.mat))+', '+esc(x.maquina)+', '+dataHora(x.em)+')</span>').join(' · ')}. Elas já foram lançadas: se você completar essa caixa, lance em Unidades soltas só as que saíram da sua bobina.`:'';
}
async function carregarAbertas(){
  const v0=++nv;
  const [a,n]=await Promise.all([
    q(sb.from('picotagem').select('*').eq('status','aberta').eq('cancelado',false)),
    q(sb.from('bobinas').select('codigo,boca,peso,saldo,espessura,maquina,mat,pic_status,pic_maquina,pic_mat,pic_em,cancelado').in('pic_status',['em_uso','na_maquina']))]);
  if(v0<S.abv)return; /* chegou atrasada: já há leitura ou gravação mais nova */
  S.abv=v0;S.AB=a.map(rowP);S.NM=n.filter(b=>!(b.cancelado&&b.pic_status==='na_maquina'));S.AB.forEach(p=>poe(S.PC,p.id,p,v0));
  /* deixou de estar aberta: busca como ficou (encerrada) ou tira da lista (descartada) */
  const foi=[...S.PC.values()].filter(p=>p.status==='aberta'&&!S.AB.some(x=>x.id===p.id)).map(p=>p.id);
  if(foi.length){const n1=++nv,v=await q(sb.from('picotagem').select('*').in('id',foi)),tem=new Set(v.map(r=>r.id));foi.forEach(id=>{if(!tem.has(id))tira(S.PC,id,n1)});v.forEach(r=>poe(S.PC,r.id,rowP(r),n1))}
}
async function aposPic(r){const p=rowP(Array.isArray(r)?r[0]:r);poe(S.PC,p.id,p);S.abv=nv;S.AB=S.AB.filter(x=>x.id!==p.id);if(p.status==='aberta')S.AB.push(p);else S.sol=null;try{await carregarAbertas()}catch{}if(S.me)render();return p}
function avisoBob(b,maq){
  if(b.cancelado)return 'A bobina '+b.codigo+' foi cancelada pelo master.';
  if(b.picStatus==='finalizada')return 'A bobina '+b.codigo+' já foi finalizada em outra produção.';
  if(b.picStatus==='em_uso')return 'A bobina '+b.codigo+' está em uso agora na máquina '+b.picMaquina+'.';
  if(b.saldo!=null&&b.saldo<=0)return 'A bobina '+b.codigo+' não tem mais saldo: todo o peso dela já foi lançado.';
  if(b.picStatus==='na_maquina'&&b.picMaquina!==maq)return 'A bobina '+b.codigo+' ficou montada na máquina '+b.picMaquina+'. Ela só pode continuar lá.';
  return '';
}
async function addBobina(){
  const er=$('pc-cerr');er.textContent='';const p=parseCod($('pc-cod').value);
  if(!p){er.textContent='Código inválido. Formato: BM-2651-007-012';$('pc-cod').focus();$('pc-cod').select();return}
  const ab=minha(),ses=S.ses;$('pc-add').disabled=true;
  try{
    if(ab){
      if(ab.codigos.includes(p.codigo)){er.textContent='Essa bobina já está nesta produção.';return}
      await aposPic(await q(sb.rpc('adicionar_bobina',{p_id:ab.id,p_codigo:p.codigo})));if(saiu(ses))return;toast('Bobina '+p.codigo+' entrou na produção');
    }else{
      if(S.pb.some(b=>b.codigo===p.codigo)||naMaq($('pc-maq').value).some(b=>b.codigo===p.codigo)){er.textContent='Essa bobina já está na lista.';return}
      const r=await q(sb.from('bobinas').select('*').eq('codigo',p.codigo).maybeSingle());if(saiu(ses))return;
      if(!r){er.textContent='Bobina '+p.codigo+' não encontrada.';return}
      const b=rowB(r);poe(S.B,b.codigo,b);
      const av=avisoBob(b,$('pc-maq').value);if(av){er.textContent=av;return}
      S.pb.push({codigo:b.codigo,peso:b.peso,saldo:b.saldo??b.peso,boca:b.boca,espessura:b.espessura,extrusor:nomeDe(b.mat),mat:b.mat,data:b.data,turno:b.turno,extrusora:b.maquina});
      rPicForm();
    }
    $('pc-cod').value='';$('pc-cod').focus();
  }catch(x){if(!saiu(ses))er.textContent=erroTxt(x)}finally{if(!saiu(ses)){$('pc-add').disabled=false;$('pc-cod').focus();$('pc-cod').select()}}
}
async function tirarBobina(cod){
  const ab=minha();
  if(!ab){S.pb=S.pb.filter(b=>b.codigo!==cod);rPicForm();return}
  if(await ask('Tirar a bobina '+cod+' desta produção?','Use só se ela foi lida por engano. Ela volta para onde estava antes.')===null)return;
  try{apagaRasc(ab.id,cod);if(S.fb===cod)S.fb=null;await aposPic(await q(sb.rpc('remover_bobina',{p_id:ab.id,p_codigo:cod})));toast('Bobina retirada da produção')}catch(x){toast(erroTxt(x),true)}
}
async function descartar(id){
  const p=S.AB.find(x=>x.id===id);if(!p)return;
  if(await ask('Descartar a produção aberta?',`${p.maquina}, aberta por ${nomeDe(p.mat)}. As bobinas voltam para onde estavam.${p.bobinas.some(fechou)?' ATENÇÃO: o que já foi lançado nas bobinas desta produção será apagado.':''} Use só se a produção foi aberta por engano.`)===null)return;
  try{await q(sb.rpc('descartar_producao',{p_id:id}));apagaRasc(id);tira(S.PC,id);S.abv=nv;S.AB=S.AB.filter(x=>x.id!==id);if(S.piId===id)S.piId=S.fb=null;S.outra=null;await carregarAbertas();render();toast('Abertura descartada')}catch(x){toast(erroTxt(x),true)}
}
function bobChips(L,fe){
  const h=L.map(b=>{const f=fechou(b),sd=saldoB(b),c=esc(b.codigo);return `<div class="chip ${fe&&S.fb===b.codigo?'sel':''}"><div><b>${c}</b> <small>· boca ${nf(b.boca)} cm · ${sd<+b.peso?'<b>restam '+nf(sd,2)+' kg</b> de '+nf(b.peso,2)+' kg':nf(b.peso,2)+' kg'} · ${nf(b.espessura)} µ · ${esc(b.extrusora||'')} · extrusor ${esc(b.extrusor||nomeDe(b.mat))}</small>${b.herdada?` <span class="tag a">veio do turno anterior${b.deixada_por?' · '+esc(nomeDe(b.deixada_por)):''}</span>`:''}
    ${f?`<br><span class="tag">${b.situacao==='ficou'?'Ficou na máquina com '+nf(+b.saldo_fim,2)+' kg':'Terminou'}</span> <small>${cxTxt(uni(b.itens))} · ${nf(+b.kg,2)} kg · apara ${nf(+b.apara,2)} kg · aproveitamento <b>${pct(+b.kg,+b.consumido)}</b></small>`:''}</div>
    <div class="bts">${!fe?'':f?`<button type="button" class="lnk" data-fb="${c}">Corrigir</button>`:S.fb===b.codigo?'':`<button type="button" class="pri" data-fb="${c}">Fechar bobina</button>`}${f?'':`<button type="button" class="lnk danger" data-rmb="${c}" aria-label="Tirar a bobina ${c}">Remover</button>`}</div></div>`}).join('')||'<p class="muted small" style="margin:0">Nenhuma bobina lida ainda.</p>';
  if($('pc-bobs').innerHTML!==h)$('pc-bobs').innerHTML=h;
}
/* abre o preenchimento de uma bobina (novo ou correção) */
function abreBob(cod){
  const ab=minha(),b=ab?.bobinas.find(x=>x.codigo===cod);if(!b)return;
  /* correção parte sempre do que está salvo; rascunho só vale para bobina ainda não fechada */
  const r=(fechou(b)?{pi:b.itens.map(i=>({comprimento:String(i.comprimento),caixas:String(i.caixas),soltas:i.soltas?String(i.soltas):'',peso_un:String(i.peso_un)})),sit:b.situacao,ap:String(+b.apara)}:lerRasc(ab.id,cod));
  S.fb=cod;S.pi=r?.pi?.length?r.pi:[novoIt()];S.sit=r?.sit||'';$('pc-ap').value=r?.ap||'';$('pc-itens').dataset.sig='';$('pc-err').textContent='';
  document.querySelectorAll('[name=pc-sit]').forEach(e=>e.checked=e.value===S.sit);
  rPicForm();$('pc-fb').scrollIntoView({block:'start',behavior:'smooth'});
}
function rItens(){
  const sig=S.fb+'|'+S.pi.length,el=$('pc-itens');
  if(el.dataset.sig!==sig){el.dataset.sig=sig;
    el.innerHTML=S.pi.map((it,i)=>`<div class="it">
    <div><label for="pi-c-${i}">Comprimento (cm)</label><input id="pi-c-${i}" data-i="${i}" data-f="comprimento" type="number" inputmode="decimal" min="0" step="any" value="${esc(it.comprimento)}"></div>
    <div><label for="pi-x-${i}">Caixas</label><input id="pi-x-${i}" data-i="${i}" data-f="caixas" type="number" inputmode="numeric" min="0" step="1" value="${esc(it.caixas)}"></div>
    <div><label for="pi-s-${i}">Unidades soltas</label><input id="pi-s-${i}" data-i="${i}" data-f="soltas" type="number" inputmode="numeric" step="any" placeholder="0" value="${esc(it.soltas??'')}"></div>
    <div><label for="pi-p-${i}">Peso da unidade (g)</label><input id="pi-p-${i}" data-i="${i}" data-f="peso_un" type="number" inputmode="decimal" min="0" step="any" value="${esc(it.peso_un)}"></div>
    <button type="button" class="lnk danger" data-rmi="${i}" ${S.pi.length<2?'disabled':''} aria-label="Remover medida">Remover</button>
    <p class="calc" id="pi-calc-${i}"></p></div>`).join('')}
  S.pi.forEach((it,i)=>{const c=calcIt(it),o=$('pi-calc-'+i);if(o)o.innerHTML=c.ok?`Caixa: ${UCX()} un × ${nf(nfx(it.peso_un),1)} g = <b>${nf(c.pcx,3)} kg</b> · Total: ${cxTxt({cx:c.cx,un:c.so})} = ${ni(c.un)} unidades = <b>${nf(c.kg,2)} kg</b>`:c.erro?`<span class="warn">${c.erro}</span>`:'Preencha comprimento, caixas (ou unidades soltas) e peso da unidade.'});
}
/* confronto: peso recebido × o que foi informado */
function contaBob(b){
  const C=S.pi.map(calcIt),cx=sum(C,c=>c.cx),kg=sum(C,c=>c.kg),ap=num('pc-ap'),ini=saldoB(b),fim=+(ini-kg-ap).toFixed(3),cons=S.sit==='terminou'?ini:kg+ap;
  return {cx,kg,ap,ini,fim,cons};
}
function totBob(){
  const b=minha()?.bobinas.find(x=>x.codigo===S.fb);if(!b)return;
  const c=contaBob(b),te=S.sit==='terminou',fi=S.sit==='ficou';
  $('pc-fbtot').innerHTML=`<span>Peso recebido <b>${nf(c.ini,2)} kg</b></span><span>Produzido <b>${nf(c.kg,2)} kg</b></span><span>Apara <b>${nf(c.ap,2)} kg</b></span>`+
    (S.sit?`<span>Aproveitamento <b>${pct(c.kg,c.cons)}</b></span>`:'<span class="obs">Marque se a bobina terminou ou ficou para ver o aproveitamento.</span>')+
    (c.fim<0?`<span class="warn">O que foi informado passa do peso recebido em ${nf(-c.fim,2)} kg. Confira as caixas, o peso da unidade e a apara.</span>`
      :te?`<span class="obs">Diferença (nem caixa, nem apara): ${nf(c.fim,2)} kg</span>`:fi?`<span class="obs">O próximo operador recebe a bobina com <strong>${nf(c.fim,2)} kg</strong>.</span>`:'');
}
function totPic(ab){
  const F=ab.bobinas.filter(fechou),kg=sum(F,b=>b.kg),ap=sum(F,b=>b.apara);
  $('pc-tot').innerHTML=`<span>Bobinas fechadas <b>${F.length} de ${ab.bobinas.length}</b></span><span>Caixas <b>${cxu(uni(F.flatMap(b=>b.itens)))}</b></span><span>Produzido <b>${nf(kg,2)} kg</b></span><span>Aparas <b>${nf(ap,2)} kg</b></span><span>Aproveitamento <b>${pct(kg,sum(F,b=>b.consumido))}</b></span>`;
}
function rPicForm(){
  if(!S.me)return;
  const ab=minha(),fe=!!ab;buscaSoltas();const sol=solTxt(ab?ab.bobinas:[...S.pb,...($('pc-maq').value?naMaq($('pc-maq').value):[])]);
  if(S.fb&&!ab?.bobinas.some(b=>b.codigo===S.fb))S.fb=null;
  const fb=S.fb;
  $('pc-tit').textContent=fe?'Produção em aberto':'Abrir produção';
  $('pc-ajuda').textContent=fe?'Quando uma bobina terminar, clique em Fechar bobina e informe as caixas, o peso da unidade e a apara dela. Para colocar outra bobina, leia o código aqui. No fim do turno, feche a que ficou na máquina e encerre o turno.'
    :'No início do turno: escolha a máquina e leia o código de barras da bobina mãe que vai rodar. Caixas, quilos e apara você informa ao terminar cada bobina.';
  document.querySelectorAll('#f-pic .pc-ab').forEach(e=>e.hidden=fe);
  document.querySelectorAll('#f-pic .pc-fe').forEach(e=>e.hidden=!fe||!!fb);
  $('pc-fb').hidden=$('pc-volta').hidden=!fb;
  $('pc-volta').textContent=fb&&!fechou(ab.bobinas.find(b=>b.codigo===fb))?'Voltar (o que digitou fica guardado)':'Voltar sem salvar';
  $('pc-cab').hidden=!fe;$('pc-btn').textContent=fb?'Salvar bobina':fe?'Encerrar turno':'Abrir produção';
  $('pc-codtxt').textContent=fe?'(leia aqui a próxima bobina que entrar na máquina)':'(leia o código de barras da etiqueta ou digite)';
  if(fe){
    if(S.piId!==ab.id){S.piId=ab.id;$('pc-obs').value=''}
    $('pc-cab').innerHTML=(ab.mat!==S.me.mat?`<b>Produção de ${esc(nomeDe(ab.mat))}.</b> Você está fechando como master; os lançamentos continuam no nome do operador. <button type="button" class="lnk" data-outra="">Voltar ao Painel</button><br>`:'')+`<b>${esc(ab.maquina)}</b> · ${br(ab.data)}, ${TUR[ab.turno]} turno${ab.abertoEm?' · aberta às '+hora(ab.abertoEm):''}${sol?'<br>'+sol:''}`;
    bobChips(ab.bobinas,true);totPic(ab);
    if(fb){const b=ab.bobinas.find(x=>x.codigo===fb);
      $('pc-fbt').textContent='Fechar a bobina '+fb;
      $('pc-fbs').textContent=`Boca ${nf(b.boca)} cm · ${saldoB(b)<+b.peso?'recebida com '+nf(saldoB(b),2)+' kg (o peso original era '+nf(b.peso,2)+' kg)':nf(b.peso,2)+' kg'}`;
      $('pc-ucx').textContent='(cada caixa tem '+UCX()+' unidades; o que não fechou caixa vai em Unidades soltas)';rItens();totBob()}
  }else{
    S.piId=null;
    const m=$('pc-maq').value,hd=m?naMaq(m):[],oc=m?abertaNa(m):null;
    $('pc-maqinfo').hidden=!(hd.length||oc||sol);
    $('pc-maqinfo').innerHTML=oc?`<p class="err" style="margin:0">A ${esc(m)} já tem produção em aberto de ${esc(nomeDe(oc.mat))}. Ela precisa encerrar o turno antes de você abrir.</p>`
      :hd.length?`<div class="aberta"><b>Ficou bobina nesta máquina</b> — ela entra sozinha na sua produção:<br>${hd.map(b=>`<span class="small">${esc(b.codigo)} · boca ${nf(b.boca)} cm · <b>restam ${nf(saldoB(b),2)} kg</b> de ${nf(b.peso,2)} kg · deixada por ${esc(nomeDe(b.pic_mat))}${b.pic_em?' em '+dataHora(b.pic_em):''}</span>`).join('<br>')}</div>`:'';
    if(sol&&!oc)$('pc-maqinfo').innerHTML+=`<div class="aberta">${sol}</div>`;
    bobChips(S.pb,false);
  }
}
async function salvarPic(e){
  e.preventDefault();const err=$('pc-err');err.textContent='';const ab=minha(),btn=$('pc-btn');
  if(ab&&S.fb)return salvarBobPic(ab);
  if(ab)return encerrar(ab);
  const data=$('pc-data').value,turno=$('pc-turno').value,maquina=$('pc-maq').value;
  if(dataRuim(data)){err.textContent=dataRuim(data);$('pc-data').focus();return}
  if(!S.cs.length){err.textContent='Nenhuma máquina de corte e solda cadastrada. Peça ao usuário master para cadastrar as máquinas.';return}
  if(!maquina){err.textContent='Selecione a máquina de corte e solda.';$('pc-maq').focus();return}
  const oc=abertaNa(maquina);if(oc){err.textContent='A '+maquina+' já tem produção em aberto de '+nomeDe(oc.mat)+'.';return}
  if(!S.pb.length&&!naMaq(maquina).length){err.textContent='Leia o código de pelo menos uma bobina mãe.';$('pc-cod').focus();return}
  btn.disabled=true;const ses=S.ses;
  try{await aposPic(await q(sb.rpc('abrir_producao',{p_data:data,p_turno:turno,p_maquina:maquina,p_codigos:S.pb.map(b=>b.codigo)})));if(saiu(ses))return;S.pb=[];rPicForm();
    toast('Produção aberta na '+maquina+'. Quando a bobina terminar, volte aqui para fechá-la.')}
  catch(x){naoSalvou(ses,x,err)}finally{if(!saiu(ses))btn.disabled=false}
}
async function salvarBobPic(ab){
  const err=$('pc-err'),btn=$('pc-btn'),cod=S.fb,b=ab.bobinas.find(x=>x.codigo===cod),L=S.pi.filter(cheio);
  if(!S.sit){err.textContent='Marque se a bobina terminou ou ficou na máquina.';return}
  const ruim=L.map(calcIt).find(c=>!c.ok);if(ruim){err.textContent=ruim.erro||'Cada medida precisa de comprimento, caixas (ou unidades soltas) e peso da unidade.';return}
  if($('pc-ap').value.trim()===''){err.textContent='Informe a apara desta bobina. Se não teve, digite 0.';$('pc-ap').focus();return}
  const c=contaBob(b),sit=S.sit;
  if(c.ap<0){err.textContent='Aparas não podem ser negativas.';return}
  if(sit==='terminou'&&c.kg+c.ap<=0){err.textContent='Informe o que a bobina produziu para marcar que terminou.';return}
  if(sit==='ficou'&&c.fim<=0){err.textContent='Pelos números lançados não sobra material na bobina. Confira os valores, ou marque que ela terminou.';return}
  if(sit==='terminou'&&(c.fim<0||c.fim>c.ini*0.1)&&await ask('Confira os números da bobina',c.fim<0?`O que foi informado passa do peso recebido em ${nf(-c.fim,2)} kg. Salvar assim mesmo?`:`Faltam ${nf(c.fim,2)} kg que não estão nem nas caixas nem na apara. Salvar assim mesmo?`)===null)return;
  btn.disabled=true;const ses=S.ses;
  try{
    const p=await aposPic(await q(sb.rpc('fechar_bobina',{p_id:ab.id,p_codigo:cod,p_apara:c.ap,p_situacao:sit,
      p_itens:L.map(it=>({comprimento:nfx(it.comprimento),caixas:calcIt(it).cx,soltas:calcIt(it).so,peso_un:nfx(it.peso_un),un_cx:UCX()}))})));
    apagaRasc(ab.id,cod);if(saiu(ses))return;S.fb=null;rPicForm();toast('Bobina '+cod+' fechada. Aproveitamento: '+pct(c.kg,c.cons));
    btn.disabled=false;
    if(sit==='ficou'&&p.bobinas.every(fechou))await encerrar(p);
  }catch(x){naoSalvou(ses,x,err)}finally{if(!saiu(ses))btn.disabled=false}
}
async function encerrar(ab){
  const err=$('pc-err'),btn=$('pc-btn'),falta=ab.bobinas.find(b=>!fechou(b));
  if(!ab.bobinas.length){err.textContent='Leia pelo menos uma bobina mãe, ou descarte esta abertura.';return}
  if(falta){err.textContent='Falta fechar a bobina '+falta.codigo+'. Se ela não foi usada, clique em Remover.';return}
  const kg=sum(ab.bobinas,b=>b.kg),ap=sum(ab.bobinas,b=>b.apara),cx=cxTxt(uni(ab.bobinas.flatMap(b=>b.itens))).replace(' cx',' caixas').replace(' un',' unidades soltas'),fic=ab.bobinas.filter(b=>b.situacao==='ficou').length;
  if(await ask('Encerrar o turno?',`${cx} · ${nf(kg,2)} kg · ${nf(ap,2)} kg de aparas.${fic?' '+fic+' bobina(s) ficam na máquina para o próximo operador.':''} Depois de encerrar, só o master corrige.`)===null)return;
  btn.disabled=true;const ses=S.ses;
  try{
    await aposPic(await q(sb.rpc('encerrar_producao',{p_id:ab.id,p_obs:$('pc-obs').value.trim()})));
    apagaRasc(ab.id);if(saiu(ses))return;S.piId=S.fb=null;$('pc-obs').value='';rPicForm();toast('Turno encerrado: '+cx+', '+nf(kg,2)+' kg');
    if(ab.mat!==S.me.mat)go('painel');
  }catch(x){naoSalvou(ses,x,err)}finally{if(!saiu(ses))btn.disabled=false}
}

/* ---------- rastrear ---------- */
async function rastrear(e){
  e?.preventDefault();const out=$('rs-res');const p=parseCod($('rs-cod').value);$('rs-cod').select();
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
      :ms&&st==='finalizada'&&usos.some(u=>!u.cancelado&&u.bobinas.some(y=>y.codigo===b.codigo&&y.situacao==='terminou'))?'<small class="muted">Terminou por engano? Cancele a produção em Relatórios: o saldo volta certo.</small>'
      :ms&&st==='finalizada'?`<button class="lnk danger" data-lib="${esc(b.codigo)}" data-fin="0">Liberar de novo (fica disponível)</button>`:'';
    const doUso=u=>u.bobinas.find(y=>y.codigo===b.codigo),val=usos.filter(u=>!u.cancelado&&doUso(u)?.situacao),todos=val.length&&val.every(u=>fechou(doUso(u)));
    const kgB=sum(val,u=>doUso(u).kg),apB=sum(val,u=>doUso(u).apara),fim=st==='finalizada';
    const apTxt=!todos?(val.length?'Sem dados por bobina (lançamento antigo)':'–'):fim?`<b>${pct(kgB,b.peso)}</b> · ${nf(kgB,2)} kg produzidos de ${nf(b.peso,2)} kg · apara ${nf(apB,2)} kg · diferença ${nf(b.peso-kgB-apB,2)} kg`:`Parcial: ${nf(kgB,2)} kg produzidos, apara ${nf(apB,2)} kg`;
    const detUso=u=>{const x=doUso(u);return fechou(x)?`${esc(juntaMed(x.itens).map(i=>i.medida+': '+cxTxt(i)+' ('+nf(i.kg)+' kg)').join(' · ')||'Sem caixas')} · recebeu ${nf(saldoB(x),2)} kg · produziu ${nf(+x.kg,2)} kg · apara ${nf(+x.apara,2)} kg${x.situacao==='ficou'?' · deixou '+nf(+x.saldo_fim,2)+' kg':''} · <b>aproveitamento ${pct(+x.kg,+x.consumido)}</b>`
      :u.status==='aberta'?'Caixas e quilos são lançados quando o operador fechar a bobina.':esc(juntaMed(u.itens).map(i=>i.medida+': '+cxTxt(i)+(i.kg?' ('+nf(i.kg)+' kg)':'')).join(' · '))+' · total da produção '+nf(u.kg)+' kg, aparas '+nf(u.apara)+' kg'};
    const sitUso=u=>{const x=doUso(u)?.situacao;return u.status==='aberta'?' <span class="tag a">produção em aberto</span>':x==='terminou'?' · <b>terminou aqui</b>':x==='ficou'?' · ficou na máquina':''};
    out.innerHTML=`<div class="two"><div class="card">
      <p class="small muted" style="margin:0">Bobina mãe ${b.cancelado?'<span class="tag r">cancelada</span>':''}</p><div class="code">${esc(b.codigo)}</div>
      <table><tbody>
      <tr><th>Extrusor</th><td>${esc(b.nome)} (${esc(b.mat)})</td></tr><tr><th>Data e turno</th><td>${br(b.data)} · ${TUR[b.turno]||''} turno</td></tr>
      <tr><th>Extrusora</th><td>${esc(b.maquina||'–')}</td></tr><tr><th>Peso</th><td>${nf(b.peso,2)} kg</td></tr><tr><th>Boca</th><td>${nf(b.boca)} cm</td></tr><tr><th>Espessura</th><td>${nf(b.espessura)} micras</td></tr>
      <tr><th>Observação</th><td>${esc(b.obs||'–')}</td></tr><tr><th>Lançado em</th><td>${esc(b.criado?new Date(b.criado).toLocaleString('pt-BR'):'')}</td></tr>
      <tr><th>Na picotagem</th><td>${sit}${acoes?'<br>'+acoes:''}</td></tr>${b.saldo!=null&&st!=='finalizada'?`<tr><th>Saldo atual</th><td><b>${nf(b.saldo,2)} kg</b></td></tr>`:''}<tr><th>Aproveitamento</th><td>${apTxt}</td></tr></tbody></table>
      <p><button class="pri" data-etq="${esc(b.codigo)}">Imprimir etiqueta</button></p></div>
      <div><h3>Onde foi rodada</h3>${usos.map(u=>`<div class="chip"><div><b>${br(u.data)} · ${TUR[u.turno]||''} turno</b> · ${esc(nomeDe(u.mat))} · <b>${esc(u.maquina)}</b>${sitUso(u)}${u.cancelado?' <span class="tag r">cancelado</span>':''}<br><small>${detUso(u)}</small></div></div>`).join('')}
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
  else if(t==='pic'){const L=filtra(F.PC,txtP);cols=['Data','Turno','Picotador','Matrícula','Corte e solda','Medidas','Caixas','Unidades soltas','Kg produzido','Peso rodado (kg)','Aparas (kg)','Bobinas mães','Observação','Situação'];
    rows=L.map(r=>({_r:r,_s:'pic',v:[br(r.data),TUR[r.turno],r.nome,r.mat,r.maquina||'',juntaMed(r.itens).map(i=>i.medida+' ('+cxTxt(i)+(i.peso_un?', '+String(i.peso_un).replace('.',',')+' g/un':'')+')').join('; '),uni(r.itens).cx,uni(r.itens).un,r.kg,r.pesoRodado,r.apara,r.bobinas.map(b=>b.codigo+(b.situacao?' ('+(b.situacao==='ficou'?'ficou na máquina':'terminou')+(fechou(b)?', '+pct(+b.kg,+b.consumido):'')+')':'')).join('; ')||r.codigos.join('; '),r.obs,sitTxt(r)]}))}
  else if(t==='boca'){const PB=porBoca(filtraPC(F).filter(ok));cols=['Boca (cm)','Caixas','Unidades soltas','Kg produzido','Bobinas que terminaram','Kg consumido das bobinas','Rendimento'];
    rows=PB.map(o=>({v:[o.boca==null?'sem boca (antigo)':o.boca,o.cx,o.un,+o.kg.toFixed(2),o.nb,+o.kb.toFixed(2),pct(o.kg,o.kb)]}))}
  else if(t==='apr'){const R=aprOps(usosBob(filtraPC(F)));cols=['Operador','Matrícula','Bobinas rodadas','Bobinas que terminaram','Caixas','Unidades soltas','Kg consumido','Kg produzido','Aparas (kg)','Diferença (kg)','Aproveitamento'];
    const l=(o,n,m)=>({v:[n,m,o.n,o.te,o.cx,o.un,+o.cons.toFixed(2),+o.kg.toFixed(2),+o.ap.toFixed(2),+o.dif.toFixed(2),pct(o.kg,o.cons)]});rows=R.map(o=>l(o,o.nome,o.mat));
    if(R.length>1){const T={};for(const k of ['n','te','cons','kg','ap','dif'])T[k]=sum(R,o=>o[k]);Object.assign(T,uni(R.flatMap(o=>o.I)));rows.push({...l(T,'Média geral',''),tot:true})}}
  else if(t==='apb'){const qq=$('fl-q').value.trim().toLowerCase();
    const U=usosBob(filtra(F.PC,txtP)).filter(({p,b})=>!qq||[b.codigo,p.maquina,p.nome,p.obs,...b.itens.map(i=>i.medida)].join(' ').toLowerCase().includes(qq));
    cols=['Bobina mãe','Data','Turno','Picotador','Corte e solda','Peso original (kg)','Peso recebido (kg)','Medidas','Caixas','Unidades soltas','Kg produzido','Aparas (kg)','Diferença (kg)','Ficou para o próximo (kg)','Aproveitamento','Situação'];
    rows=U.map(({p,b,kg,ap,cons,dif})=>({v:[b.codigo,br(p.data),TUR[p.turno],p.nome,p.maquina,+b.peso,saldoB(b),juntaMed(b.itens).map(i=>i.medida+' ('+cxTxt(i)+', '+String(i.peso_un).replace('.',',')+' g/un)').join('; '),uni(b.itens).cx,uni(b.itens).un,kg,ap,+dif.toFixed(2),b.situacao==='ficou'?+b.saldo_fim:0,pct(kg,cons),b.situacao==='ficou'?'Ficou na máquina':'Terminou']}))}
  else if(t==='med'){const L=filtraPC(F).filter(ok);const m={};L.forEach(r=>r.itens.forEach(i=>{const o=m[i.medida+'|'+r.mat]??={med:i.medida,nome:r.nome,mat:r.mat,I:[],kg:0,n:0};o.I.push(i);o.kg+=+i.kg||0;o.n++}));
    cols=['Medida','Picotador','Matrícula','Lançamentos','Caixas','Unidades soltas','Kg'];rows=Object.values(m).map(comUni).sort((a,b)=>a.med.localeCompare(b.med)||b.cx-a.cx).map(o=>({v:[o.med,o.nome,o.mat,o.n,o.cx,o.un,+o.kg.toFixed(2)]}))}
  else{const R=resumoOps(filtra(F.B,txtB),filtra(F.A,txtA),filtraPC(F));cols=['Operador','Matrícula','Bobinas','Kg extrusado','Aparas extrusão (kg)','Caixas','Unidades soltas','Kg picotado','Peso rodado (kg)','Aparas picotagem (kg)','% aparas'];
    rows=R.map(o=>({v:[o.nome,o.mat,o.bob,+o.kg.toFixed(2),+o.apx.toFixed(2),o.cx,o.un,+o.kgp.toFixed(2),+o.rod.toFixed(2),+o.app.toFixed(2),pct(o.apx+o.app,o.kg+o.kgp+o.apx+o.app)]}))}
  return {t,cols,rows,titulo:$('rl-tipo').selectedOptions[0].textContent};
}
const NUMC=new Set(['Unidades soltas','Bobinas rodadas','Kg consumido','Diferença (kg)','Aproveitamento','Peso original (kg)','Peso recebido (kg)','Ficou para o próximo (kg)','Boca (cm)','Bobinas que terminaram','Kg consumido das bobinas','Rendimento','Peso (kg)','Boca (cm)','Espessura (µ)','Aparas (kg)','Caixas','Kg produzido','Peso rodado (kg)','Lançamentos','Kg','Bobinas','Kg extrusado','Aparas extrusão (kg)','Kg picotado','Aparas picotagem (kg)']);
const INT=new Set(['Unidades soltas','Bobinas rodadas','Caixas','Lançamentos','Bobinas','Bobinas que terminaram']);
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
    (R.rows.slice(0,500).map((r,i)=>`<tr class="${r._r?.cancelado?'cx':''}"${r.tot?' style="font-weight:700"':''}>${r.v.map((v,j)=>`<td class="${NUMC.has(R.cols[j])?'n':''}">${fmt(R.cols[j],v)}</td>`).join('')}${m?`<td class="ac">${r._r.status==='aberta'?'':r._r.cancelado?`<button class="lnk" data-rv="${i}">Desfazer cancelamento</button>`:`<button class="lnk danger" data-cx="${i}">Cancelar</button>`}</td>`:''}</tr>`).join('')||`<tr><td colspan="${R.cols.length}" class="muted">Nenhum dado no período.</td></tr>`)+'</tbody>';
  if(R.rows.length>500)$('rl-sub').textContent+=' · tela mostra 500; os arquivos levam todas';
  if(P(S.me,'master')&&!m)$('rl-sub').textContent+=' · este relatório é um resumo: para cancelar ou desfazer, abra Bobinas extrusadas, Aparas da extrusão ou Produção de picotagem';
  if(R.t==='apr'||R.t==='apb')$('rl-sub').textContent+=' · aproveitamento = kg produzido ÷ kg consumido da bobina. Diferença = peso que não apareceu nem em caixas nem em apara. Entram só turnos encerrados com fechamento por bobina.';
  if(['med','boca','apr','res'].includes(R.t)&&busca())$('rl-sub').textContent+=' ·'+notaBusca();
  rRel.last=R;
}
async function exportar(tipo){
  /* o arquivo sai com os dados de agora e do período inteiro */
  const ses=S.ses;
  try{const {de,ate}=dentro(periodo());if(de<=ate)await buscarPeriodo(de,ate)}catch(e){toast('O arquivo não foi gerado. '+erroTxt(e),true);return}
  if(saiu(ses))return;
  const R=relDados(flat());const {de,ate}=periodo();const nome='relatorio-'+R.t+'-'+de+'_a_'+ate;
  const txt=(c,v)=>typeof v==='number'?String(v).replace('.',','):String(v??'');
  if(tipo==='copy'){const tsv=[R.cols,...R.rows.map(r=>r.v)].map(l=>l.map((v,j)=>txt(R.cols[j],v)).join('\t')).join('\n');try{await navigator.clipboard.writeText(tsv);toast('Tabela copiada. Cole no Excel ou Google Planilhas.')}catch{toast('Não foi possível copiar.',true)}return}
  if(tipo==='csv'){const qv=v=>{const s=txt('',v);return /[";\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};salvar(nome+'.csv','\ufeff'+[R.cols,...R.rows.map(r=>r.v)].map(l=>l.map(qv).join(';')).join('\r\n'));return}
  try{
    if(tipo==='xlsx'){const X=await libX();const wb=X.utils.book_new();
      const ws=X.utils.aoa_to_sheet([[R.titulo+' · '+br(de)+' a '+br(ate)],[],R.cols,...R.rows.map(r=>r.v)]);ws['!cols']=R.cols.map(c=>({wch:Math.max(10,c.length+2)}));X.utils.book_append_sheet(wb,ws,R.titulo.slice(0,31));
      if(R.t!=='res'){const F=flat();const RS=resumoOps(filtra(F.B,txtB),filtra(F.A,txtA),filtraPC(F));X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['Operador','Matrícula','Bobinas','Kg extrusado','Aparas extrusão (kg)','Caixas','Unidades soltas','Kg picotado','Peso rodado (kg)','Aparas picotagem (kg)'],...RS.map(o=>[o.nome,o.mat,o.bob,+o.kg.toFixed(2),+o.apx.toFixed(2),o.cx,o.un,+o.kgp.toFixed(2),+o.rod.toFixed(2),+o.app.toFixed(2)])]),'Resumo por operador')}
      salvar(nome+'.xlsx',new Blob([X.write(wb,{type:'array',bookType:'xlsx'})]));}
    if(tipo==='pdf'){const {jsPDF}=await libPdf();const pdf=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
      pdf.setFont('helvetica','bold');pdf.setFontSize(15);pdf.text(R.titulo,12,14);pdf.setFont('helvetica','normal');pdf.setFontSize(10);
      pdf.text(`Período: ${br(de)} a ${br(ate)} · Gerado por ${S.me.nome} em ${new Date().toLocaleString('pt-BR')}`,12,20);
      pdf.autoTable({startY:25,head:[R.cols],body:R.rows.map(r=>r.v.map((v,j)=>typeof v==='number'?(INT.has(R.cols[j])?ni(v):nf(v,2)):String(v??''))),styles:{fontSize:8,cellPadding:1.6},headStyles:{fillColor:[2,10,153]},margin:{left:12,right:12}});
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
      why=await ask('Cancelar '+oQue+'?',`O lançamento fica no histórico como cancelado e sai dos totais. Dá para desfazer depois.${r._s==='bob'?' Se ela já foi usada na picotagem, cancele primeiro a produção da picotagem.':''}${r._s==='pic'?' As bobinas mães voltam para onde estavam antes dessa produção.':''}`,'Motivo do cancelamento (obrigatório)','');
      if(why===null)return;if(why.trim().length>=3)break;toast('Escreva o motivo do cancelamento.',true);
    }
  }
  try{
    await q(sb.rpc('cancelar_lancamento',{p_tipo:r._s,p_id:String(id),p_motivo:why,p_cancelar:!desfazer}));
    if(r._s==='bob'){const d=await q(sb.from('bobinas').select('*').eq('codigo',id).single());poe(S.B,d.codigo,rowB(d))}
    else if(r._s==='apx'){const d=await q(sb.from('aparas_ext').select('*').eq('id',id).single());poe(S.A,d.id,rowA(d))}
    else{const d=await q(sb.from('picotagem').select('*').eq('id',id).single());poe(S.PC,d.id,rowP(d));S.abv=nv;S.sol=null;try{await carregarAbertas()}catch{}}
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
      $('f-us').reset(); /* limpa também as caixas de acesso: Master não passa para o próximo */
      await carregarUsuarios();fillOps();render();toast('Usuário '+nome+' cadastrado com matrícula '+(Array.isArray(p)?p[0]:p).mat);
    }
  }catch(x){err.textContent=erroTxt(x)}finally{btn.disabled=false}
}
function ask(t,p,l,v,pw){return new Promise(res=>{const d=$('dlg');$('dlg-t').textContent=t;$('dlg-p').textContent=p||'';$('dlg-l').textContent=l||'';$('dlg-in-w').hidden=!l;$('dlg-in').type=pw?'password':'text';$('dlg-in').value=v||'';$('dlg-err').textContent='';
  const done=x=>{res(x);$('dlg-ok').onclick=$('dlg-no').onclick=d.onclose=null;d.close()};
  $('dlg-no').onclick=()=>done(null);$('dlg-ok').onclick=ev=>{ev.preventDefault();if(pw&&$('dlg-in').value.length<6){$('dlg-err').textContent='Mínimo de 6 caracteres.';return}done(l?$('dlg-in').value.trim():'')};
  /* "if(!d.open)": ignora o aviso de fechamento atrasado de uma janela anterior */
  d.onclose=()=>{if(!d.open)res(null)};try{d.showModal()}catch{d.setAttribute('open','')};if(l)setTimeout(()=>$('dlg-in').focus(),30)})}
/* tirar o acesso de quem está com produção aberta prende a máquina: avisa e diz como fechar */
async function soltaMaq(u){const ab=S.AB.find(p=>p.mat===u.mat);
  return !ab||await ask(u.nome+' está com produção aberta',`A ${ab.maquina} fica presa até essa produção ser encerrada, e sem acesso ${u.nome} não consegue encerrar. Depois, você mesmo fecha sem perder nada: Painel, em Máquinas de corte e solda agora, botão Fechar pelo operador. Continuar?`)!==null}
async function userAct(el){
  const run=async(fn,m)=>{try{await fn();await carregarUsuarios();render();toast(m)}catch(e){toast(erroTxt(e),true)}};
  const masters=()=>Object.values(S.users).filter(x=>x.ativo&&x.perm.master).length;
  if(el.dataset.ua){const u=S.users[el.dataset.ua];if(!u)return;
    if(u.ativo&&u.perm.master&&masters()<2){toast('É preciso manter pelo menos um master ativo.',true);return}
    if(u.ativo&&!await soltaMaq(u))return;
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
$('av-turno-ok').addEventListener('click',()=>$('av-turno').hidden=true);
$('minha-senha').addEventListener('click',minhaSenha);
$('pc-add').addEventListener('click',addBobina);
$('pc-cod').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addBobina()}});
$('pc-addit').addEventListener('click',()=>{S.pi.push(novoIt());guardaRasc();rPicForm();$('pi-c-'+(S.pi.length-1))?.focus()});
for(const id of ['pc-ap'])$(id).addEventListener('input',()=>{totBob();guardaRasc();$('pc-err').textContent=''});
for(const ev of ['input','change'])$('pc-itens').addEventListener(ev,e=>{const t=e.target;if(t.dataset.i!=null&&S.pi[+t.dataset.i]&&S.fb){S.pi[+t.dataset.i][t.dataset.f]=t.value;rItens();totBob();guardaRasc();$('pc-err').textContent=''}});
$('pc-maq').addEventListener('change',()=>{$('pc-cerr').textContent='';rPicForm()});
$('pc-desc').addEventListener('click',()=>{const ab=minha();if(ab)descartar(ab.id)});
$('pc-fb').addEventListener('change',e=>{const t=e.target;if(t.name==='pc-sit'){S.sit=t.value;totBob();guardaRasc();$('pc-err').textContent=''}});
$('pc-volta').addEventListener('click',()=>{S.fb=null;$('pc-err').textContent='';rPicForm()});
async function liberar(cod,fin){
  if(await ask(fin?'Marcar '+cod+' como terminada?':'Liberar a bobina '+cod+'?',fin?'Ela sai da máquina e conta como bobina terminada.':'Ela sai da máquina e volta a ficar disponível para ser lida em qualquer corte e solda.')===null)return;
  try{await q(sb.rpc('liberar_bobina',{p_codigo:cod,p_finalizar:fin}));S.abv=++nv;await carregarAbertas();toast('Bobina '+cod+' atualizada');rastrear();render()}catch(x){toast(erroTxt(x),true)}
}
$('ex-ult').addEventListener('click',e=>{if(e.target.id==='ex-etq')etiqueta(S.ult.codigo);if(e.target.id==='ex-cop')navigator.clipboard.writeText(S.ult.codigo).then(()=>toast('Código copiado'),()=>toast('Não foi possível copiar',true))});
for(const id of ['ex-data','ex-turno','pc-data','pc-turno'])$(id).addEventListener('change',render);
for(const id of ['fl-per','fl-de','fl-ate','fl-op','fl-tu','rl-tipo'])$(id).addEventListener('change',e=>{if(e.target.id==='fl-de'||e.target.id==='fl-ate')$('fl-per').value='pers';render();refrescaTela()});
let rT;$('fl-q').addEventListener('input',()=>{clearTimeout(rT);rT=setTimeout(render,150)});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.v)go(b.dataset.v);
  if(b.dataset.etq)etiqueta(b.dataset.etq);
  if(b.dataset.rmb)tirarBobina(b.dataset.rmb);
  if(b.dataset.fb)abreBob(b.dataset.fb);
  if(b.dataset.rmi!=null){S.pi.splice(+b.dataset.rmi,1);$('pc-itens').dataset.sig='';guardaRasc();rPicForm()}
  if(b.dataset.outra!=null)go(b.dataset.outra?'picotagem':'painel',b.dataset.outra);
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
  if(!t.checked&&t.dataset.up==='pic'&&!u.perm.master&&!await soltaMaq(u)){t.checked=true;return}
  try{await q(sb.from('perfis').update({['perm_'+t.dataset.up]:t.checked}).eq('id',u.id));await carregarUsuarios();toast('Acesso de '+u.nome+' atualizado')}catch(x){t.checked=!t.checked;toast(erroTxt(x),true)}});

/* ---------- início ---------- */
function setDefaults(){const n=[dataTurno(),turnoAgora()];S.vez=n.join();S.pad={};for(const p of ['ex','ax','pc']){S.pad[p]=n;$(p+'-data').value=n[0];$(p+'-turno').value=n[1]}}
/* virou o turno com o app aberto: atualiza os campos que ninguém mexeu e avisa.
   Formulário com número digitado espera: muda assim que o lançamento for salvo. */
function virouTurno(){
  const nd=dataTurno(),nt=turnoAgora();
  for(const [p,campo] of [['ex','ex-peso'],['ax','ax-kg'],['pc',null]]){
    const [d,t]=S.pad?.[p]||[];if(d===nd&&t===nt)continue;
    if($(p+'-data').value===d&&$(p+'-turno').value===t&&!(campo&&$(campo).value)&&!(p==='pc'&&S.pb.length)){$(p+'-data').value=nd;$(p+'-turno').value=nt;S.pad[p]=[nd,nt]}
  }
  if(S.vez===nd+','+nt)return;S.vez=nd+','+nt;
  $('av-turno-t').textContent='Começou o '+TUR[nt]+' turno. Confira os campos Data e Turno antes de salvar.';$('av-turno').hidden=false;
}
async function start(){
  setDefaults();rPicForm();periodo();
  const C=window.CONFIG;
  if(!C||!C.url||/COLE_AQUI/.test(C.url+C.key)){msg('Configuração pendente','Abra o arquivo config.js e cole a Project URL e a chave anon do seu projeto Supabase.');return}
  if(!window.supabase?.createClient){msg('Sem conexão','Não foi possível carregar o sistema. Verifique a internet e recarregue a página.');return}
  /* tolera erros comuns de cópia: espaços, /rest/v1 no fim do endereço, ponto no fim da chave */
  const url=String(C.url).trim().replace(/\/(rest|auth)\/v1\/?.*$/,'').replace(/\/+$/,'');
  const key=String(C.key).trim().replace(/[.\s]+$/,'');
  sb=window.supabase.createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,storage:window.sessionStorage}});
  apagaChaves(localStorage); /* sessões guardadas pela versão antiga */
  const {data:{session}}=await sb.auth.getSession();
  if(session)await entrar();else await telaEntrada();
  setInterval(atualizar,60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)atualizar()});
}
start();
}
