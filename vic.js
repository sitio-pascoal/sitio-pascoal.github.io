// Vic, assistente do Sítio Pascoal: responde dúvidas, vê datas e valores na agenda e leva até a reserva.
// As respostas são prontas. O que ela não sabe vai para o WhatsApp, sem inventar nada sobre a casa.
(function(){
const A=window.AGENDA,$=id=>document.getElementById(id);
const dlg=$("vic"),log=$("vLog"),q=$("vQ"),inp=$("vIn"),btn=$("vicOpen");
if(!A||!dlg||!dlg.showModal){if(btn)btn.hidden=true;return}
const calmo=matchMedia("(prefers-reduced-motion:reduce)").matches;
const brl=A.brl,WA="https://wa.me/5585986812394?text=";
const wa=t=>WA+encodeURIComponent("Olá! Falei com a Vic no site do Sítio Pascoal"+(nome?". Meu nome é "+nome:"")+". "+t);
let nome="",modo="",vez=0;

// ----- conversa -----
const desce=()=>{log.scrollTop=1e6};
function eu(t){const d=document.createElement("div");d.className="vm u";d.textContent=t;log.append(d);desce()}
function vic(t,itens){
  const minha=++vez,d=document.createElement("div");d.className="vm b typing";d.textContent="•••";log.append(d);q.replaceChildren();desce();
  setTimeout(()=>{d.className="vm b";d.textContent=t;if(minha===vez)botoes(itens||[]);log.scrollTop=Math.min(log.scrollHeight,d.offsetTop-log.offsetTop-10)},calmo?0:480);
}
function botoes(l){
  q.replaceChildren(...l.map(i=>{
    const e=document.createElement(i.href?"a":"button");e.textContent=i.t;if(i.c)e.className=i.c;
    if(i.href){e.href=i.href;e.target="_blank";e.rel="noopener"}else{e.type="button";e.onclick=()=>{if(!i.mudo)eu(i.t);i.f()}}
    return e;
  }));
}
const VOLTA={t:"Ver outras opções",c:"back",f:()=>menu()};
const ZAP=(t,msg)=>({t:t||"Falar no WhatsApp",c:"wide",href:wa(msg||"Tenho uma dúvida.")});
const DATAS={t:"Ver datas livres",f:()=>datas()};
function menu(t){
  modo="menu";inp.placeholder="Escreva sua dúvida ou uma data";
  vic(t||"Como posso ajudar? Toca numa opção ou escreve a data que você quer, tipo “10 a 12 de janeiro”.",[
    DATAS,{t:"Quanto custa",f:precos},{t:"Pacotes de feriado",f:()=>pacotes()},{t:"Como é a casa",f:casa},
    {t:"Pets, som e regras",f:regras},{t:"Onde fica",f:local},{t:"Como reservar e pagar",c:"wide",f:pagar},
    {t:"Falar com uma pessoa no WhatsApp",c:"back",href:wa("Tenho uma dúvida.")}]);
}

// ----- respostas com o que está na agenda -----
const semAgenda=()=>vic("Não consegui abrir a agenda agora. 😕 Me chama no WhatsApp que a gente confirma a data e o valor.",[ZAP("Perguntar no WhatsApp","Quero saber as datas livres."),VOLTA]);
const linha=s=>A.porExtenso(s)+" · "+brl(s.v);
const opData=s=>({t:linha(s),c:"wide",f:()=>proposta(s)});
function datas(de,ate,titulo){
  if(!A.pronta())return semAgenda();
  const l=A.fds(de||A.hoje,ate,4);
  if(!l.length)return vic((titulo?"Em "+titulo+" não":"Não")+" achei fim de semana livre. Você pode ver os outros dias no calendário.",[{t:"Abrir o calendário",c:"wide",f:()=>calendario(de)},...(titulo?[{t:"Ver os próximos livres",c:"wide",f:()=>datas()}]:[]),ZAP(),VOLTA]);
  vic((titulo?"Em "+titulo+", estes":"Estes")+" fins de semana estão livres, de sexta a domingo. O valor é da casa inteira. Qual fica melhor?",[...l.map(opData),{t:"Quero outros dias",f:()=>calendario(de)},{t:"Feriados",f:()=>pacotes()},VOLTA]);
}
function pacotes(so){
  if(!A.pronta())return semAgenda();
  const l=A.pacotes().filter(p=>!so||so(p));
  if(!l.length)return vic("Esse feriado ainda não está aberto na agenda. Quer que a gente veja pelo WhatsApp?",[ZAP("Perguntar no WhatsApp","Quero saber sobre um feriado."),VOLTA]);
  const livres=l.filter(p=>p.livre),oc=l.filter(p=>!p.livre).map(p=>p.nome);
  if(so&&l.length===1&&livres.length)return proposta(livres[0]);
  if(!livres.length)return vic((oc.length>1?"Esses pacotes já estão reservados":"O pacote de "+oc[0]+" já está reservado")+". 😕 Quer ver outra data?",[DATAS,{t:"Outros feriados",f:()=>pacotes()},VOLTA]);
  vic("Nos feriados a casa é alugada só no pacote inteiro."+(oc.length?" Já reservado: "+oc.join(", ")+".":"")+" Estes estão livres:",[...livres.map(p=>({t:p.nome+" · "+linha(p),c:"wide",f:()=>proposta(p)})),VOLTA]);
}
function proposta(s){
  const n=Math.round((s.b-s.a)/864e5),v=s.v;
  vic("Está livre! 🎉\n"+(s.nome?"Pacote de "+s.nome+": ":"")+A.porExtenso(s)+(n?", "+n+(n>1?" noites":" noite"):", sem pernoite")+".\n\nCasa inteira: "+brl(v)+"\nNo Pix, com 5% de desconto: "+brl(A.noPix(v))+" (sinal de 30%: "+brl(A.sinal(v))+")\nTudo de uma vez no Pix, com 15% de desconto: "+brl(A.avista(v))+"\n\nQuer segurar essa data? A pré-reserva vale por 24h.",
    [{t:"Quero reservar",c:"go",mudo:true,f:()=>{fecha();A.escolher(s.a,s.b,nome)}},{t:"Ver outra data",f:()=>datas()},{t:"Tirar dúvida no WhatsApp",href:wa("Tenho interesse em "+A.porExtenso(s)+" ("+brl(v)+").")},VOLTA]);
}
function calendario(d){fecha();A.abrir(d)}
function responderData(p){
  if(!A.pronta())return semAgenda();
  if(p.mes)return datas(p.a,p.b,p.nome);
  let {a,b}=p;
  if(p.ruim)return vic("Essa data não existe no calendário. 😅 Confere e me escreve de novo?",[DATAS,VOLTA]);
  if(a<A.hoje)return vic("Essa data já passou. Quer ver as próximas livres?",[DATAS,VOLTA]);
  if(b>A.fim)return vic("A agenda está aberta até "+A.porExtenso({a:A.fim,b:A.fim}).replace(/^.* a /,"")+" de "+A.fim.getFullYear()+". Para depois disso, fala com a gente no WhatsApp.",[ZAP("Perguntar no WhatsApp","Quero uma data mais para frente: "+A.porExtenso(p)+"."),DATAS,VOLTA]);
  const pk=A.pacotes().find(x=>x.a<=b&&x.b>=a);
  if(pk){
    if(+pk.a===+a&&+pk.b===+b&&pk.livre)return proposta(pk);
    return vic("Essa data pega o pacote de "+pk.nome+" ("+A.porExtenso(pk)+"), que é alugado só inteiro"+(pk.livre?", por "+brl(pk.v)+".":" e já está reservado. 😕"),[...(pk.livre?[{t:"Quero o pacote inteiro",c:"wide",f:()=>proposta(pk)}]:[]),DATAS,ZAP("Perguntar no WhatsApp","Quero saber sobre "+A.porExtenso(p)+"."),VOLTA]);
  }
  if((b-a)/864e5>14)return vic("Pelo site dá para reservar até 15 dias seguidos. Para ficar mais tempo, fala com a gente no WhatsApp.",[ZAP("Combinar no WhatsApp","Quero ficar mais de 15 dias: "+A.porExtenso(p)+"."),VOLTA]);
  // um dia só, sexta a domingo: oferece o fim de semana inteiro
  if(+a===+b){
    const w=A.semana(a);
    if(!A.livre(a,a))return ocupado(a);
    if(w){const c=A.ver(w.a,w.b);if(c)return proposta(c)}
    return vic("O dia "+A.umDia(a)+" está livre. 😊 "+(w?"O fim de semana inteiro não está.":"A diária é "+brl(A.valor({a,b:a}))+" pela casa inteira.")+" Até que dia você quer ficar?"+(w?"":" Me escreve, tipo “"+a.getDate()+" a "+A.mais(a,2).getDate()+" de "+A.mesNome(A.mais(a,2))+"”."),[{t:"Escolher a saída no calendário",c:"wide",mudo:true,f:()=>{fecha();A.abrir(a,true)}},DATAS,VOLTA]);
  }
  const s=A.ver(a,b);if(s)return proposta(s);
  ocupado(a);
}
function ocupado(a){
  const l=A.fds(a,null,3);
  vic("Essa data já tem reserva. 😕"+(l.length?" Os fins de semana livres mais próximos depois dela são:":""),[...l.map(opData),{t:"Abrir o calendário",f:()=>calendario(a)},ZAP(),VOLTA]);
}

// ----- respostas sobre a casa: só o que está escrito no site -----
function precos(){
  const l=[...document.querySelectorAll("#valores [data-t]")].map(r=>r.dataset.t+" ("+r.querySelector("th small").textContent+")\nSexta a domingo: "+r.querySelector('[data-f="fds"]').textContent+"\nDiária de seg. a qui.: "+r.querySelector('[data-f="dia"]').textContent);
  vic("O valor é da casa inteira e muda com a época:\n\n"+l.join("\n\n")+"\n\nNo Pix tem 5% de desconto. Pagando tudo de uma vez, o desconto é de 15%. Me diz a data que eu faço a conta certinha.",[DATAS,{t:"Pacotes de feriado",f:()=>pacotes()},VOLTA]);
}
const desconto=()=>vic("Pagando no Pix você ganha 5% de desconto. Se pagar tudo de uma vez, ganha 15%. Me diz a data que eu já mostro quanto fica.",[DATAS,ZAP("Conversar no WhatsApp","Quero falar sobre o valor."),VOLTA]);
const pagar=()=>vic("É simples:\n1. Escolhe a data e vê o valor.\n2. Faz a pré-reserva com nome e WhatsApp. Ela segura a data por 24h.\n3. Paga no Pix e ganha 5% de desconto. O sinal de 30% já confirma. Se pagar tudo de uma vez, ganha 15%.\n4. Se pagou só o sinal, acerta o restante antes da entrada.",[DATAS,ZAP(),VOLTA]);
const casa=()=>vic("A casa é só de vocês! 🏡\nPara 7 a 10 pessoas, com piscina com toboágua, deck com churrasqueira e mesa grande, varanda coberta, ar-condicionado nos quartos, cozinha completa e Wi-Fi. O pet também pode ir.",[{t:"Ver as fotos",c:"wide",mudo:true,f:()=>ir("ambientes")},DATAS,{t:"Onde fica",f:local},VOLTA]);
const regras=()=>vic("As regras são poucas:\n• De 7 a 10 pessoas.\n• Pets são bem-vindos. 🐾\n• Som e festa liberados, com som alto até meia-noite.\n• Entrada e saída com horário combinado pelo WhatsApp.",[DATAS,ZAP(),VOLTA]);
const local=()=>vic("Fica na Praia da Caponga, em Cascavel, Ceará. De carro, são uns 5 minutinhos até o mar. 🌊",[{t:"Abrir no Google Maps",c:"wide",href:"https://maps.app.goo.gl/s3MJbn8Euj82oUGo6"},DATAS,VOLTA]);
const curta=(t,...b)=>()=>vic(t,[...(b.length?b:[DATAS]),ZAP(),VOLTA]);
const fotos={t:"Ver as fotos",mudo:true,f:()=>ir("ambientes")};
const naoSei=t=>vic("Essa eu prefiro não chutar. 😊 Manda para a gente no WhatsApp que uma pessoa te responde certinho.",[ZAP("Perguntar no WhatsApp","Minha dúvida: "+t),DATAS,VOLTA]);
function pessoas(n){
  if(n>10)return vic("A casa é para 7 a 10 pessoas. Para "+n+", fala com a gente no WhatsApp antes de reservar.",[ZAP("Perguntar no WhatsApp","Somos "+n+" pessoas. Tem como?"),VOLTA]);
  if(n&&n<7)return vic("A casa é pensada para 7 a 10 pessoas e o valor é pela casa inteira, então não muda com menos gente. Com "+n+", confirma com a gente no WhatsApp antes de reservar.",[DATAS,ZAP(),VOLTA]);
  vic("A casa recebe de 7 a 10 pessoas, e o valor é pela casa inteira.",[DATAS,{t:"Quanto custa",f:precos},VOLTA]);
}

// ----- entende o que a pessoa escreveu -----
const limpa=t=>t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[º°ª]/g,"");
const MES=["janeiro","fevereiro","marco","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
const RM="(jan(?:eiro)?|fev(?:ereiro)?|mar(?:co)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?)";
const nMes=m=>MES.findIndex(x=>x.startsWith(m.slice(0,3)))+1;
function lerData(txt){
  let s=limpa(txt).replace(/\bprimeiro\b/g,"1"),m;const h=A.hoje;
  if(/\bhoje\b/.test(s))return{a:h,b:h};
  if(/\bamanha\b/.test(s)){const d=A.mais(h,1);return{a:d,b:d}}
  s=s.replace(new RegExp("\\b(\\d{1,2})\\s*(?:de\\s+|[/.-]\\s*)?"+RM+"\\b(?:\\s*(?:de\\s+|/\\s*)?(20\\d\\d))?","g"),(_,d,mm,y)=>d+"/"+nMes(mm)+(y?"/"+y:""));
  s=s.replace(/\b(\d{1,2})[.-](\d{1,2})[.-](\d{2,4})\b/g,"$1/$2/$3");
  const cria=(d,mm,y)=>{const x=new Date(y,mm-1,d);return x.getDate()===d&&x.getMonth()===mm-1?x:null};
  const ano=y=>y?(y=+y,y<100?2000+y:y):0;
  const monta=(d1,m1,y1,d2,m2,y2)=>{
    let y=y1||y2||h.getFullYear();if(y2&&!y1&&m1>m2)y=y2-1;
    let a=cria(d1,m1,y),b=cria(d2,m2,y2||y);if(!a||!b)return{ruim:true};
    if(b<a&&!y2)b=cria(d2,m2,y+1);
    if(!b)return{ruim:true};
    if(!y1&&!y2&&b<h){a=cria(d1,m1,a.getFullYear()+1);b=cria(d2,m2,b.getFullYear()+1);if(!a||!b)return{ruim:true}}
    return b<a?{a:b,b:a}:{a,b};
  };
  const LIG="(?:\\s*(?:,|e|a|ate|ao|-|–)\\s*(?:o\\s+)?(?:dias?\\s+)?";
  if(m=s.match(new RegExp("\\b(\\d{1,2})(?:/(\\d{1,2})(?:/(\\d{2,4}))?)?(?:\\s*,\\s*\\d{1,2})*(?:\\s*,)?"+LIG+"(\\d{1,2}))?\\s*(?:,|e|a|ate|ao|-|–)\\s*(?:o\\s+)?(?:dias?\\s+)?(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?\\b")))
    return monta(+m[1],+(m[2]||m[6]),ano(m[3]),+m[5],+m[6],ano(m[7]));
  if(m=s.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/))return monta(+m[1],+m[2],ano(m[3]),+m[1],+m[2],ano(m[3]));
  // só o dia, sem mês: vale o próximo
  if(m=s.match(/\bdias?\s+(\d{1,2})(?:(?:\s*,\s*\d{1,2})*\s*(?:e|a|ate|ao|-)\s*(?:o\s+)?(?:dia\s+)?(\d{1,2}))?\b/)){
    const d1=+m[1],d2=+(m[2]||m[1]);
    for(let i=0;i<4;i++){const a=cria(d1,(h.getMonth()+i)%12+1,h.getFullYear()+(h.getMonth()+i>11?1:0));if(!a||a<h)continue;let b=new Date(a.getFullYear(),a.getMonth()+(d2<d1?1:0),d2);return{a,b}}
    return{ruim:true};
  }
  if(m=s.match(new RegExp("\\b"+MES.map(x=>x).join("\\b|\\b")+"\\b"))){
    const i=MES.indexOf(m[0]),y=h.getFullYear()+(i<h.getMonth()?1:0),a=new Date(y,i,1);
    return{mes:true,a:a<h?h:a,b:new Date(y,i+1,0),nome:A.mesNome(a)};
  }
  return null;
}
const FERIADO=[[/\bnatal\b/,/natal/],[/reveillon|ano novo|\bvirada\b/,/reveillon|ano novo/],[/carnaval/,/carnaval/],[/semana santa|pascoa\b|sexta.feira santa/,/santa|pascoa/]];
const REGRAS=[
  [/desconto|promoc|mais barato|abaixa|negoci|melhor preco/,desconto],
  [/cancel|desist|remarc|reembols|devolv|estorno/,naoSei],
  [/cartao|parcel|boleto|dinheiro|credito|debito/,curta("O pagamento é no Pix: 30% de sinal para confirmar e o restante antes da entrada. No Pix tem 5% de desconto, e pagando tudo de uma vez, 15%. Para combinar outra forma, fala com a gente no WhatsApp.")],
  [/toalha|roupa de cama|lencol|travesseiro|estaciona|garagem|\bvagas?\b|gerador|televis|\btv\b|freezer|limpeza|caseiro|roupas? de|berco|mercado|farmacia|energia|voltagem|cadeirante|acessib/,naoSei],
  [/quantos quartos|quantas camas|quantos banheiros|banheiro|suite/,naoSei],
  [/\bpets?\b|cachorr|\bgatos?\b|\bcao\b|\bcaes\b|animal|animais|bicho/,curta("Pode levar sim! 🐾 Pets são bem-vindos no sítio.")],
  [/\bsom\b|festa|paredao|musica|barulho|aniversario|casamento|evento|confraterniza|churrasco com/,curta("Som e festa são liberados! 🎶 Som alto só até meia-noite. A casa recebe de 7 a 10 pessoas.")],
  [/check.?in|check.?out|que horas|horario|\bhoras?\b/,curta("O horário de entrada e saída é combinado pelo WhatsApp, junto com a reserva.")],
  [/crianca|bebe\b/,naoSei],
  [/pessoas|capacidade|convidad|adultos/,()=>pessoas(0)],
  [/como (eu )?(faco|funciona|reserv|pag|alug)|sinal|\bpix\b|pagamento|pagar|pre.?reserva/,pagar],
  [/feriado|pacote/,()=>pacotes()],
  [/quanto|valor|preco|custa|diaria|tabela|orcamento/,precos],
  [/piscina|toboagua|escorreg/,curta("Tem piscina com toboágua, bem do lado do deck. 🏊",fotos,DATAS)],
  [/churras/,curta("Tem churrasqueira no deck de madeira, com mesa grande para a turma toda. 🍖",fotos,DATAS)],
  [/wi.?fi|internet/,curta("Tem Wi-Fi na casa.")],
  [/ar.condicionado|\bar\b|climatiz/,curta("Os quartos têm ar-condicionado.",fotos,DATAS)],
  [/cozinha|geladeira|fogao|utensil/,curta("A cozinha é completa: fogão, geladeira, bebedouro e bancada com banquetas.",fotos,DATAS)],
  [/quarto|camas?\b|beliche|dormir/,curta("Os quartos têm ar-condicionado, camas de casal e de solteiro, beliche, cortinas e guarda-roupa.",fotos,DATAS)],
  [/onde|endereco|localiz|\bfica\b|praia|distancia|longe|perto|\bmar\b|mapa|como chego|caponga/,local],
  [/fotos?\b|imagens|video/,()=>vic("Tem foto de cada canto da casa aqui no site. 📷",[{...fotos,c:"wide"},DATAS,VOLTA])],
  [/fim de semana|final de semana|\bfds\b|data|livre|disponi|agenda|vago|reserv|alug|\bsexta|\bsabado|\bdomingo/,()=>datas()],
  [/regra|permitid|proibid/,regras],
  [/\bcasa\b|sitio|o que tem|estrutura|lazer/,casa],
  [/whats|atendente|humano|telefone|numero|falar com|contato/,()=>vic("Claro! É só tocar aqui embaixo.",[ZAP(),VOLTA])],
  [/obrigad|valeu|tchau|ate mais/,()=>vic("Eu que agradeço! 😊 Quando quiser, é só me chamar.",[DATAS,VOLTA])],
  [/^(oi+|ola|opa|e ai|bom dia|boa tarde|boa noite|tudo bem|hey)\b/,()=>menu("Oi! 😊 Como posso ajudar? Toca numa opção ou me escreve a data que você quer.")]
];
// devolve a resposta certa para o texto, ou null
function entende(t){
  const s=limpa(t),f=FERIADO.find(x=>x[0].test(s));
  if(/sao jose|corpus christi/.test(s))return()=>vic("São José e Corpus Christi não têm pacote: seguem o valor da média temporada. Me escreve os dias que eu faço a conta.",[DATAS,VOLTA]);
  if(f)return()=>pacotes(p=>f[1].test(limpa(p.nome)));
  const d=lerData(t);if(d)return()=>responderData(d);
  const n=s.match(/\b(\d{1,3})\s*(?:pessoas|adultos|convidad|amigos)|\bsomos\s+(?:em\s+)?(\d{1,3})\b/);
  if(n)return()=>pessoas(+(n[1]||n[2]));
  if(/quant[ao]s (pessoas|cabem)|\bcabem?\b|capacidade/.test(s))return()=>pessoas(0);
  const r=REGRAS.find(x=>x[0].test(s));return r?()=>r[1](t):null;
}
$("vF").addEventListener("submit",e=>{
  e.preventDefault();const t=inp.value.trim();if(!t)return;inp.value="";eu(t);
  const r=entende(t);
  if(modo==="nome"){
    // quem já chega perguntando recebe a resposta, sem precisar dizer o nome
    if(!r&&!/[?\d]/.test(t)&&t.split(/\s+/).length<=6){
      nome=t.replace(/^(oi|ol[aá])[,!\s]+/i,"").replace(/^(meu nome [eé]|me chamo|eu sou|sou|[eé])\s+(o\s+|a\s+)?/i,"").replace(/[.!,]+$/,"").slice(0,60);
      return menu("Prazer, "+nome.split(" ")[0]+"! 😊 Como posso ajudar? Toca numa opção ou escreve a data que você quer, tipo “10 a 12 de janeiro”.");
    }
    if(r&&/^(oi+|ol[aá]|opa|bom dia|boa tarde|boa noite)[!.\s]*$/i.test(t))return vic("Oi! 😊 Como posso te chamar?",[{t:"Prefiro não dizer",c:"back",mudo:true,f:()=>menu()}]);
    modo="menu";inp.placeholder="Escreva sua dúvida ou uma data";
  }
  r?r():naoSei(t);
});

// ----- abrir, fechar e levar até a parte do site -----
function abre(){
  dlg.showModal();document.documentElement.classList.add("vic-on");btn.classList.add("hide","notip");
  if(log.children.length)return desce();
  modo="nome";inp.placeholder="Seu nome ou sua dúvida";
  vic("Oi! Que bom ter você aqui. 😊 Eu sou a Vic, assistente virtual do Sítio Pascoal. Como posso te chamar?",[{t:"Prefiro não dizer",c:"back",mudo:true,f:()=>menu()}]);
  if(matchMedia("(hover:hover)").matches)inp.focus();else $("vicX").focus();
}
function fecha(){dlg.close()}
function ir(id){fecha();document.getElementById(id).scrollIntoView()}
dlg.addEventListener("close",()=>{document.documentElement.classList.remove("vic-on");btn.classList.remove("hide")});
dlg.addEventListener("click",e=>{if(e.target===dlg)fecha()});
$("vicX").onclick=fecha;btn.onclick=abre;
document.querySelectorAll("[data-vic]").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();abre()}));
setTimeout(()=>btn.classList.add("notip"),9000);
// no celular, a Vic sai da frente enquanto a pessoa preenche a reserva
new IntersectionObserver(es=>btn.classList.toggle("longe",es[0].isIntersecting),{rootMargin:"-45% 0px -10% 0px"}).observe($("agBox"));
window.VIC={entende,lerData};
})();
