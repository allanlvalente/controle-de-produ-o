/* =====================================================================
   CALCULADORA DE BOBINAS — aba "Calculadora" do app
   Só faz contas na tela: não lê nem grava nada no banco.
   ===================================================================== */
{
const $=i=>document.getElementById('cal-'+i);
const EX={mGra:false,mPes:false,esp:'16',gra:'5',larg:'34',dens:'0,945',gpm:'5,1408',comp:'45',sacos:'425',pesoB:'1003',tubete:'20',cx:'6',qL:'34',qC:'45',qM:'16',qP:'1003',kL:'34',kE:'16',kV:'30',kD:'0,945'};
const ids=Object.keys(EX).slice(2),INT=['sacos','cx','pesoB','qP'];
/* vírgula ou ponto decimal; em campos inteiros o ponto é separador de milhar */
const num=i=>{let s=$(i).value.trim().replace(/\s/g,'');if(INT.includes(i)||s.includes(','))s=s.replace(/\./g,'');s=s.replace(',','.');
  const n=s===''?NaN:Number(s),ok=Number.isFinite(n)&&(i==='tubete'?n>=0:n>0);$(i).closest('.un').classList.toggle('bad',!ok);return ok?n:NaN};
const f=(n,d=2)=>n.toLocaleString('pt-BR',{maximumFractionDigits:d,minimumFractionDigits:d});
const out=(n,u,d)=>Number.isFinite(n)?f(n,d)+(u?' '+u:''):'–';
const ed=(n,d)=>n.toLocaleString('pt-BR',{maximumFractionDigits:d,useGrouping:false});
const peso=g=>Number.isFinite(g)?(g<999.5?f(g,0)+' g':f(g/1000,2)+' kg'):'–';
const FALTA='Preencha os campos em vermelho',LEVE='O peso precisa ser maior que o do tubete. Digite em gramas: 1,5 kg = 1500';
let r={};
function calc(){
  const v={};for(const i of ids)v[i]=num(i);
  const G=$('mGra').checked,W=$('mPes').checked;
  /* filme: largura (cm) × espessura (micra) × densidade ÷ 100 = g/m */
  const gra=G?v.gra:v.larg*v.esp*v.dens/100,esp=G?v.gra*100/v.dens/v.larg:v.esp;
  /* bobina fundo estrela */
  const saco=v.gpm/100*v.comp,nc=Math.round((v.pesoB-v.tubete)/saco),n=W?(nc>=1&&v.pesoB>=20?nc:NaN):v.sacos,bob=saco*n+v.tubete,caixa=bob*v.cx;
  /* saquinhos na bobina */
  const qs=v.qL*v.qM*v.dens/100*v.qC/100,qc=Math.round((v.qP-v.tubete)/qs),qn=qc>=1&&v.qP>=20?qc:NaN,qb=qs*qn+v.tubete;
  /* largura (cm) × espessura (mm) × velocidade (m/min) × densidade × 60 × 10 = gramas por hora */
  const kg=v.kL*(v.kE/1000)*v.kV*v.kD*60*10/1000;
  r={v,kg,n,qn,gra,esp,saco,bob,caixa};
  $('lEsp').hidden=G;$('lGra').hidden=!G;$('lSac').hidden=W;$('lPes').hidden=!W;
  $('rFn').textContent=G?'Espessura (duas paredes)':'Gramatura';
  $('rF').textContent=G?out(esp,'micra',1):out(gra,'g/m');
  $('rFp').textContent=Number.isFinite(esp)?out(esp/2,'micra por parede',1):FALTA;
  $('rBn').textContent=W?'Sacos por bobina':'Peso de 1 bobina';
  $('rB').textContent=W?out(n,'',0):peso(bob);
  $('rBp').textContent=W?(Number.isFinite(n)?'Peso com essa quantidade: '+peso(bob):Number.isFinite(v.pesoB+saco+v.tubete)?LEVE:FALTA):Number.isFinite(bob)?'':FALTA;
  $('rS').textContent=out(saco,'g');$('rC').textContent=peso(caixa);
  $('rK').textContent=out(kg,'kg/h');
  $('rKp').textContent=Number.isFinite(kg)?`Filme de ${out(v.kL*v.kE*v.kD/100,'g/m')} a ${ed(v.kV,2)} m/min`:FALTA;
  $('rQ').textContent=out(qn,'',0);
  $('rQp').textContent=Number.isFinite(qn)?`Cada saquinho pesa ${out(qs,'g')}. A bobina fica com ${peso(qb)}, já com o tubete de ${ed(v.tubete,1)} g. Densidade ${out(v.dens,'',3)}, a do filme.`:Number.isFinite(qs+v.qP+v.tubete)?LEVE:FALTA;
}
/* a gramatura do filme preenche a gramatura por metro da bobina */
function liga(){$('gpm').value=Number.isFinite(r.gra)?ed(r.gra,4):'';calc()}
function zera(){$('mEsp').checked=$('mSac').checked=true;for(const i of ids)$(i).value=EX[i];$('msg').textContent='';calc()}
const FILME=['esp','gra','larg','dens'];
for(const i of ids)$(i).addEventListener('input',()=>{calc();if(FILME.includes(i))liga()});
for(const m of ['mEsp','mGra'])$(m).addEventListener('change',()=>{
  if(m==='mGra'&&Number.isFinite(r.gra))$('gra').value=ed(r.gra,4);
  if(m==='mEsp'&&Number.isFinite(r.esp))$('esp').value=ed(r.esp,2);
  calc();liga()});
for(const m of ['mSac','mPes'])$(m).addEventListener('change',()=>{
  if(m==='mPes'&&Number.isFinite(r.bob))$('pesoB').value=ed(r.bob,0);
  if(m==='mSac'&&Number.isFinite(r.n))$('sacos').value=ed(r.n,0);
  calc()});
$('reset').addEventListener('click',()=>{zera();$('msg').textContent='Exemplo de volta.'});
$('copy').addEventListener('click',async()=>{const v=r.v;
  const t=[`Filme: ${out(v.larg,'cm',1)} x ${out(r.esp,'micra',1)} (duas paredes), densidade ${out(v.dens,'',3)}`,`Gramatura: ${out(r.gra,'g/m')}`,`Gramatura usada na bobina: ${out(v.gpm,'g/m')}`,`Saco de ${out(v.comp,'cm',1)}: ${out(r.saco,'g')}`,`Bobina com ${out(r.n,'sacos',0)}: ${peso(r.bob)}`,`Tubete: ${out(v.tubete,'g',1)} (já somado na bobina)`,`Caixa com ${out(v.cx,'bobinas',0)}: ${peso(r.caixa)}`,'',`Extrusão: ${out(r.kg,'kg/h')} (${out(v.kL,'cm',1)}, ${out(v.kE,'micra',1)}, ${out(v.kV,'m/min',1)}, densidade ${out(v.kD,'',3)})`,`Saquinhos na bobina de ${peso(v.qP)}: ${out(r.qn,'',0)} (${out(v.qL,'',1)} x ${out(v.qC,'cm',1)}, ${out(v.qM,'micra',1)})`].join('\n');
  try{await navigator.clipboard.writeText(t);$('msg').textContent='Copiado.'}catch{$('msg').style.whiteSpace='pre-line';$('msg').textContent=t}});
window.zeraCalculadora=zera;zera();
}
