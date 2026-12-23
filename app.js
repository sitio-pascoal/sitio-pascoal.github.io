// Sítio Pascoal: fotos, menu e agenda
const FOTOS=[
  ["piscina","Piscina com toboágua","externa"],
  ["deck","Deck com churrasqueira e mesa grande","externa"],
  ["fachada","Fachada","externa"],
  ["varanda","Varanda coberta","externa"],
  ["passarela","Passarela até o deck","externa"],
  ["sala","Sala de estar","sala"],
  ["cozinha","Cozinha com bancada","sala"],
  ["quarto-casal","Quarto de casal","quartos"],
  ["quarto-beliche","Quarto com cama e beliche","quartos"],
  ["quarto-guarda-roupa","Quarto com guarda-roupa","quartos"],
  ["quarto-ar","Quarto com ar-condicionado","quartos"],
  ["quarto","Quarto com cômoda","quartos"]
].map(([f,c,a])=>({s:"fotos/"+f+".jpg",c,a}));
(function(){
  const $=id=>document.getElementById(id);
  // foto em tela cheia
  let cur=0;const lb=$("lb");
  function foto(i){cur=(i+FOTOS.length)%FOTOS.length;const p=FOTOS[cur];$("lbImg").src=p.s;$("lbImg").alt=p.c;$("lbCap").textContent=p.c+" · "+(cur+1)+" de "+FOTOS.length}
  function abrir(i){foto(i);if(!lb.open)lb.showModal()}
  $("lbX").onclick=()=>lb.close();$("lbP").onclick=()=>foto(cur-1);$("lbN").onclick=()=>foto(cur+1);
  lb.addEventListener("click",e=>{if(e.target===lb||e.target.tagName==="FIGURE")lb.close()});
  lb.addEventListener("keydown",e=>{if(e.key==="ArrowRight")foto(cur+1);if(e.key==="ArrowLeft")foto(cur-1)});
  let tx=null;lb.addEventListener("touchstart",e=>{tx=e.touches.length===1?e.touches[0].clientX:null},{passive:true});
  lb.addEventListener("touchend",e=>{if(tx===null)return;const d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>50)foto(cur+(d<0?1:-1));tx=null});
  document.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>abrir(+b.dataset.i));
  window.verFotos=abrir;
  if(!$("openAll"))return; // daqui para baixo, só a página inicial
  $("openAll").onclick=()=>abrir(0);
  // menu acompanha a rolagem
  const links=[...document.querySelectorAll("#nav a")],secs=links.map(a=>document.querySelector(a.getAttribute("href")));
  const marcar=()=>{let at=null;secs.forEach(s=>{if(s.getBoundingClientRect().top<=innerHeight*.35)at=s});if(innerHeight+scrollY>=document.body.scrollHeight-4)at=secs[secs.length-1];
    links.forEach((a,i)=>a.classList.toggle("on",secs[i]===at))};
  addEventListener("scroll",marcar,{passive:true});marcar();
  // botão redondo da Vic: some onde já existe outro botão para falar com ela
  const btn=$("vicOpen"),vis=new Set(),io=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?vis.add(e.target):vis.delete(e.target));btn.classList.toggle("longe",vis.size>0)},{rootMargin:"-120px 0px -120px 0px"});
  document.querySelectorAll(".hero,footer").forEach(e=>io.observe(e));
  setTimeout(()=>btn.classList.add("notip"),9000);
})();

