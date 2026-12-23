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
const AMB={
  quartos:["Quartos","Ar-condicionado, camas de casal e de solteiro, beliche, cortinas e guarda-roupa."],
  externa:["Área externa","Piscina com toboágua, deck elevado com passarela, churrasqueira e varanda coberta, em terreno murado."],
  sala:["Sala e cozinha","Sala de pé-direito alto ligada aos quartos. Cozinha com fogão, geladeira, bebedouro e bancada com banquetas."]
};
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
  document.querySelectorAll("#mosaico [data-i]").forEach(b=>b.onclick=()=>abrir(+b.dataset.i));
  $("openAll").onclick=()=>abrir(0);
  // ambientes
  function amb(k){
    [...$("ambTabs").children].forEach(b=>{const on=b.dataset.k===k;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});
    $("ambTxt").textContent=AMB[k][1];$("ambGrid").innerHTML="";
    FOTOS.forEach((p,i)=>{if(p.a!==k)return;const b=document.createElement("button"),im=document.createElement("img");im.loading="lazy";im.src=p.s;im.alt=p.c;b.append(im);b.onclick=()=>abrir(i);$("ambGrid").append(b)});
  }
  Object.keys(AMB).forEach(k=>{const b=document.createElement("button");b.textContent=AMB[k][0];b.dataset.k=k;b.onclick=()=>amb(k);$("ambTabs").append(b)});
  amb("quartos");
  // menu acompanha a rolagem
  const links=[...document.querySelectorAll("#nav a")],secs=links.map(a=>document.querySelector(a.getAttribute("href")));
  const marcar=()=>{let at=null;secs.forEach(s=>{if(s.getBoundingClientRect().top<=innerHeight*.35)at=s});if(innerHeight+scrollY>=document.body.scrollHeight-4)at=secs[secs.length-1];
    links.forEach((a,i)=>a.classList.toggle("on",secs[i]===at))};
  addEventListener("scroll",marcar,{passive:true});marcar();
  // barra do celular some quando a pessoa já está no cartão ou no calendário
  const vis=new Set(),io=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?vis.add(e.target):vis.delete(e.target));$("mbar").classList.toggle("off",vis.size>0)},{rootMargin:"-80px 0px -80px 0px"});
  [document.querySelector(".cartao"),$("agenda")].forEach(el=>io.observe(el));
})();

