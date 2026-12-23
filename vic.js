// Vic, assistente do Sítio Pascoal: conversa numa página só dela, tira dúvidas, mostra o calendário, diz o valor no final e manda o pedido pronto para o WhatsApp.
// As respostas são prontas. O que ela não sabe vira uma pergunta anotada, que segue junto com o pedido, sem inventar nada sobre a casa.
(function(){
const A=window.AGENDA,$=id=>document.getElementById(id);
const tela=$("vic"),log=$("vLog"),q=$("vQ"),inp=$("vIn"),cal=$("vCal"),guarda=cal&&cal.parentNode;
if(!A||!tela)return;
const calmo=matchMedia("(prefers-reduced-motion:reduce)").matches;
const brl=A.brl,WA="https://wa.me/5585986812394?text=";
const wa=t=>WA+encodeURIComponent("Olá! Falei com a Vic no site do Sítio Pascoal"+(nome?". Meu nome é "+nome:"")+". "+t);
let nome="",modo="",vez=0;
// a reserva que está sendo montada
let datasR=null,pess=0,perguntas=[],ativa=false,pausa=false,enviando=false,entrada=null,feita=null;
// data escolhida na página, esperando a pessoa dizer o nome; quer = veio para reservar
// pulou = preferiu ver os dias antes de dar os dados; eles são pedidos no fim
let pendente=null,quer=false,pulou=false;

// ----- conversa -----
const desce=()=>{log.scrollTop=1e6};
function eu(t){const d=document.createElement("div");d.className="vm u";d.textContent=t;log.append(d);desce()}
// cartao é o calendário, que aparece logo abaixo da fala
function vic(t,itens,cartao){
  // dúvida no meio da reserva: responde e oferece voltar de onde parou
  if(itens&&!itens.includes(CONT)&&(pausa||ativa&&modo==="menu"))itens=[CONT,...(itens||[]).filter(i=>i!==DATAS&&(i.c!=="go"||i.href))];
  // já tem dias marcados no calendário: deixa o caminho da reserva sempre à mão
  else if(itens&&!cartao&&!ativa&&A.marcada())itens=[{...SEGUE,t:"Continuar com "+dt(A.marcada())},...itens.filter(i=>i.c!=="go"||i.href)];
  const minha=++vez,d=document.createElement("div");d.className="vm b typing";d.textContent="•••";log.append(d);q.replaceChildren();desce();
  setTimeout(()=>{
    d.className="vm b";d.textContent=t.replace(/R\$ /g,"R$\u00a0");
    if(minha===vez){if(cartao)d.after(cartao);botoes(itens||[])}
    log.scrollTop=Math.min(log.scrollHeight,d.offsetTop-log.offsetTop-10);
  },calmo?0:480);
}
function botoes(l){
  q.className="vs-q"+(l.col?" c"+l.col:"");
  q.replaceChildren(...l.map(i=>{
    const e=document.createElement(i.href?"a":"button");e.textContent=i.t;if(i.c)e.className=i.c;
    if(i.s){const x=document.createElement("small");x.textContent=i.s;e.append(x)}
    if(i.href){e.href=i.href;e.target="_blank";e.rel="noopener"}else{e.type="button";e.onclick=()=>{if(!i.mudo)eu(i.t);i.f()}}
    return e;
  }));
}
function espera(m,dica){
  modo=m;inp.placeholder=dica;
  // teclado certo no celular e preenchimento automático dos dados
  const k={nome:["text","name"],f_nome:["text","name"],f_tel:["tel","tel"],f_mail:["email","email"],f_pess:["numeric","off"]}[m]||["text","off"];
  inp.inputMode=k[0];inp.autocomplete=k[1];inp.name=k[1]==="off"?"":k[1];
  if(m==="datas"||m==="proposta"||m==="saida")etapa(1);else if(m==="f_forma"||m==="f_pag")etapa(3);else if(m.startsWith("f_")||m==="corrige")etapa(ativa?2:0);
}
// mostra em que parte da reserva a pessoa está; -1 esconde
function etapa(n){const p=$("vPassos");p.hidden=n<0;[...p.children].forEach((l,i)=>{l.className=i<n?"feito":"";if(i===n)l.setAttribute("aria-current","step");else l.removeAttribute("aria-current")})}

const VOLTA={t:"Ver outras opções",c:"back",f:()=>menu()};
const ZAP=(t,msg)=>({t:t||"Falar no WhatsApp",c:"wide",href:wa(msg||"Tenho uma dúvida.")});
// dúvida que a Vic não sabe: quem responde é o Paulo Victor, no WhatsApp do site
const PAULO=t=>({t:"Perguntar ao Paulo Victor",c:"wide",href:WA+encodeURIComponent("Olá, Paulo Victor! Falei com a Vic no site do Sítio Pascoal"+(nome?". Meu nome é "+nome:"")+". "+(t?"Minha dúvida: "+t:"Quero falar com você."))});
const DATAS={t:"Ver datas livres",f:()=>datas()};
const CONT={t:"Continuar a reserva",c:"go",f:()=>pendente||!ativa?seguir():ficha(A.marcada()||datasR)};
const DUVIDA={t:"Tenho uma dúvida",c:"back",f:()=>menu("Pode perguntar! Toca numa opção ou escreve sua dúvida.")};
const FERIADOS={t:"Feriados",f:()=>pacotes()};
const RESERVAR={t:"Quero reservar",c:"go",f:()=>{quer=true;seguir()}};
function menu(t){
  espera("menu","Escreva sua dúvida ou uma data");
  vic(t||"Como posso ajudar? Toca numa opção ou escreve a sua dúvida.",[
    ...(feita?[{t:"Enviar no WhatsApp",c:"go",href:feita}]:[]),
    (ativa&&datasR)||pendente?CONT:{...RESERVAR,t:feita?"Fazer outra reserva":"Quero reservar",c:feita?"wide":"go"},
    DATAS,{t:"Quanto custa",f:precos},{t:"Pacotes de feriado",f:()=>pacotes()},{t:"Como é a casa",f:casa},{t:"Quartos",f:quartos},
    {t:"Piscina e churrasco",f:lazer},{t:"Pets, som e regras",f:regras},{t:"Onde fica",f:local},{t:"Chave e horários",f:chave},{t:"Como pagar",f:pagar}]);
}

// ----- datas e valores que estão na agenda -----
const semAgenda=()=>vic("Não consegui abrir a agenda agora. 😕 Me chama no WhatsApp que a gente confirma a data e o valor.",[ZAP("Perguntar no WhatsApp","Quero saber as datas livres."),VOLTA]);
// "8 a 10 de janeiro", ou só "8 de janeiro" quando é um dia
const dt=s=>+s.a===+s.b?A.umDia(s.a):A.porExtenso(s);
const nDias=s=>Math.round((s.b-s.a)/864e5)+1;
const noites=s=>{const n=nDias(s)-1;return n?n+(n>1?" noites":" noite"):"sem pernoite"};
// nos botões vai só a data: o valor a Vic diz no final, com tudo respondido
const opData=s=>({t:dt(s),c:"wide",f:()=>proposta(s)});
const OUTROS={t:"Escolher no calendário",c:"wide",f:()=>pedeData()};
const SEGUE={t:"Continuar com estes dias",c:"go",f:()=>{const m=A.marcada();m?ficha(m):vic("Falta marcar o dia da saída no calendário. 😊",[DUVIDA],cal)}};
// o calendário avisa aqui quando a escolha muda
function marcou(m){
  if(enviando)return;
  if(m)espera("proposta","Escreva sim, outra data ou dúvida");else espera("datas","Ou escreva: 10 a 12 de janeiro");
  botoes(m?[segue(m),DUVIDA]:[FERIADOS,{...DUVIDA,c:""}]);
}
const segue=m=>({...SEGUE,t:"Continuar com "+nDias(m)+(nDias(m)>1?" dias":" dia")});
function pedeData(pre){
  if(!A.pronta())return semAgenda();
  pendente=null;espera("datas","Ou escreva: 10 a 12 de janeiro");A.marcar(null);
  vic((pre||"")+"Quais dias você quer? Marca a entrada e a saída no calendário, ou me escreve, tipo: 10 a 12 de janeiro.",[FERIADOS,{...DUVIDA,c:""}],cal);
}
function datas(de,ate,titulo){
  if(!A.pronta())return semAgenda();
  if(!pausa)espera("datas","Ou escreva: 10 a 12 de janeiro");
  const l=A.fds(de||A.hoje,ate,4);
  if(!l.length)return vic((titulo?"Em "+titulo+" não":"Não")+" achei fim de semana livre. Se quiser dias de semana, olha no calendário.",[...(titulo?[{t:"Ver os próximos livres",c:"wide",f:()=>datas()}]:[]),OUTROS,VOLTA]);
  vic((titulo?"Em "+titulo+", estes":"Estes")+" fins de semana estão livres, de sexta a domingo. Escolhe um, ou marca outros dias no calendário.",[...l.map(opData),OUTROS,{...FERIADOS,c:"wide"},VOLTA]);
}
function pacotes(so){
  if(!A.pronta())return semAgenda();
  const l=A.pacotes().filter(p=>!so||so(p));
  if(!l.length)return vic("Esse feriado ainda não está aberto na agenda. Quer ver outra data?",[DATAS,{t:"Outros feriados",f:()=>pacotes()},VOLTA]);
  const livres=l.filter(p=>p.livre),oc=l.filter(p=>!p.livre).map(p=>p.nome);
  if(so&&l.length===1&&livres.length)return proposta(livres[0]);
  if(!livres.length)return vic((oc.length>1?"Esses pacotes já estão reservados":"O pacote de "+oc[0]+" já está reservado")+". 😕 Quer ver outra data?",[DATAS,{t:"Outros feriados",f:()=>pacotes()},VOLTA]);
  vic("Nos feriados a casa é alugada só no pacote inteiro."+(oc.length?" Já reservado: "+oc.join(", ")+".":"")+" Estes estão livres. Qual você quer?",[...livres.map(p=>({t:p.nome+" · "+dt(p),c:"wide",f:()=>proposta(p)})),VOLTA]);
}
// caminho da reserva: nome e dias primeiro, depois a chave, as pessoas e o contato; o valor vem no final
function seguir(pre){
  if(!quer&&!pendente)return menu((pre||"")+"Como posso ajudar? Toca numa opção ou escreve a sua dúvida.");
  const k=!ativa&&!pulou&&!PERG.nome.tem()&&"nome";
  if(k)return pergunta(k,pre);
  const m=pendente||A.marcada();return m?proposta(m,pre):pedeData(pre);
}
// o cartão, parcela por parcela
const VEZES=A.VEZES,tresx=v=>"até "+VEZES+"x de "+A.parcela(v,VEZES)+" sem juros";
const lista=v=>[...Array(VEZES)].map((_,i)=>"• "+(i+1)+"x de "+A.parcela(v,i+1)+(i?" sem juros":"")).join("\n");
const CARTAO="em até "+A.MAXV+"x, sem juros até "+VEZES+"x";
const contas=v=>"Valor da casa: "+brl(v)+"\nNo Pix, com 15% de desconto: "+brl(A.avista(v))+"\nNo cartão de crédito: "+tresx(v);
// tudo respondido: só falta escolher como pagar
const noFim=()=>ativa&&datasR&&nome&&mail&&tel&&pess&&hora&&PERG.dch.tem();
function proposta(s,pre){
  pausa=false;pendente=null;forma=pag="";espera("proposta","Escreva sim, outra data ou dúvida");A.marcar(s);
  vic((pre||"")+"Está livre! 🎉\n"+(s.nome?"Pacote de "+s.nome+": ":"")+dt(s)+", "+periodo(s)+".\n\nÉ esse período mesmo?"+(s.nome?" Se preferir outra data, marca no calendário.":" Para ficar mais ou menos dias, toca na quantidade embaixo do calendário."),[segue(s),DUVIDA],cal);
}
function responderData(p){
  if(!A.pronta())return semAgenda();
  if(p.mes)return datas(p.a,p.b,p.nome);
  const {a,b}=p;
  if(p.ruim)return vic("Essa data não existe no calendário. 😅 Confere e me escreve de novo?",[DATAS,VOLTA]);
  if(a<A.hoje)return vic("Essa data já passou. Quer ver as próximas livres?",[DATAS,VOLTA]);
  if(b>A.fim)return vic("A agenda está aberta até "+A.umDia(A.fim)+" de "+A.fim.getFullYear()+". Para depois disso, fala com a gente no WhatsApp.",[ZAP("Perguntar no WhatsApp","Quero uma data mais para frente: "+dt(p)+"."),DATAS,VOLTA]);
  const pk=A.pacotes().find(x=>x.a<=b&&x.b>=a);
  if(pk){
    if(+pk.a===+a&&+pk.b===+b&&pk.livre)return proposta(pk);
    return vic("Essa data pega o pacote de "+pk.nome+" ("+dt(pk)+"), que é alugado só inteiro"+(pk.livre?". Quer reservar o pacote?":" e já está reservado. 😕"),[...(pk.livre?[{t:"Ver o pacote inteiro",c:"wide",f:()=>proposta(pk)}]:[]),DATAS,OUTROS,VOLTA]);
  }
  if(nDias(p)>31)return vic("Pelo site dá para reservar até 31 dias seguidos. Para ficar mais tempo, fala com a gente no WhatsApp.",[ZAP("Combinar no WhatsApp","Quero ficar mais de 31 dias: "+dt(p)+"."),OUTROS,VOLTA]);
  // um dia só: de sexta a domingo oferece o fim de semana inteiro; nos outros, pergunta a saída
  if(+a===+b){
    if(!A.livre(a,a))return ocupado(a);
    const w=A.semana(a),c=w&&A.ver(w.a,w.b);
    return c?proposta(c):pedeSaida(a,w);
  }
  const s=A.ver(a,b);if(s)return proposta(s);
  ocupado(a);
}
function pedeSaida(a,w){
  entrada=a;espera("saida","Ou escreva: até dia "+A.mais(a,2).getDate());A.marcar({a});
  vic("O dia "+A.umDia(a)+" está livre. 😊 "+(w?"O fim de semana inteiro não está. ":"")+"Já marquei como entrada. Agora toca no dia da saída, ou escolhe quantos dias embaixo do calendário.",[FERIADOS,{...DUVIDA,c:""}],cal);
}
function ocupado(a){
  if(!pausa)espera("datas","Ou escreva: 10 a 12 de janeiro");
  const l=A.fds(a,null,3);
  vic("Essa data já tem reserva. 😕"+(l.length?" Os fins de semana livres mais próximos depois dela são:":""),[...l.map(opData),OUTROS,VOLTA]);
}

// ----- os dados da reserva: uma pergunta de cada vez, e no fim o valor com tudo para conferir -----
const foneBonito=d=>"("+d.slice(0,2)+") "+d.slice(2,-4)+"-"+d.slice(-4);
const primeiro=()=>nome?nome.split(" ")[0]:"";
const DIAS=["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
const data=d=>String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0");
const periodo=s=>nDias(s)+(nDias(s)>1?" dias, ":" dia, ")+noites(s);
let tel="",mail="",hora="",forma="",pag="";
const MUDAR={t:"Mudar os dias",f:()=>proposta(A.marcada()||datasR)};
// a chave é entregue no dia da entrada ou na véspera, se a casa estiver livre: dch = "0" ou "1" dia antes
let dch="";
const vespera=()=>{const d=A.mais(datasR.a,-1);return d>=A.hoje&&A.livre(d,d)};
const diaChave=()=>A.mais(datasR.a,-dch);
const diaTxt=d=>DIAS[d.getDay()]+" "+data(d);
const noDia=d=>(d.getDay()%6?"na ":"no ")+diaTxt(d),maiu=t=>t.charAt(0).toUpperCase()+t.slice(1);
const HORAS=["08:00","10:00","12:00","14:00","16:00","18:00"];
const PERG={
  nome:{tem:()=>nome.length>1,dica:"Escreva seu nome",t:()=>"Qual é o seu nome?"},
  dch:{tem:()=>{if(!vespera())dch="0";return dch!==""},dica:"Ou escreva o dia",t:()=>"Qual dia você quer pegar a chave do sítio?",
    b:()=>[{t:maiu(diaTxt(datasR.a)),s:"No dia da entrada",c:"quad",f:()=>guardaDado("dch","0")},{t:maiu(diaTxt(A.mais(datasR.a,-1))),s:"Um dia antes",c:"quad",f:()=>guardaDado("dch","1")}]},
  hora:{tem:()=>hora,dica:"Ou escreva outra hora: 15:30",t:()=>"Que horas você quer pegar a chave, "+noDia(diaChave())+"? A gente confirma o horário no WhatsApp.",col:3,
    b:()=>HORAS.filter(h=>+diaChave()!==+A.hoje||+h.slice(0,2)>new Date().getHours()).map(h=>({t:h,f:()=>guardaDado("hora",h)}))},
  pess:{tem:()=>pess,dica:"Ou escreva quantas pessoas",t:()=>"Quantas pessoas vão?",col:5,b:()=>[...Array(10)].map((_,i)=>({t:String(i+1),f:()=>guardaDado("pess",i+1)}))},
  mail:{tem:()=>mail,dica:"voce@exemplo.com",t:()=>"Qual é o seu e-mail?"},
  tel:{tem:()=>tel,dica:"(85) 9 0000-0000",t:()=>"Qual é o seu telefone com WhatsApp e DDD?"},
  // o valor só aparece aqui, depois de tudo respondido; escolheu como pagar, vai para o WhatsApp
  forma:{tem:()=>forma,dica:"Escreva Pix ou cartão",t:()=>{const s=datasR,v=s.v;return "Tudo certo, "+primeiro()+"! O valor da sua reserva é "+brl(v)+", pela casa inteira.\n\n"+(s.nome?"Pacote: "+s.nome+"\n":"")+"Dias: "+dt(s)+" ("+periodo(s)+")\nChave: "+diaTxt(diaChave())+", "+hora+"\nPessoas: "+pess+"\nE-mail: "+mail+"\nTelefone: "+foneBonito(tel)+"\n\nComo você quer pagar? No Pix tem 15% de desconto."},
    b:()=>[{t:"Pix",s:brl(A.avista(datasR.v))+"\n15% de desconto",c:"quad go2",f:()=>guardaDado("pag","tudo")},{t:"Cartão de crédito",s:"Em até "+A.MAXV+"x\nAté "+VEZES+"x sem juros",c:"quad",f:()=>guardaDado("forma","cartao","")},{...MUDAR,c:""},{t:"Corrigir um dado",f:corrige}]},
  pag:{tem:()=>pag,dica:"Ou escreva: 3x",col:3,
    t:()=>"No cartão, o total é "+brl(datasR.v)+". Em quantas vezes você quer pagar?\n\nAté "+VEZES+"x é sem juros. De "+(VEZES+1)+"x a "+A.MAXV+"x tem juros"+(A.parcela(1,VEZES+1)?".":", e a gente confirma o valor da parcela no WhatsApp."),
    b:()=>{const v=datasR.v;return[...[...Array(A.MAXV)].map((_,i)=>({t:(i+1)+"x",s:[A.parcela(v,i+1),i<VEZES?"sem juros":"com juros"].filter(Boolean).join("\n"),c:"quad",f:()=>guardaDado("pag","c"+(i+1))})),{t:"Mudar para o Pix",s:"15% de desconto: "+brl(A.avista(v)),c:"wide",f:()=>guardaDado("pag","tudo")}]}}
};
const DADO={nome:v=>{nome=v},tel:v=>{tel=v},mail:v=>{mail=v},pess:v=>{pess=v},hora:v=>{hora=v},dch:v=>{dch=v},forma:v=>{forma=v;pag=""},pag:v=>{pag=v;forma=v[0]==="c"?"cartao":"pix"}};
// "Anotado!" fica de fora quando a própria pergunta já responde (texto vazio)
function guardaDado(k,v,pre){DADO[k](v);(ativa?proxima:seguir)(pre==null?"Anotado! ":pre);return true}
// o pagamento escolhido, linha por linha: vale para o resumo e para o WhatsApp
function linhasPag(p,v){
  if(p[0]==="c"){const n=+p[1],x=A.parcela(v,n);return["Pagamento: cartão de crédito","Parcelas: "+n+"x"+(x?" de "+x:"")+(n>VEZES?" com juros":n>1?" sem juros":""),...(n>VEZES?(x?[]:["Valor da parcela: a confirmar"]):["Total no cartão: "+brl(v)])]}
  if(p==="tudo")return["Pagamento: Pix, tudo de uma vez","Desconto de 15%: "+brl(v-A.avista(v)),"Total no Pix: "+brl(A.avista(v))];
  return["Pagamento: Pix, com sinal","Desconto de 5%: "+brl(v-A.noPix(v)),"Total no Pix: "+brl(A.noPix(v)),"Sinal agora (30%): "+brl(A.sinal(v)),"Restante antes da entrada: "+brl(A.noPix(v)-A.sinal(v))];
}
const pagCurto=(p,v)=>p[0]==="c"?"no cartão em "+p[1]+"x"+(+p[1]>VEZES?" com juros":" de "+A.parcela(v,+p[1])):p==="tudo"?"tudo de uma vez no Pix":"o sinal no Pix";
const DEPOIS={t:"Responder depois",c:"back",f:()=>{pulou=true;seguir("Sem problema! ")}};
function pergunta(k,pre){
  const p=PERG[k],l=p.b?p.b():[];if(!ativa)l.push({...DEPOIS,c:""},{...DUVIDA,c:""});else l.push(DUVIDA);l.col=p.col;
  pausa=false;espera("f_"+k,p.dica);vic((pre||"")+p.t(),l);return true;
}
// a primeira pergunta que ainda falta; com tudo respondido, segura a data e abre o WhatsApp
function proxima(pre){const k=Object.keys(PERG).find(k=>!PERG[k].tem());return k?pergunta(k,pre):envia()}
function ficha(s,pre){
  const comeca=!ativa;datasR=s;ativa=true;pausa=false;pendente=null;pag="";
  proxima(pre||(comeca?"Combinado, "+(primeiro()?primeiro()+": ":"")+dt(s)+", "+periodo(s)+". Está anotado!\n\n":""));
}
const ENVIAR={t:"Enviar para o WhatsApp",c:"go",f:()=>envia()};
function corrige(){
  espera("corrige","Toque no que quer corrigir");
  vic("Sem problema! O que você quer corrigir?",[...[["nome","Nome"],["mail","E-mail"],["tel","Telefone"],["pess","Pessoas"],...(vespera()?[["dch","Dia da chave"]]:[]),["hora","Hora da chave"]].map(([k,t])=>({t,f:()=>pergunta(k)})),{t:"Está tudo certo",c:"go",f:()=>proxima()}]);
  return true;
}
function desiste(){etapa(-1);ativa=quer=pulou=false;pendente=null;datasR=null;A.marcar(null);menu("Sem problema! Não reservei nada. Se quiser ver outra data ou tirar uma dúvida, estou aqui. 😊")}
// o resumo que vai para o WhatsApp
function pedido(s,f,r,v){
  const dia=d=>DIAS[d.getDay()]+" "+data(d)+"/"+d.getFullYear();
  const l=["*Reserva Sítio Pascoal*","Código: "+r.codigo,"",
    "Nome: "+f.nome,"E-mail: "+f.mail,"Telefone: "+foneBonito(f.tel),"",
    ...(s.nome?["Pacote: "+s.nome]:[]),"Entrada: "+dia(s.a),"Saída: "+dia(s.b),"Total: "+periodo(s),"Pessoas: "+f.pess,"Pegar a chave: "+f.dia+", "+f.hora,"",
    "*Valor da casa: "+brl(v)+"*"];
  l.push(...linhasPag(f.pag,v));
  if(perguntas.length)l.push("","Dúvidas: "+perguntas.join(" / "));
  l.push("",f.pag[0]==="c"?"Como faço para pagar no cartão?":"Pode me mandar a chave Pix?");
  return WA+encodeURIComponent(l.join("\n"));
}
async function envia(){
  if(enviando||!datasR)return;
  const s=datasR,f={nome,tel,mail,pess,hora,pag,dia:diaTxt(diaChave()),no:noDia(diaChave())};enviando=true;vic("Só um instante, estou segurando a sua data…",[]);
  let depois;
  try{
    const obs=("Pela Vic · "+f.pess+(f.pess>1?" pessoas":" pessoa")+" · chave "+f.dia+" às "+f.hora+" · "+f.mail+" · vai pagar "+pagCurto(f.pag,s.v)+(perguntas.length?" · Perguntas: "+perguntas.join(" / "):"")).slice(0,500);
    const r=await A.reservar(s,f.nome,f.tel,obs),v=r.valor!=null?r.valor:s.v;
    feita=pedido(s,f,r,v);A.feita();ativa=false;datasR=null;perguntas=[];pess=0;hora=dch=forma=pag="";pulou=false;guarda.append(cal);espera("menu","Escreva sua dúvida ou uma data");etapa(4);
    // o navegador pode não deixar abrir sozinho; o botão verde faz o mesmo
    const j=window.open(feita,"_blank");if(j)j.opener=null;
    depois=()=>vic("Prontinho, "+primeiro()+"! 🎉 Sua data está segura até "+r.ate+".\nCódigo: "+r.codigo+"\n\nA mensagem com seus dados, os dias, os valores e o horário da chave já está pronta. "+(j?"Se o WhatsApp não abriu, toca no botão abaixo.":"Toca no botão abaixo para abrir o WhatsApp.")+" Lá é só apertar em enviar, e a gente te passa "+(f.pag[0]==="c"?"como pagar "+pagCurto(f.pag,v):"a chave Pix de "+brl(f.pag==="tudo"?A.avista(v):A.sinal(v)))+".",[{t:"Enviar no WhatsApp",c:"go",href:feita},VOLTA]);
  }catch(x){
    const m=x.message;
    if(!x.negocio)depois=()=>vic("Não consegui enviar agora. 😕 Pode ser a internet. Seus dados estão guardados, é só tentar de novo.",[{...ENVIAR,t:"Tentar de novo"},ZAP("Pedir direto no WhatsApp","Quero reservar "+dt(s)+", para "+f.pess+(f.pess>1?" pessoas":" pessoa")+". Quero pegar a chave "+f.no+", às "+f.hora+". Meu WhatsApp é "+foneBonito(f.tel)+" e meu e-mail é "+f.mail+". Vou pagar "+pagCurto(f.pag,s.v)+"."),MUDAR,{...DUVIDA,c:""}]);
    else if(/pré-reservas em aberto/.test(m))depois=()=>vic("Você já tem pré-reservas esperando pagamento com esse WhatsApp. Confirma uma delas com a gente antes de fazer outra.",[ZAP("Falar no WhatsApp","Já tenho pré-reservas em aberto e quero confirmar."),VOLTA]);
    else if(/WhatsApp com DDD/.test(m))depois=()=>{tel="";pergunta("tel","Esse número não passou. ")};
    else if(/Informe seu nome/.test(m))depois=()=>{nome="";pergunta("nome","Esse nome não passou. ")};
    else{ativa=false;datasR=null;await A.recarregar();depois=()=>pedeData(m+(/[.!]$/.test(m)?"":".")+" Seus dados eu já guardei. ")}
  }finally{enviando=false}
  depois();
}

// ----- respostas sobre a casa: só o que o dono confirmou -----
function precos(){
  if(noFim())return vic("Para "+dt(datasR)+":\n\n"+contas(datasR.v)+"\n\nÉ o valor da casa toda, e não por pessoa.",[VOLTA]);
  vic("O valor é da casa inteira, e não por pessoa. Ele depende dos dias e da época do ano. É rapidinho: você me diz os dias, responde umas perguntas e no final eu te mostro o valor certinho. No Pix tem 15% de desconto, e no cartão dá para dividir "+CARTAO+".",[RESERVAR,DATAS,VOLTA]);
}
const curta=(t,...b)=>()=>vic(t,[...(b.length?b:[DATAS]),VOLTA]);
const fotos={t:"Ver as fotos",mudo:true,f:()=>verFotos(0)};
const desconto=curta("Tem sim! 😊\n• Pagando tudo de uma vez no Pix: 15% de desconto.\n• Pagando só o sinal no Pix: 5% de desconto.\n\nNo cartão de crédito é o valor normal, "+CARTAO+".",RESERVAR,DATAS);
const pagar=curta("Você escolhe como pagar:\n\n• Pix, tudo de uma vez: 15% de desconto.\n• Pix, só o sinal: 30% agora para confirmar e o restante antes da entrada. O total sai com 5% de desconto.\n• Cartão de crédito: valor normal, "+CARTAO+".\n\nPara reservar:\n1. Me diz seu nome, os dias, quando quer pegar a chave e seu contato.\n2. Eu mostro o valor e você escolhe Pix ou cartão.\n3. Eu seguro a data por 24h e deixo a mensagem pronta no WhatsApp.\n4. Você envia, recebe a chave Pix ou as instruções do cartão e paga. Pronto, está confirmado!",RESERVAR);
const chave=curta("Durante a reserva eu te pergunto o dia e a hora que você quer pegar a chave do sítio. Isso vai junto com o seu pedido, e a gente confirma no WhatsApp.\n\nO horário da saída também é combinado por lá. 🔑",RESERVAR,DATAS);
const casa=()=>vic("A casa é só de vocês! 🏡 Ninguém mais divide o espaço.\n\n• Para 7 a 10 pessoas\n• Piscina com toboágua\n• Deck de madeira lá no alto, com churrasqueira e mesa grande\n• Varanda grande coberta\n• 3 quartos com ar-condicionado, 2 camas em cada um\n• Sala de pé-direito alto\n• Cozinha completa\n• Wi-Fi\n• Vaga para 7 carros\n• Terreno murado\n• O pet pode ir junto\n\nFica a uns 5 minutinhos de carro da praia.",[{...fotos,c:"wide"},{t:"Quartos",f:quartos},{t:"Piscina e churrasco",f:lazer},DATAS,{t:"Onde fica",f:local},VOLTA]);
const quartos=curta("São 3 quartos, com 2 camas em cada um. 🛏️ Todos com ar-condicionado.\n\nTem cama de casal, de solteiro e beliche, além de cortinas e guarda-roupa. A casa recebe de 7 a 10 pessoas.",fotos,DATAS);
const carros=curta("O sítio tem vaga para 7 carros. 🚗 E o terreno é murado.");
const cozinha=curta("A cozinha é completa: fogão, geladeira, bebedouro e bancada com banquetas. Ela fica junto da sala.",fotos,DATAS);
const lazer=curta("Tem piscina com toboágua, bem do lado do deck. 🏊\nNo deck de madeira, lá no alto, ficam a churrasqueira e uma mesa grande para a turma toda. 🍖 E ainda tem a varanda coberta.",fotos,DATAS);
const regras=curta("As regras são poucas:\n\n• A casa recebe de 7 a 10 pessoas.\n• Pets são bem-vindos. 🐾\n• Som e festa são liberados, com som alto só até meia-noite. 🎶\n• Nos feriados, a casa é alugada só no pacote inteiro.\n• O horário de entrada e de saída é combinado pelo WhatsApp.");
const local=()=>vic("Fica na Praia da Caponga, em Cascavel, Ceará. De carro, são uns 5 minutinhos até o mar. 🌊\n\nNo mapa você vê o caminho saindo de onde estiver.",[{t:"Abrir no Google Maps",c:"wide",href:"https://maps.app.goo.gl/s3MJbn8Euj82oUGo6"},DATAS,VOLTA]);
function naoSei(t){
  if(feita&&!ativa)return vic("Essa quem responde é o Paulo Victor. 😊 Toca no botão que a sua pergunta já vai pronta no WhatsApp.",[PAULO(t),VOLTA]);
  const p=t.slice(0,120);if(!perguntas.includes(p)){perguntas.push(p);perguntas=perguntas.slice(-3)}
  vic("Essa quem responde é o Paulo Victor. 😊 Toca no botão que a sua pergunta já vai pronta no WhatsApp.\n\nSe preferir reservar primeiro, eu anotei: ela vai junto com o seu pedido, e ele te responde antes de você pagar.",[PAULO(t),DATAS,VOLTA]);
}
function pessoas(n){
  if(n>10)return vic("A casa recebe de 7 a 10 pessoas. Para "+n+" não dá. 😕 Se conseguirem ir em até 10, eu vejo a data para vocês.",[DATAS,VOLTA]);
  if(n&&!ativa){pess=n;const m=A.marcada(),segueCom=x=>quer||pendente?seguir(x):m?proposta(m,x):pedeData(x);return segueCom("Anotado, "+n+(n>1?" pessoas":" pessoa")+"! "+(n<7?"A casa é pensada para 7 a 10, e o valor é o mesmo com menos gente. A gente confirma isso no WhatsApp, antes do pagamento.\n\n":""))}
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
  const LIG="(?:\\s*(?:,|e|a|ate|ao|-|–)\\s*(?:os?\\s+)?(?:dias?\\s+)?";
  if(m=s.match(new RegExp("\\b(\\d{1,2})(?:/(\\d{1,2})(?:/(\\d{2,4}))?)?(?:\\s*,\\s*\\d{1,2})*(?:\\s*,)?"+LIG+"(\\d{1,2}))?\\s*(?:,|e|a|ate|ao|-|–)\\s*(?:os?\\s+)?(?:dias?\\s+)?(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?\\b")))
    return monta(+m[1],+(m[2]||m[6]),ano(m[3]),+m[5],+m[6],ano(m[7]));
  // "3 de janeiro a dia 6": a saída vem sem o mês
  if((m=s.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s*(?:a|ate|ao|e|-|–)\s*(?:os?\s+)?(?:dias?\s+)?(\d{1,2})\b(?!\s*(?:\/|:|h\b|hora|pesso|adult|convid|amig|crian|dia|noite|quarto))/))&&+m[4]){const n=+m[4]<+m[1]?+m[2]%12+1:+m[2];return monta(+m[1],+m[2],ano(m[3]),+m[4],n,m[3]&&n>=+m[2]?ano(m[3]):0)}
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
const FERIADO=[[/\bnatal\b/,/natal/],[/reveillon|\bano novo|\bvirada\b/,/reveillon|ano novo/],[/carnaval/,/carnaval/],[/semana santa|pascoa\b|sexta.feira santa/,/santa|pascoa/]];
const REGRAS=[
  [/desconto|promoc|mais barato|abaixa|negoci|melhor preco/,desconto],
  [/cancel|desist|remarc|reembols|devolv|estorno/,naoSei],
  [/boleto|dinheiro|debito/,curta("O pagamento é no Pix, com até 15% de desconto, ou no cartão de crédito, "+CARTAO+". Se precisar de outra forma, pergunta para a gente no WhatsApp.")],
  [/cartao|parcel|credito|\bjuros\b|\b\d{1,2} ?x\b|\bvezes\b/,()=>{const s=noFim()&&datasR;vic("Dá para pagar no cartão de crédito, "+CARTAO+"."+(s?" Para "+dt(s)+":\n"+lista(s.v)+"\n\nNo Pix sai mais barato, com 15% de desconto: "+brl(A.avista(s.v))+".":" No Pix sai mais barato, com 15% de desconto. O valor eu te mostro no final, com tudo somado."),[RESERVAR,DATAS,VOLTA])}],
  [/toalha|roupa de cama|lencol|travesseiro|gerador|televis|\btv\b|freezer|limpeza|caseiro|roupas? de|berco|mercado|farmacia|energia|voltagem|cadeirante|acessib/,naoSei],
  [/banheiro|suite|chuveiro/,naoSei],
  [/\bpets?\b|cachorr|\bgatos?\b|\bcao\b|\bcaes\b|animal|animais|bicho/,curta("Pode levar sim! 🐾 Pets são bem-vindos no sítio.")],
  [/\bsom\b|festa|paredao|musica|barulho|aniversario|casamento|evento|confraterniza|churrasco com/,curta("Som e festa são liberados! 🎶 Som alto só até meia-noite. A casa recebe de 7 a 10 pessoas.")],
  [/check.?in|check.?out|que horas|horario|\bhoras?\b|\bchaves?\b(?!.*pix)/,chave],
  [/crianca|bebe\b/,naoSei],
  [/pessoas|capacidade|convidad|adultos/,()=>pessoas(0)],
  [/como (eu )?(faco|funciona|reserv|pag|alug)|sinal|\bpix\b|pagamento|pagar|pre.?reserva/,pagar],
  [/feriado|pacote/,()=>pacotes()],
  [/\bquanto\b(?! (tempo|longe))|valor|preco|custa|diaria|tabela|orcamento/,precos],
  [/piscina|toboagua|escorreg/,lazer],
  [/churras/,lazer],
  [/wi.?fi|internet/,curta("Tem Wi-Fi na casa.")],
  [/ar.condicionado|\bar\b|climatiz/,curta("Os quartos têm ar-condicionado.",fotos,DATAS)],
  [/cozinha|geladeira|fogao|utensil/,cozinha],
  [/quarto|camas?\b|beliche|dormir/,quartos],
  [/onde|endereco|localiz|quilometro|\bkm\b|\bfica\b|praia|distancia|longe|perto|\bmar\b|mapa|como chego|caponga/,local],
  [/fotos?\b|imagens|video/,()=>vic("Tem foto de cada canto da casa aqui no site. 📷",[{...fotos,c:"wide"},DATAS,VOLTA])],
  [/fim de semana|final de semana|\bfds\b|data|livre|disponi|agenda|\bvag[ao]s?\b|reserv|alug|\bsexta|\bsabado|\bdomingo/,()=>datas()],
  [/regra|permitid|proibid/,regras],
  [/\bcasa\b|sitio|o que tem|estrutura|lazer/,casa],
  [/whats|atendente|humano|telefone|numero|falar com|contato|paulo/,()=>vic("Claro! Quem atende é o Paulo Victor. É só tocar aqui embaixo.",[{...PAULO(),t:"Falar com o Paulo Victor"},VOLTA])],
  [/obrigad|valeu|tchau|ate mais/,()=>vic("Eu que agradeço! 😊 Quando quiser, é só me chamar.",[DATAS,VOLTA])],
  [/^(oi+|ola|opa|e ai|bom dia|boa tarde|boa noite|tudo bem|hey)\b/,()=>menu("Oi! 😊 Como posso ajudar? Toca numa opção ou me escreve a data que você quer.")]
];
// devolve a resposta certa para o texto, ou null
function entende(t){
  const s=limpa(t),f=FERIADO.find(x=>x[0].test(s));
  if(/estaciona|garagem|vagas? .*(carro|veicul)|quant[ao]s (carros?|vagas?|veiculos?)|(cabe|lugar|guardar|deixar|colocar).*\bcarros?\b/.test(s))return carros;
  if(/sao jose|corpus christi/.test(s))return()=>vic("São José e Corpus Christi não têm pacote: a conta é por dia, como nos outros. Me escreve a entrada e a saída.",[DATAS,VOLTA]);
  if(f)return()=>pacotes(p=>f[1].test(limpa(p.nome)));
  const d=lerData(t);if(d)return()=>responderData(d);
  const n=s.match(/\b(\d{1,3})\s*(?:pessoas|adultos|convidad|amigos)|\bsomos\s+(?:em\s+)?(\d{1,3})\b/);
  if(n)return()=>pessoas(+(n[1]||n[2]));
  if(/quant[ao]s (pessoas|cabem)|\bcabem?\b|capacidade/.test(s))return()=>pessoas(0);
  const r=REGRAS.find(x=>x[0].test(s));return r?()=>r[1](t):null;
}
// "até dia 14", "2 noites": conta a saída a partir da entrada já marcada
const NUM={uma:1,um:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10};
function lerFone(t){let d=t.replace(/\D/g,"");if(d.length>11&&d.startsWith("55"))d=d.slice(2);if(d.length>10&&d[0]==="0")d=d.slice(1);return d}
const lerNome=t=>t.replace(/^(oi|ol[aá])[,!\s]+/i,"").replace(/^(meu nome [eé]|me chamo|eu sou|sou|[eé])\s+(o\s+|a\s+)?/i,"").replace(/[.!,]+$/,"").trim().slice(0,60);
const SIM=/^(sim|s|ok|okay|quero|claro|pode|bora|isso|beleza|blz|certo|confirm\w*|reserv\w*|ta|tudo|continu\w*)( (sim|ser|quero|mesmo|certo|bom|reservar|confirmar|por favor|essa|esse|tudo certo|a reserva|reserva))*$/;
const NAO=/^(nao|n)( (quero|agora|ainda|obrigad[oa]|dizer|precisa))*$/;
const PARA=/^(quero )?(cancela\w*|desist\w*|parar|sair|deixa (pra la|para la)|esquece)( (a |minha )?(reserva|tudo|isso))?$/;
// "14h", "2 da tarde", "15:30": devolve 14:00. De 1 a 6 sem dizer o período é à tarde
function lerHora(s){
  if(/^(ao |as )?meio dia$/.test(s))return"12:00";
  const m=s.match(/^(?:(?:as|a|la pelas|pelas|umas|por volta d?as?|tipo)\s+)*(\d{1,2})(?:\s*(?:h|hs|hrs|:|\s)\s*(\d{2}))?\s*(?:h|hs|hrs|horas?)?(\s+e meia)?(?:\s+d?[ae]\s+(manha|tarde|noite))?$/);if(!m)return"";
  let h=+m[1];const n=m[3]?30:+(m[2]||0);if(m[4]?m[4]!=="manha"&&h<12:h>0&&h<7&&m[1].length<2)h+=12;
  return h>23||n>59?"":String(h).padStart(2,"0")+":"+String(n).padStart(2,"0");
}
// é um nome? "Marco" sem cedilha é gente, não é o mês
const pareceNome=(t,r)=>!/[?\d]/.test(t)&&t.split(/\s+/).length<=6&&lerNome(t).length>1&&(!r||/^\s*(?:meu nome [eé] |me chamo |sou o )?marco\b/i.test(t));
// o que fazer com a resposta em cada momento; devolve true quando entendeu
// "3 dias" muda a quantidade a partir da entrada que já está marcada
function quantos(s){
  const a=A.entrada(),m=a&&s.match(/^(?:(?:quero|para|por|so|ficar|vou|melhor|prefiro)\s+)*(\d{1,2}|dois|tres|quatro|cinco|seis|sete|oito|nove|dez)\s+dias?$/);if(!m)return;
  const n=NUM[m[1]]||+m[1];if(n<2)return;responderData({a,b:A.mais(a,n-1)});return true;
}
// só a resposta direta escolhe o pagamento, porque dali já vai para o WhatsApp: "pix", "3x", "tres vezes no cartao", "so o sinal"
const PG="^(?:(?:eu|quero|prefiro|vou|pagar|pago|pode|ser|no|na|com|o|a|de|em|pelo|por|so|tudo|dividir|parcelar|cartao|credito)\\s+)*";
const PG_PIX=new RegExp(PG+"pix(?: (?:tudo|a vista|mesmo|por favor|de uma vez))*$"),PG_SINAL=new RegExp(PG+"sinal(?: (?:no|pelo|com) pix)?$"),PG_X=new RegExp(PG+"(\\d{1,2}|uma|duas|tres) ?(?:x|vez|vezes)(?: (?:sem juros|no (?:cartao|credito)(?: de credito)?))*$");
function lerPag(s){
  if(PG_PIX.test(s))return"tudo";if(PG_SINAL.test(s))return"sinal";
  const m=s.match(PG_X);if(!m)return"";const n={uma:1,duas:2,tres:3}[m[1]]||+m[1];
  return n===1&&forma!=="cartao"&&!/cartao|credito/.test(s)?"tudo":n>=1&&n<=A.MAXV?"c"+n:"x";
}
const ETAPA={
  // as perguntas da reserva; o que não parece resposta segue adiante e é tratado como dúvida
  f_nome(t){if(!pareceNome(t,entende(t)))return;return guardaDado("nome",lerNome(t),"Prazer, "+lerNome(t).split(" ")[0]+"! 😊 ")},
  f_tel(t){
    if(lerData(t))return;const d=lerFone(t);
    if(d.length===10||d.length===11)return guardaDado("tel",d);
    if(d.length>4||d&&/^[\d\s().+-]+$/.test(t))return pergunta("tel","Esse número parece incompleto. Preciso do DDD e do número inteiro. ");
  },
  f_mail(t){
    const m=t.match(/[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@.,;<>]{2,}/);if(m)return guardaDado("mail",m[0]);
    if(/@/.test(t)||!/\s/.test(t)&&!entende(t))return pergunta("mail","Esse e-mail parece incompleto. Tem que ser tipo voce@exemplo.com. ");
  },
  f_pess(t,s){
    const m=s.match(/^(?:(?:somos|seremos|sao|vamos|vao|em|com|umas|uns|mais ou menos)\s+)*(\d{1,3}|uma?|duas|dois|tres|quatro|cinco|seis|sete|oito|nove|dez)(?:\s+(?:pessoas?|adultos?|amigos?))?$/);if(!m)return;
    const n=NUM[m[1]]||+m[1];return n>10?pergunta("pess","A casa recebe até 10 pessoas. 😕 "):n<1?pergunta("pess"):guardaDado("pess",n);
  },
  f_hora(t,s){
    if(/\?/.test(t))return;const h=lerHora(s.replace(/^.*\b(?:pegar|pego|chegar|chego|buscar|busco|ir|vou|ser)\b(?: a chave| la)? */,""));if(h)return guardaDado("hora",h,"Anotado, "+h+"! ");
    if(lerData(t)&&ETAPA.f_dch(t,s))return true;
    if(/^(de |a |pela )?(manha|tarde|noite|cedo)( cedo)?$/.test(s)||/^\d/.test(s)&&!lerData(t))return pergunta("hora","Me diz a hora certinha, tipo 14:00. ");
  },
  f_dch(t,s){
    if(/\?/.test(t))return;const d=lerData(t);
    if(/vespera|antes/.test(s)||d&&+d.a===+A.mais(datasR.a,-1))return guardaDado("dch","1");
    if(d&&+d.a===+datasR.a||SIM.test(s)||/entrada|mesmo dia|no dia|chegada/.test(s))return guardaDado("dch","0");
    if(d)return pergunta("dch","A chave é entregue no dia da entrada ou um dia antes. ");
  },
  f_forma(t,s){
    if(/\?/.test(t))return;const p=lerPag(s);
    if(p==="x"){forma="cartao";return pergunta("pag","No cartão dá para dividir em até "+A.MAXV+"x. ")}
    if(p)return guardaDado("pag",p);
    if(/^(?:mudar|trocar|corrigir).*\b(?:dias?|datas?)$/.test(s))return MUDAR.f(),true;
    if(NAO.test(s)||/errad|corrig/.test(s))return corrige();
    if(/cartao|credito|parcel/.test(s)&&!/\bnao\b/.test(s))return guardaDado("forma","cartao","");
  },
  f_pag(t,s){
    if(/\?/.test(t))return;
    const p=lerPag(/^(?:em )?(\d{1,2}|uma|duas|tres)$/.test(s)?s+" x":s);
    if(p==="x")return pergunta("pag","No cartão dá para dividir em até "+A.MAXV+"x. ");
    if(p)return guardaDado("pag",p);
  },
  proposta(t,s){if(SIM.test(s))return SEGUE.f(),true;if(NAO.test(s))return pedeData("Sem problema! "),true;return quantos(s)},
  datas(t,s){if(SIM.test(s)&&A.marcada())return SEGUE.f(),true;return quantos(s)},
  saida(t,s){
    if(SIM.test(s)&&A.marcada())return SEGUE.f(),true;
    let b=null,m;
    if(m=s.match(/^(?:(?:ate|o|no|dia|ao)\s+)*(\d{1,2})$/)){const d=+m[1],mm=entrada.getMonth()+(d<entrada.getDate()?1:0);b=new Date(entrada.getFullYear(),mm,d);if(b.getDate()!==d)b=null}
    else if(m=s.match(/\b(\d{1,2}|uma?|duas|dois|tres|quatro|cinco|seis|sete|oito|nove|dez)\s+(noite|dia)s?\b/))b=A.mais(entrada,(NUM[m[1]]||+m[1])-(m[2]==="dia"?1:0));
    else if(/so (esse|um|o) dia|mesmo dia/.test(s))b=entrada;
    else{const d=lerData(t);if(d&&!d.mes&&!d.ruim&&+d.a===+d.b)b=d.b}
    if(!b||b<entrada)return;
    if(+b===+entrada){const x=A.ver(b,b);return x?(proposta(x),true):undefined}
    return responderData({a:entrada,b}),true;
  }
};
$("vF").addEventListener("submit",e=>{
  e.preventDefault();let t=inp.value.trim();if(!t||enviando)return;inp.value="";eu(t);
  const s=limpa(t).replace(/[,.!]+/g," ").replace(/\s+/g," ").trim();
  if((ativa||pendente||!feita&&!/cancel/.test(s))&&PARA.test(s))return desiste();
  if(ETAPA[modo]&&ETAPA[modo](t,s))return;
  // só os números dos dias, sem mês: vale o próximo
  if(/^\d{1,2}(\s*(a|e|ate|ao|-)\s*\d{1,2})?$/.test(s))t="dia "+t;
  const r=entende(t);
  if(modo==="nome"){
    if(SIM.test(s))return vic("Oba! 😊 E como posso te chamar?",[SEMNOME]);
    if(NAO.test(s)||/prefiro nao|nao (quero|vou) (dizer|falar)/.test(s)){pulou=true;return seguir("Sem problema! ")}
    if(r&&/^(oi+|ol[aá]|opa|bom dia|boa tarde|boa noite)[!.\s]*$/i.test(t))return vic("Oi! 😊 Como posso te chamar?",[SEMNOME]);
    // quem já chega perguntando recebe a resposta, sem precisar dizer o nome
    if(pareceNome(t,r)){nome=lerNome(t);return seguir("Prazer, "+primeiro()+"! 😊 ")}
    if(!pendente)espera("menu","Escreva sua dúvida ou uma data");
  }
  // "10 a 12 de janeiro para 8 pessoas": guarda as pessoas também
  const n=limpa(t).match(/\b(\d{1,2})\s*(?:pessoas|adultos|convidad|amigos)/);if(n&&+n[1]<=10&&lerData(t))pess=+n[1];
  if(!r&&SIM.test(s))return ativa&&datasR?proxima():pendente?seguir():pedeData();
  if(!r&&NAO.test(s))return menu("Tudo bem! Se precisar, é só escolher uma opção ou me escrever.");
  pausa=ativa||modo.startsWith("f_")||(!!pendente&&modo==="nome");
  try{r?r():naoSei(t)}finally{pausa=false}
});
const SEMNOME={t:"Prefiro não dizer",c:"back",mudo:true,f:()=>{pulou=true;seguir("Sem problema! ")}};

// ----- a página da Vic (vic.html): ?reservar começa a reserva; ?entrada=2027-01-08&saida=2027-01-10 já traz a data tocada no site -----
const OI="Oi! Que bom ter você aqui. 😊 Eu sou a Vic, assistente virtual do Sítio Pascoal. ";
function pedeNome(pre){espera("nome","Seu nome ou sua dúvida");if(quer||pendente)etapa(0);vic(pre+"Como posso te chamar?",[SEMNOME])}
// quem volta ao site e entra de novo não precisa repetir os dados; some quando a aba é fechada
addEventListener("pagehide",()=>{try{sessionStorage.setItem("vic",JSON.stringify({nome,mail,tel,feita}))}catch(e){}});
$("vicX").addEventListener("click",e=>{if(document.referrer.startsWith(location.origin+"/")&&history.length>1){e.preventDefault();history.back()}});
// com o teclado aberto, a conversa encolhe em vez de sumir para cima
if(window.visualViewport){
  const cabe=()=>{const v=visualViewport;if(v.scale>1.01)return;tela.style.height=innerHeight-v.height>80?v.height+"px":"";scrollTo(0,0);desce()};
  visualViewport.addEventListener("resize",cabe);
}
async function comeca(){
  let g={};try{g=JSON.parse(sessionStorage.getItem("vic"))||{}}catch(e){}
  nome=g.nome||"";mail=g.mail||"";tel=g.tel||"";feita=g.feita||null;
  const p=new URLSearchParams(location.search),e=p.get("entrada"),f=p.get("saida"),oi=nome?"Oi de novo, "+primeiro()+"! 😊 ":OI;
  if(matchMedia("(hover:hover)").matches)inp.focus();
  quer=p.has("reservar")||!!e;
  if(!quer)return nome?menu(oi+"Como posso ajudar? Toca numa opção ou escreve a sua dúvida."):pedeNome(OI);
  let aviso="";
  if(e||nome){
    // precisa da agenda para saber se a data está livre; enquanto ela carrega, mostra que está digitando
    const d=document.createElement("div");d.className="vm b typing";d.textContent="•••";log.append(d);enviando=true;
    await A.quando;enviando=false;d.remove();
    const dia=t=>/^\d{4}-\d\d-\d\d$/.test(t||"")?new Date(+t.slice(0,4),+t.slice(5,7)-1,+t.slice(8)):null,a=dia(e),b=dia(f);
    if(a&&b&&A.pronta()){pendente=A.pacotes().find(x=>x.livre&&+x.a===+a&&+x.b===+b)||(b>=a&&nDias({a,b})<=31?A.ver(a,b):null);if(!pendente)aviso="Essa data não está mais livre, mas eu te mostro outras.\n\n"}
  }
  if(nome)return seguir(oi+aviso);
  pedeNome(oi+(pendente?"Vamos reservar "+(pendente.nome?"o pacote de "+pendente.nome:dt(pendente))+"? São poucas perguntas, e no final eu te mostro o valor.\n\n":aviso||"Eu faço a sua reserva por aqui, passo a passo.\n\n"));
}
window.VIC={marcou,entende,lerData,lerFone};
comeca();
})();