// ===== agenda online (Supabase): datas livres de verdade =====
(function(){
const SB={url:"https://aqhorlgqnzibylrzravy.supabase.co",key:"sb_publishable_yiPvcmPlgjsMcE6fSx1Umg_jWl197B_"};
const FONE_WA="https://wa.me/5585986812394";
const MESES_MAX=12;
let TEMP=[],PAC=[],temPrecos=false;
const SEMC=["dom","seg","ter","qua","qui","sex","sáb"],SEML=["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
const $=id=>document.getElementById(id);
// a página inicial tem a lista de datas; a da Vic tem o calendário
const temCal=!!$("agMonths"),temLista=!!$("prox");
const pad=n=>String(n).padStart(2,"0");
const ymd=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const parse=s=>{const[a,b,c]=s.split("-").map(Number);return new Date(a,b-1,c)};
const add=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const br=d=>pad(d.getDate())+"/"+pad(d.getMonth()+1);
const brl=v=>"R$ "+v.toLocaleString("pt-BR");
const hoje=(()=>{const s=new Date().toLocaleDateString("en-CA",{timeZone:"America/Fortaleza"});return parse(s)})();
const fs=d=>[5,6,0].includes(d.getDay());
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let mes=new Date(hoje.getFullYear(),hoje.getMonth(),1);
const mesMin=new Date(mes),mesMax=new Date(hoje.getFullYear(),hoje.getMonth()+MESES_MAX-1,1);
// se não sobra nenhum fim de semana neste mês, já abre no próximo
if(!(function(){for(let d=new Date(hoje);d.getMonth()===hoje.getMonth();d=add(d,1))if(fs(d))return true;return false})())mes=new Date(hoje.getFullYear(),hoje.getMonth()+1,1);
const fimAgenda=add(new Date(mesMax.getFullYear(),mesMax.getMonth()+1,1),-1);
let sel=null,pend=null,ocup=new Map(),online=true,mostrar=8;

const limite=ms=>AbortSignal.timeout?AbortSignal.timeout(ms):undefined;
async function rpc(fn,body){
  const r=await fetch(SB.url+"/rest/v1/rpc/"+fn,{method:"POST",headers:{apikey:SB.key,"Content-Type":"application/json"},signal:limite(fn==="pre_reservar"?30000:10000),body:JSON.stringify(body)});
  const t=await r.text();let j=null;try{j=JSON.parse(t)}catch(e){}
  if(!r.ok){const e=new Error((j&&j.message)||"Erro");e.negocio=j&&j.code==="P0001";throw e}
  return j;
}
// faz a pré-reserva; quem chama é a Vic
async function preReservar(s,nome,tel,obs){
  const r=await rpc("pre_reservar",{p_entrada:ymd(s.a),p_saida:ymd(s.b),p_nome:nome,p_telefone:tel,p_obs:obs}),x=r&&r[0];
  return{codigo:x.codigo,valor:x.valor!=null?+x.valor:null,ate:new Date(x.expira_em).toLocaleString("pt-BR",{timeZone:"America/Fortaleza",weekday:"long",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})};
}
async function tabela(t){
  const r=await fetch(SB.url+"/rest/v1/"+t+"?select=*",{headers:{apikey:SB.key},signal:limite(10000)});
  if(!r.ok)throw new Error(t);return r.json();
}
async function carregarPrecos(){
  try{
    const [t,p]=await Promise.all([tabela("temporadas"),tabela("pacotes")]);
    TEMP=t.map(x=>({...x,a:parse(x.inicio),b:parse(x.fim),fds:+x.preco_fds,dia:+x.preco_diaria}));
    PAC=p.map(x=>({...x,a:parse(x.entrada),b:parse(x.saida),preco:+x.preco})).sort((x,y)=>x.a-y.a);
    temPrecos=true;
  }catch(e){temPrecos=false}
}
// mesma regra do servidor: a faixa mais curta que cobre o dia vence
function temporada(d){let m=null;for(const t of TEMP)if(d>=t.a&&d<=t.b&&(!m||(t.b-t.a)<(m.b-m.a)))m=t;return m||{nome:"Baixa",fds:2750,dia:1020}}
function pacoteDe(d){return PAC.find(p=>d>=p.a&&d<=p.b)}
function pacoteExato(s){return s&&PAC.find(p=>+p.a===+s.a&&+p.b===+s.b)}
function valor(s){
  const pk=pacoteExato(s);if(pk)return pk.preco;
  let t=0;for(let d=new Date(s.a);d<=s.b;d=add(d,1)){const tp=temporada(d);t+=fs(d)?tp.fds/3:tp.dia}
  return Math.round(t);
}
// No Pix: 5% de desconto pagando o sinal (30% do valor com desconto) e 15% pagando tudo de uma vez. O painel (admin.html) faz a mesma conta.
function noPix(v){return Math.round(v*.95)}
function sinal(v){return Math.round(noPix(v)*.3)}
function avista(v){return Math.round(v*.85)}
// No cartão de crédito: valor cheio, em até 3 vezes sem juros (escolha do dono, 23/12/2026).
const VEZES=3,brlc=v=>"R$ "+v.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
function parcela(v,n){return brlc(v/n)}
function choquePacote(a,b){return PAC.find(p=>p.a<=b&&p.b>=a&&!(+p.a===+a&&+p.b===+b))}
async function carregar(precos){
  if(temCal)$("agLoad").hidden=false;
  try{
    const de=ymd(hoje),ate=ymd(add(new Date(mesMax.getFullYear(),mesMax.getMonth()+1,1),-1));
    const pp=precos||!temPrecos?carregarPrecos():null;const rows=await rpc("datas_ocupadas",{p_de:de,p_ate:ate});await pp;
    ocup=new Map();
    (rows||[]).forEach(r=>{for(let d=parse(r.entrada);d<=parse(r.saida);d=add(d,1)){const k=ymd(d);if(ocup.get(k)!=="ocupado")ocup.set(k,r.status)}});
    online=true;
  }catch(e){online=false}
  if(temCal)$("agLoad").hidden=true;
  if(sel&&!livre(sel.a,sel.b)){sel=null}
  render();proximas();
}
function estado(d){if(d<hoje)return"past";return ocup.get(ymd(d))||"livre"}
function livre(a,b){for(let d=new Date(a);d<=b;d=add(d,1))if(estado(d)!=="livre")return false;return true}
function fimDeSemana(d){const dw=d.getDay();const sexta=add(d,dw===5?0:dw===6?-1:-2);return{a:sexta,b:add(sexta,2)}}


function mesHTML(m,cls){
  const ini=new Date(m.getFullYear(),m.getMonth(),1),n=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
  let h='<div class="ag-m '+cls+'"><h3>'+(s=>s.charAt(0).toUpperCase()+s.slice(1))(ini.toLocaleDateString("pt-BR",{month:"long",year:"numeric"}))+'</h3><div class="ag-g">';
  SEMC.forEach((s,i)=>h+='<div class="wd'+([5,6,0].includes(i)?" fs":"")+'">'+s+'</div>');
  for(let i=0;i<ini.getDay();i++)h+='<span class="d empty"></span>';
  for(let i=1;i<=n;i++){
    const d=new Date(m.getFullYear(),m.getMonth(),i),st=estado(d),k=ymd(d);
    let c="d";if(fs(d))c+=" fs";if(+d===+hoje)c+=" today";
    if(st==="past")c+=" past";else if(st==="ocupado")c+=" busy";else if(st==="pre")c+=" pre";
    const a=sel?sel.a:pend,b=sel?sel.b:pend;
    if(a&&d>=a&&d<=b)c+=(+d===+a||+d===+b)?" sel":" in";
    const pk=st!=="past"&&pacoteDe(d);if(pk)c+=" pk";
    const lbl=SEML[d.getDay()]+", "+br(d)+(pk?" · pacote "+pk.nome:"")+(st==="ocupado"?" · ocupado":st==="pre"?" · pré-reservado":st==="past"?"":" · livre");
    h+='<button class="'+c+'" data-k="'+k+'" aria-label="'+lbl+'"'+(st==="livre"?"":" disabled")+'>'+i+'</button>';
  }
  return h+"</div></div>";
}
function render(){
  if(!temCal)return;
  const m2=new Date(mes.getFullYear(),mes.getMonth()+1,1);
  $("agMonths").innerHTML=mesHTML(mes,"m1")+mesHTML(m2,"m2");
  $("agPrev").disabled=+mes<=+mesMin;$("agNext").disabled=+mes>=+mesMax;
  $("agTip").textContent=pend?"Escolha quantos dias, ou toque na saída":sel?"Quer mudar? Toque em outro dia":"Toque no dia da entrada";
  caixa();
}
function txtPeriodo(s){const dias=Math.round((s.b-s.a)/864e5)+1;return dias>1?dias+" dias · "+(dias-1)+(dias===2?" noite":" noites"):"1 dia, sem pernoite"}
const titulo=a=>'<h3>'+SEML[a.getDay()].replace(/^./,c=>c.toUpperCase())+" "+br(a)+': quantos dias?</h3>';
// quanto fica para cada quantidade de dias a partir da entrada, até onde a agenda está livre
function opcoes(a){
  if(pacoteDe(a))return"";let h="",n=2;
  for(;n<=7;n++){
    const b=add(a,n-1);if(b>fimAgenda||!livre(a,b)||choquePacote(a,b))break;
    h+='<button type="button" data-fim="'+ymd(b)+'" aria-pressed="'+!!(sel&&+sel.b===+b)+'"><b>'+n+' dias</b><span>até '+SEMC[b.getDay()]+" "+br(b)+'</span><strong>'+brl(valor({a,b})).replace(" ","&nbsp;")+"</strong></button>";
  }
  return h&&'<div class="ag-op">'+h+'</div><p class="hint">'+(n>7?"Para ficar mais tempo, toque no dia da saída no calendário.":"O dia seguinte já está reservado ou é de pacote de feriado.")+"</p>";
}
function caixa(){
  const box=$("agBox");
  if(!sel){
    const o=pend?opcoes(pend):"";
    box.innerHTML=pend?titulo(pend)+(o||'<p class="hint">O dia seguinte não está livre. Para ficar só esse dia, toque nele de novo.</p>'):'<p class="hint">Toque no dia da entrada. O valor de cada quantidade de dias aparece aqui.</p>';
    return;
  }
  const pk=pacoteExato(sel),val=valor(sel);
  const txt=SEML[sel.a.getDay()]+" "+br(sel.a)+" a "+SEML[sel.b.getDay()]+" "+br(sel.b);
  const o=pk?"":opcoes(sel.a);
  box.innerHTML=(o&&titulo(sel.a)+o)+'<h3'+(o?' class="ag-qt"':'')+'>'+(pk?"Pacote de "+esc(pk.nome):txt.charAt(0).toUpperCase()+txt.slice(1))+'</h3>'+
    '<ul class="ag-sum"><li><span>'+(pk?txt:"Período")+'</span><b>'+txtPeriodo(sel)+'</b></li>'+
    '<li class="tot"><span>Casa inteira</span><b>'+brl(val)+'</b></li><li><span>No Pix, com 5% de desconto</span><b>'+brl(noPix(val))+'</b></li><li><span>Sinal para confirmar (30%)</span><b>'+brl(sinal(val))+'</b></li><li><span>Tudo de uma vez no Pix, com 15% de desconto</span><b>'+brl(avista(val))+'</b></li><li><span>No cartão, sem juros</span><b>até '+VEZES+'x de '+parcela(val,VEZES)+'</b></li></ul>'+
    '<button type="button" class="ag-link" id="agLimpa">Limpar escolha</button>';
  $("agLimpa").onclick=()=>{sel=null;pend=null;mudou()};
}
// a escolha mudou no calendário: a Vic troca os botões de baixo
function mudou(){render();if(window.VIC)VIC.marcou(marcada())}
function marcada(){if(!sel)return null;const pk=pacoteExato(sel);return{...sel,nome:pk&&pk.nome,v:valor(sel)}}
// a data tocada vai junto no endereço da página da Vic
function verValor(s){location.href="vic.html?entrada="+ymd(s.a)+"&saida="+ymd(s.b)}
function clicar(k){
  const d=parse(k);if(estado(d)!=="livre")return;
  const nao=(t,p)=>{pend=p||null;sel=null;mudou();$("agTip").textContent=t};
  // dia de pacote fechado: marca o pacote inteiro
  const pk=pacoteDe(d);
  if(pk){
    if(pk.a<hoje||!livre(pk.a,pk.b))return nao("O pacote de "+pk.nome+" já tem dia reservado.");
    pend=null;sel={a:pk.a,b:pk.b};mudou();$("agTip").textContent=pk.nome+" é alugado só no pacote inteiro.";return irCaixa();
  }
  if(!pend){pend=d;sel=null;mudou();return irCaixa()}
  let a=pend,b=d;if(b<a)[a,b]=[b,a];
  if(!livre(a,b))return nao("Tem dia ocupado no meio. Escolha outra saída.",d);
  const cp=choquePacote(a,b);
  if(cp)return nao(cp.nome+" é pacote fechado ("+br(cp.a)+" a "+br(cp.b)+"). Escolha outra saída.",d);
  if((b-a)/864e5>30)return nao("São até 31 dias por reserva. Escolha de novo.",d);
  sel={a,b};pend=null;mudou();irCaixa();
}
function irCaixa(){setTimeout(()=>$("agBox").scrollIntoView({behavior:"smooth",block:"nearest"}),60)}
if(temCal){
$("agMonths").addEventListener("click",e=>{const b=e.target.closest("button.d");if(b&&!b.disabled)clicar(b.dataset.k)});
$("agBox").addEventListener("click",e=>{const b=e.target.closest("[data-fim]");if(!b)return;const f=parse(b.dataset.fim);sel={a:sel?sel.a:pend,b:f};pend=null;mudou();const n=$("agBox").querySelector('[data-fim="'+b.dataset.fim+'"]');if(n)n.focus({preventScroll:true})});
$("agPrev").onclick=()=>{mes=new Date(mes.getFullYear(),mes.getMonth()-1,1);render()};
$("agNext").onclick=()=>{mes=new Date(mes.getFullYear(),mes.getMonth()+1,1);render()};
}
// ----- datas livres da página: o valor quem diz é a Vic -----
const MESL=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
function porExtenso(s){const m=d=>" de "+MESL[d.getMonth()];return s.a.getDate()+(s.a.getMonth()===s.b.getMonth()?"":m(s.a))+" a "+s.b.getDate()+m(s.b)}
function aberto(p){return p.a>=hoje&&p.a<new Date(mesMax.getFullYear(),mesMax.getMonth()+1,1)}
function pronta(){return online&&temPrecos}
function proximas(){
  if(!temLista)return;
  const el=$("prox");
  if(!pronta()){el.innerHTML='<p class="vazio">Não consegui carregar as datas agora. Chame no WhatsApp que a gente confirma.</p>';return}
  const l=PAC.filter(p=>aberto(p)&&livre(p.a,p.b)).map(p=>({a:p.a,b:p.b,t:"Pacote de "+p.nome,nome:p.nome}));
  const lim=add(new Date(mesMax.getFullYear(),mesMax.getMonth()+1,1),-3);
  for(let d=add(hoje,(5-hoje.getDay()+7)%7);d<=lim;d=add(d,7)){const s={a:d,b:add(d,2)};if(livre(s.a,s.b)&&!choquePacote(s.a,s.b))l.push({...s,t:"Sexta a domingo"})}
  l.sort((x,y)=>x.a-y.a);
  el.innerHTML=l.length?"":'<p class="vazio">Sem fim de semana livre por enquanto. Fale com a Vic para ver os outros dias.</p>';
  // cada data é uma folhinha: mês em cima, dias grandes; feriado em terracota
  l.slice(0,mostrar).forEach(s=>{
    const b=document.createElement("button"),m1=MESL[s.a.getMonth()],m2=MESL[s.b.getMonth()],ano=s.b.getFullYear()!==hoje.getFullYear()?" "+s.b.getFullYear():"";
    b.className="folha"+(s.nome?" fer":"");
    b.innerHTML='<span class="mes">'+(m1===m2?m1:m1.slice(0,3)+" e "+m2.slice(0,3))+ano+'</span><span class="dias">'+s.a.getDate()+"<i> a </i>"+s.b.getDate()+"</span><small>"+esc(s.nome||s.t)+"</small><strong>Ver valor</strong>";
    b.onclick=()=>verValor(s);el.append(b);
  });
  $("maisDatas").hidden=l.length<=mostrar;
}
if(temLista)$("maisDatas").onclick=()=>{const n=mostrar;mostrar+=8;proximas();const b=$("prox").children[n];if(b)b.focus({preventScroll:true})};

// o que a Vic (vic.js) usa da agenda
const comValor=s=>({...s,v:valor(s)});
window.AGENDA={hoje,fim:fimAgenda,brl,noPix,sinal,avista,parcela,VEZES,valor,livre,porExtenso,pronta,mais:add,
  mesNome:d=>MESL[d.getMonth()],umDia:d=>d.getDate()+" de "+MESL[d.getMonth()],
  ver:(a,b)=>a>=hoje&&b<=fimAgenda&&livre(a,b)&&!choquePacote(a,b)?comValor({a,b}):null,
  semana:d=>fs(d)?fimDeSemana(d):null,
  pacotes:()=>PAC.filter(aberto).map(p=>({a:p.a,b:p.b,nome:p.nome,v:p.preco,livre:livre(p.a,p.b)})),
  fds(de,ate,n){const l=[],f=ate||add(fimAgenda,-2);for(let d=add(de,(5-de.getDay()+7)%7);d<=f&&d<=add(fimAgenda,-2)&&l.length<n;d=add(d,7)){const s={a:d,b:add(d,2)};if(livre(s.a,s.b)&&!choquePacote(s.a,s.b))l.push(comValor(s))}return l},
  reservar:preReservar,recarregar:()=>carregar(true),
  marcada,entrada:()=>sel?sel.a:pend,feita(){sel=null;pend=null;carregar()},
  // deixa o calendário pronto: s={a,b} marca os dias, s={a} só a entrada, vazio limpa; m escolhe o mês
  marcar(s,m){
    sel=s&&s.b?{a:s.a,b:s.b}:null;pend=s&&!s.b?s.a:null;const d=m||s&&s.a;
    if(d){mes=new Date(d.getFullYear(),d.getMonth(),1);if(mes>mesMax)mes=new Date(mesMax);if(mes<mesMin)mes=new Date(mesMin)}
    render();
  }};

render();AGENDA.quando=carregar(true);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")carregar()});
})();