// ===== agenda online (Supabase): datas livres de verdade =====
(function(){
const SB={url:"https://aqhorlgqnzibylrzravy.supabase.co",key:"sb_publishable_yiPvcmPlgjsMcE6fSx1Umg_jWl197B_"};
const FONE_WA="https://wa.me/5585986812394";
const MESES_MAX=12;
let TEMP=[],PAC=[],temPrecos=false;
const SEMC=["dom","seg","ter","qua","qui","sex","sáb"],SEML=["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
const $=id=>document.getElementById(id);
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
let rasc={nome:"",tel:""};let modo="fds",sel=null,pend=null,ocup=new Map(),online=true,ok=null;

const limite=ms=>AbortSignal.timeout?AbortSignal.timeout(ms):undefined;
async function rpc(fn,body){
  const r=await fetch(SB.url+"/rest/v1/rpc/"+fn,{method:"POST",headers:{apikey:SB.key,"Content-Type":"application/json"},signal:limite(fn==="pre_reservar"?30000:10000),body:JSON.stringify(body)});
  const t=await r.text();let j=null;try{j=JSON.parse(t)}catch(e){}
  if(!r.ok){const e=new Error((j&&j.message)||"Erro");e.negocio=j&&j.code==="P0001";throw e}
  return j;
}
// faz a pré-reserva; usada pelo formulário e pela Vic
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
function choquePacote(a,b){return PAC.find(p=>p.a<=b&&p.b>=a&&!(+p.a===+a&&+p.b===+b))}
async function carregar(precos){
  $("agLoad").hidden=false;
  try{
    const de=ymd(hoje),ate=ymd(add(new Date(mesMax.getFullYear(),mesMax.getMonth()+1,1),-1));
    const pp=precos||!temPrecos?carregarPrecos():null;const rows=await rpc("datas_ocupadas",{p_de:de,p_ate:ate});await pp;
    ocup=new Map();
    (rows||[]).forEach(r=>{for(let d=parse(r.entrada);d<=parse(r.saida);d=add(d,1)){const k=ymd(d);if(ocup.get(k)!=="ocupado")ocup.set(k,r.status)}});
    online=true;
  }catch(e){online=false}
  $("agLoad").hidden=true;
  if(sel&&!livre(sel.a,sel.b)){sel=null}
  render();proximas();tabelas();
}
function estado(d){if(d<hoje)return"past";return ocup.get(ymd(d))||"livre"}
function livre(a,b){for(let d=new Date(a);d<=b;d=add(d,1))if(estado(d)!=="livre")return false;return true}
function fimDeSemana(d){const dw=d.getDay();const sexta=add(d,dw===5?0:dw===6?-1:-2);return{a:sexta,b:add(sexta,2)}}
function ehFds(s){return s&&s.a.getDay()===5&&(s.b-s.a)/864e5===2}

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
  const m2=new Date(mes.getFullYear(),mes.getMonth()+1,1);
  $("agMonths").innerHTML=mesHTML(mes,"m1")+mesHTML(m2,"m2");
  $("agPrev").disabled=+mes<=+mesMin;$("agNext").disabled=+mes>=+mesMax;
  [...document.querySelectorAll("#agModes button")].forEach(b=>{const on=b.dataset.m===modo;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});
  $("agTip").textContent=modo==="fds"?"Toque em uma sexta, sábado ou domingo":pend?"Agora toque no dia da saída":"Toque no dia da entrada";
  caixa();
}
function txtPeriodo(s){const dias=Math.round((s.b-s.a)/864e5)+1;return dias>1?dias+" dias · "+(dias-1)+(dias===2?" noite":" noites"):"1 dia, sem pernoite"}
function caixa(){
  const box=$("agBox");
  if(ok){
    box.innerHTML='<div class="ag-ok"><span class="eyebrow">Pré-reserva feita 🎉</span><h3>'+esc(ok.txtDatas)+'</h3>'+
      '<p class="hint">Suas datas estão seguras até <b>'+esc(ok.ate)+'</b>. Manda a mensagem no WhatsApp pra receber a chave Pix'+(ok.valor?'. No Pix, com 5% de desconto, a casa fica por <b>'+brl(noPix(ok.valor))+'</b>, e o sinal é de <b>'+brl(sinal(ok.valor))+'</b>. Pagando tudo de uma vez, com 15% de desconto, fica por <b>'+brl(avista(ok.valor))+'</b>':'')+'.</p>'+
      '<span class="code">'+esc(ok.codigo)+'</span></div>'+
      '<a class="btn btn-p" href="'+ok.wa+'" target="_blank" rel="noopener">Enviar no WhatsApp</a>'+
      '<button class="ag-link" id="agNova">Escolher outras datas</button>';
    $("agNova").onclick=()=>{ok=null;sel=null;pend=null;render()};return;
  }
  if(!sel){
    box.innerHTML='<span class="eyebrow">Sua reserva</span><h3>Escolha as datas</h3><p class="hint">'+
      (modo==="fds"?"Toque em um fim de semana livre e a gente seleciona de sexta a domingo.":"Toque no dia da entrada e depois no dia da saída. O valor aparece aqui na hora.")+'</p>'+
      (online?"":'<p class="ag-err">Não consegui carregar a agenda agora. Você ainda pode escolher a data e mandar no WhatsApp, que a gente confirma.</p>');
    return;
  }
  const pk=pacoteExato(sel),fd=ehFds(sel),tp=temporada(sel.a),val=temPrecos?valor(sel):null;
  const txt=SEML[sel.a.getDay()]+" "+br(sel.a)+" a "+SEML[sel.b.getDay()]+" "+br(sel.b);
  const tipo=pk?"Pacote "+pk.nome:fd?"Fim de semana · "+tp.nome.toLowerCase().replace(/^(alta|média|baixa)$/,"temporada $1"):"Valor";
  box.innerHTML='<span class="eyebrow">Sua reserva</span><h3>'+txt.charAt(0).toUpperCase()+txt.slice(1)+'</h3>'+
    '<ul class="ag-sum"><li><span>Período</span><b>'+txtPeriodo(sel)+'</b></li>'+
    (val?'<li class="tot"><span>'+esc(tipo)+'</span><b>'+brl(val)+'</b></li><li><span>No Pix, com 5% de desconto</span><b>'+brl(noPix(val))+'</b></li><li><span>Sinal para confirmar (30%)</span><b>'+brl(sinal(val))+'</b></li><li><span>Tudo de uma vez no Pix, com 15% de desconto</span><b>'+brl(avista(val))+'</b></li><li><span>Dividindo por 10 pessoas</span><b>'+brl(Math.ceil(val/10))+' cada</b></li>':'<li><span>Valor</span><b>combinado no WhatsApp</b></li>')+'</ul>'+
    '<form id="agForm" novalidate><label for="agNome">Seu nome</label><input id="agNome" autocomplete="name" maxlength="80" required>'+
    '<label for="agTel">WhatsApp com DDD</label><input id="agTel" type="tel" inputmode="tel" autocomplete="tel" placeholder="(85) 9 0000-0000" maxlength="20" required>'+
    '<p class="ag-err" id="agErr" hidden></p>'+
    '<button class="btn btn-p" id="agBtn">'+(online?"Pré-reservar estas datas":"Enviar pedido no WhatsApp")+'</button></form>'+
    '<button class="ag-link" id="agLimpa">Limpar escolha</button>';
  $("agNome").value=rasc.nome;$("agTel").value=rasc.tel;$("agNome").oninput=e=>{rasc.nome=e.target.value};
  $("agLimpa").onclick=()=>{sel=null;pend=null;render()};
  $("agTel").oninput=e=>{let v=e.target.value.replace(/\D/g,"").slice(0,11);e.target.value=v.length>6?"("+v.slice(0,2)+") "+v.slice(2,v.length-4)+"-"+v.slice(-4):v.length>2?"("+v.slice(0,2)+") "+v.slice(2):v;rasc.tel=e.target.value};
  $("agForm").onsubmit=async e=>{
    e.preventDefault();
    const nome=$("agNome").value.trim(),tel=$("agTel").value.replace(/\D/g,""),err=$("agErr");err.hidden=true;
    if(nome.length<2){err.textContent="Escreve seu nome, por favor.";err.hidden=false;$("agNome").focus();return}
    if(tel.length<10){err.textContent="Coloca o WhatsApp com DDD.";err.hidden=false;$("agTel").focus();return}
    const linhaValor=v=>v?"\n• "+tipo+": "+brl(v)+"\n• No Pix, com 5% de desconto: "+brl(noPix(v))+" (sinal de "+brl(sinal(v))+")\n• Tudo de uma vez no Pix, com 15% de desconto: "+brl(avista(v)):"";
    const base=v=>"Olá! Vim pelo site do Sítio Pascoal.\n• Datas: "+txt+" ("+txtPeriodo(sel)+")"+linhaValor(v)+"\n• Nome: "+nome+"\n• WhatsApp: "+$("agTel").value;
    if(!online){window.open(FONE_WA+"?text="+encodeURIComponent(base(val)+"\n\nEssas datas estão livres?"),"_blank","noopener");return}
    const btn=$("agBtn");btn.disabled=true;btn.textContent="Reservando…";
    try{
      const row=await preReservar(sel,nome,tel,"Pelo site"),v=row.valor!=null?row.valor:val;
      ok={codigo:row.codigo,ate:row.ate,valor:v,txtDatas:txt.charAt(0).toUpperCase()+txt.slice(1),
        wa:FONE_WA+"?text="+encodeURIComponent(base(v).replace("Vim pelo site do Sítio Pascoal.","Fiz uma pré-reserva no site do Sítio Pascoal.")+"\n• Código: "+row.codigo+"\n\nPode me mandar a chave Pix?")};
      await carregar();
    }catch(x){
      btn.disabled=false;btn.textContent="Pré-reservar estas datas";
      err.textContent=x.negocio?x.message:"Não consegui reservar agora. Tenta de novo ou chama no WhatsApp.";err.hidden=false;
      if(x.negocio&&/reservad|pacote/.test(x.message)){sel=null;carregar(true)}
    }
  };
}
function clicar(k){
  const d=parse(k);if(estado(d)!=="livre")return;ok=null;
  // dia de pacote fechado: seleciona o pacote inteiro
  const pk=pacoteDe(d);
  if(pk){
    pend=null;
    if(pk.a<hoje||!livre(pk.a,pk.b)){sel=null;render();$("agTip").textContent="O pacote "+pk.nome+" já tem dia reservado.";return}
    sel={a:pk.a,b:pk.b};render();irCaixa();return;
  }
  if(modo==="fds"&&!pend){
    if(!fs(d)){modo="outra";pend=d;sel=null;render();return}
    const w=fimDeSemana(d);
    const cp=choquePacote(w.a,w.b);
    if(cp){modo="outra";pend=d;sel=null;render();$("agTip").textContent="Esse fim de semana encosta no pacote "+cp.nome+". Escolha a saída.";return}
    if(w.a<hoje||!livre(w.a,w.b)){
      const a=w.a<hoje?hoje:w.a;
      if(livre(a,w.b)){sel={a,b:w.b}}else{modo="outra";pend=d;sel=null;$("agTip").textContent="Esse fim de semana tem dia ocupado. Escolha a entrada e a saída.";render();return}
    }else sel=w;
    pend=null;render();irCaixa();return;
  }
  if(!pend){pend=d;sel=null;render();return}
  let a=pend,b=d;if(b<a)[a,b]=[b,a];
  if(!livre(a,b)){pend=d;sel=null;render();$("agTip").textContent="Tem dia ocupado no meio. Escolha outra saída.";return}
  const cp=choquePacote(a,b);
  if(cp){pend=d;sel=null;render();$("agTip").textContent=cp.nome+" é pacote fechado ("+br(cp.a)+" a "+br(cp.b)+"). Escolha outra saída.";return}
  if((b-a)/864e5>14){pend=d;sel=null;render();$("agTip").textContent="Máximo de 15 dias. Escolha de novo.";return}
  sel={a,b};pend=null;render();irCaixa();
}
function irCaixa(){setTimeout(()=>{if(matchMedia("(min-width:901px)").matches){const n=$("agNome");if(n)n.focus()}else $("agBox").scrollIntoView({behavior:"smooth",block:"start"})},60)}
$("agMonths").addEventListener("click",e=>{const b=e.target.closest("button.d");if(b&&!b.disabled)clicar(b.dataset.k)});
$("agPrev").onclick=()=>{mes=new Date(mes.getFullYear(),mes.getMonth()-1,1);render()};
$("agNext").onclick=()=>{mes=new Date(mes.getFullYear(),mes.getMonth()+1,1);render()};
// ----- datas prontas, tabela de valores e pacotes -----
const MESL=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
function porExtenso(s){const m=d=>" de "+MESL[d.getMonth()];return s.a.getDate()+(s.a.getMonth()===s.b.getMonth()?"":m(s.a))+" a "+s.b.getDate()+m(s.b)}
function escolher(a,b){
  ok=null;pend=null;sel={a,b};mes=new Date(a.getFullYear(),a.getMonth(),1);if(mes>mesMax)mes=new Date(mesMax);
  modo=ehFds(sel)?"fds":"outra";render();
  ($(matchMedia("(min-width:901px)").matches?"agenda":"agBox")).scrollIntoView();
}
function aberto(p){return p.a>=hoje&&p.a<new Date(mesMax.getFullYear(),mesMax.getMonth()+1,1)}
function pronta(){return online&&temPrecos}
function proximas(){
  const el=$("prox");
  if(!pronta()){el.innerHTML='<p class="vazio">Não consegui carregar as datas agora. Chame no WhatsApp que a gente confirma.</p>';return}
  const l=PAC.filter(p=>aberto(p)&&livre(p.a,p.b)).map(p=>({a:p.a,b:p.b,t:"Pacote de "+p.nome}));
  const lim=add(new Date(mesMax.getFullYear(),mesMax.getMonth()+1,1),-3);let n=0;
  for(let d=add(hoje,(5-hoje.getDay()+7)%7);d<=lim&&n<4;d=add(d,7)){const s={a:d,b:add(d,2)};if(livre(s.a,s.b)&&!choquePacote(s.a,s.b)){l.push({...s,t:"Sexta a domingo"});n++}}
  l.sort((x,y)=>x.a-y.a);
  el.innerHTML=l.length?"":'<p class="vazio">Sem fim de semana livre por enquanto. Veja os outros dias no calendário.</p>';
  l.slice(0,4).forEach(s=>{const b=document.createElement("button");b.innerHTML="<span><b>"+porExtenso(s)+"</b><small>"+esc(s.t)+"</small></span><strong>"+brl(valor(s))+"</strong>";b.onclick=()=>escolher(s.a,s.b);el.append(b)});
}
function tabelas(){
  if(!temPrecos)return;
  const atual=temporada(hoje);
  document.querySelectorAll("#valores [data-t]").forEach(tr=>{
    const t=TEMP.filter(x=>x.nome===tr.dataset.t&&x.b>=hoje).sort((x,y)=>x.a-y.a)[0];if(!t)return;
    tr.querySelector('[data-f="fds"]').textContent=brl(t.fds);tr.querySelector('[data-f="dia"]').textContent=brl(t.dia);
    const th=tr.querySelector("th"),v=th.querySelector(".agora");if(v)v.remove();
    if(atual.nome===tr.dataset.t){const i=document.createElement("span");i.className="agora";i.textContent="agora";th.insertBefore(i,th.querySelector("small"))}
  });
  const min=Math.min(...TEMP.filter(t=>t.b>=hoje).map(t=>t.fds));
  if(isFinite(min))document.querySelectorAll("[data-apartir]").forEach(e=>e.textContent=brl(min));
  const ul=$("pkList");ul.innerHTML="";
  PAC.filter(aberto).forEach(p=>{
    const li=document.createElement("li"),n=Math.round((p.b-p.a)/864e5);
    li.innerHTML="<span><b>"+esc(p.nome)+"</b><small>"+porExtenso(p)+" · <span class=nq>"+n+(n===1?" noite":" noites")+"</span></small></span><strong>"+brl(p.preco)+"</strong>";
    if(online){
      if(livre(p.a,p.b)){const b=document.createElement("button");b.textContent="Escolher";b.setAttribute("aria-label","Escolher pacote de "+p.nome);b.onclick=()=>escolher(p.a,p.b);li.append(b)}
      else{const em=document.createElement("em");em.textContent="Reservado";li.append(em)}
    }
    ul.append(li);
  });
  if(!ul.children.length)ul.innerHTML="<li>Nenhum pacote aberto agora.</li>";
}
function setModo(m){modo=m;pend=null;if(m==="fds"&&sel&&!ehFds(sel))sel=null;render()}
document.querySelectorAll("#agModes button").forEach(b=>b.onclick=()=>setModo(b.dataset.m));

// o que a Vic (vic.js) usa da agenda
const fimAgenda=add(new Date(mesMax.getFullYear(),mesMax.getMonth()+1,1),-1);
const comValor=s=>({...s,v:valor(s)});
window.AGENDA={hoje,fim:fimAgenda,brl,noPix,sinal,avista,valor,livre,porExtenso,pronta,mais:add,
  mesNome:d=>MESL[d.getMonth()],umDia:d=>d.getDate()+" de "+MESL[d.getMonth()],
  ver:(a,b)=>a>=hoje&&b<=fimAgenda&&livre(a,b)&&!choquePacote(a,b)?comValor({a,b}):null,
  semana:d=>fs(d)?fimDeSemana(d):null,
  pacotes:()=>PAC.filter(aberto).map(p=>({a:p.a,b:p.b,nome:p.nome,v:p.preco,livre:livre(p.a,p.b)})),
  fds(de,ate,n){const l=[],f=ate||add(fimAgenda,-2);for(let d=add(de,(5-de.getDay()+7)%7);d<=f&&d<=add(fimAgenda,-2)&&l.length<n;d=add(d,7)){const s={a:d,b:add(d,2)};if(livre(s.a,s.b)&&!choquePacote(s.a,s.b))l.push(comValor(s))}return l},
  reservar:preReservar,recarregar:()=>carregar(true),
  feita(o){ok=o;sel=null;pend=null;carregar()}};

render();carregar(true);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&!ok)carregar()});
})();
