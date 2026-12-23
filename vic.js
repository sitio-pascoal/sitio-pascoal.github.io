// Vic, assistente do Sítio Pascoal: conversa numa página só dela. O cliente escreve do jeito dele; o único botão de sugestão é "Reservar a casa" (pedido do dono, 23/12/2026).
// As respostas são prontas. O que ela não sabe vira uma pergunta anotada, que segue junto com o pedido, sem inventar nada sobre a casa.
(function(){
const A=window.AGENDA,$=id=>document.getElementById(id);
const tela=$("vic"),log=$("vLog"),q=$("vQ"),inp=$("vIn"),calD=$("calD");
if(!A||!tela)return;
const calmo=matchMedia("(prefers-reduced-motion:reduce)").matches,mouse=matchMedia("(hover:hover)").matches;
const brl=A.brl,WA="https://wa.me/5585986812394?text=";
let nome="",tel="",mail="",modo="menu",vez=0;
// a reserva que está sendo montada; quer = já disse que quer reservar; ativa = já escolheu os dias
let datasR=null,quer=false,ativa=false,pulou=false,enviando=false,feita=null,perguntas=[];
let pess=0,hora="",dch="",forma="",pag="";
// oferta = dias que a Vic perguntou se pode reservar; ofertas = a última lista de datas; entrada = só o primeiro dia
let oferta=null,ofertas=[],entrada=null;
// pausa = respondendo a uma dúvida no meio da reserva: depois da resposta ela repete a pergunta que ficou aberta
let pausa=false,duvida=false,perdida=0;

// ----- conversa -----
const desce=()=>{log.scrollTop=1e6};
function eu(t){const d=document.createElement("div");d.className="vm u";d.textContent=t;log.append(d);desce()}
// o.cal manda o calendariozinho, que abre o calendário na tela; o.l são links dentro da própria mensagem; o.b troca os botões de baixo
function vic(t,o){
  o=o||{};
  if(pausa){pausa=false;const r=retoma();if(r){t+="\n\n"+r;if(modo==="datas"||modo==="saida")o={...o,cal:1}}}
  const minha=++vez,d=document.createElement("div");d.className="vm b typing";d.textContent="•••";log.append(d);q.replaceChildren();desce();
  setTimeout(()=>{
    d.className="vm b";d.textContent=t.replace(/R\$ /g,"R$\u00a0");
    if(o.l)o.l.forEach(i=>d.append(botao({...i,c:"vl"})));
    if(o.cal)d.after(calendarinho());
    if(minha===vez)q.replaceChildren(...(o.b||(quer||ativa?[]:[...(feita?[ENVIADO()]:[]),RESERVAR])).map(botao));
    log.scrollTop=Math.min(log.scrollHeight,d.offsetTop-log.offsetTop-10);
  },calmo?0:480);
}
function botao(i){
  const e=document.createElement(i.href?"a":"button");e.textContent=i.t;e.className=i.c||"go";
  if(i.href){e.href=i.href;e.target="_blank";e.rel="noopener"}else{e.type="button";e.onclick=()=>{if(!enviando)i.f()}}
  return e;
}
function calendarinho(){
  const b=document.createElement("button");b.type="button";b.className="calm";
  b.innerHTML='<span class="mini" aria-hidden="true"></span><span><b>Escolher os dias</b><small>Toque para abrir o calendário</small></span>';
  b.onclick=abreCal;return b;
}
function espera(m){
  modo=m;
  // teclado certo no celular e preenchimento automático dos dados
  const k={f_nome:["text","name"],f_tel:["tel","tel"],f_mail:["email","email"],f_pess:["numeric","off"]}[m]||["text","off"];
  inp.inputMode=k[0];inp.autocomplete=k[1];inp.name=k[1]==="off"?"":k[1];
  etapa(m==="menu"||!quer&&!ativa?-1:m==="f_forma"||m==="f_pag"||m==="reenvia"?3:ativa?2:m==="f_nome"?0:1);
}
// mostra em que parte da reserva a pessoa está; -1 esconde
function etapa(n){const p=$("vPassos");p.hidden=n<0;[...p.children].forEach((l,i)=>{l.className=i<n?"feito":"";if(i===n)l.setAttribute("aria-current","step");else l.removeAttribute("aria-current")})}
// a pergunta que ficou aberta, em poucas palavras
function retoma(){
  if(modo.startsWith("f_")){const p=PERG[modo.slice(2)];return"Voltando para a sua reserva: "+(p.r||p.t)().replace(/^./,c=>c.toLowerCase())}
  return{datas:"E quais dias você quer ficar?",saida:"E até que dia você quer ficar?",proposta:oferta&&"Reservo "+dt(oferta)+" para você?",corrige:"E o que você quer mudar na reserva?",reenvia:"Quer que eu tente enviar de novo?"}[modo]||"";
}

const RESERVAR={t:"Reservar a casa",f:()=>{eu("Reservar a casa");reservar()}};
const ENVIADO=()=>({t:"Enviar no WhatsApp",href:feita});
const ZAP=(t,msg)=>({t,href:WA+encodeURIComponent("Olá! Falei com a Vic no site do Sítio Pascoal"+(nome?". Meu nome é "+nome:"")+". "+msg)});
// dúvida que a Vic não sabe: quem responde é o Paulo Victor, no WhatsApp do site
const PAULO=t=>({t:"Falar com o Paulo Victor no WhatsApp",href:WA+encodeURIComponent("Olá, Paulo Victor! Falei com a Vic no site do Sítio Pascoal"+(nome?". Meu nome é "+nome:"")+". "+(t?"Minha dúvida: "+t:"Quero falar com você."))});
function menu(t){oferta=null;espera("menu");vic(t||"Como posso ajudar? Pode me perguntar o que quiser sobre a casa.")}

// ----- calendário na tela -----
function abreCal(){
  if(enviando)return;
  if(!A.pronta())return semAgenda();
  const s=datasR||oferta;A.marcar(s||(modo==="saida"&&entrada?{a:entrada}:null));calD.showModal();
}
$("calX").onclick=()=>calD.close();
calD.addEventListener("click",e=>{if(e.target===calD)calD.close()});
calD.addEventListener("close",()=>{if(mouse)inp.focus()});
$("agOk").onclick=()=>{const m=A.marcada();if(!m)return;calD.close();eu("Reservar "+dt(m));aceita(m)};

// ----- datas -----
const semAgenda=()=>vic("Não consegui abrir a agenda agora. 😕 Me chama no WhatsApp que a gente confirma a data e o valor.",{l:[ZAP("Perguntar no WhatsApp","Quero saber as datas livres.")]});
// "8 a 10 de janeiro", ou só "8 de janeiro" quando é um dia
const dt=s=>+s.a===+s.b?A.umDia(s.a):A.porExtenso(s);
const nDias=s=>Math.round((s.b-s.a)/864e5)+1;
const noites=s=>{const n=nDias(s)-1;return n?n+(n>1?" noites":" noite"):"sem pernoite"};
const periodo=s=>nDias(s)+(nDias(s)>1?" dias, ":" dia, ")+noites(s);
const nomeDt=s=>(s.nome?"pacote de "+s.nome+", ":"")+dt(s);
// a lista vai escrita na mensagem; a pessoa responde "8 a 10" ou "o primeiro"
const escrita=l=>{ofertas=l;return l.map(s=>"• "+(s.nome?s.nome+": ":"")+dt(s)).join("\n")};
const QUAL=()=>ativa?"":"\n\nQual você quer? Se preferir outros dias, escolhe no calendário.";
// falar de datas fora da reserva em andamento passa a esperar uma data
function falaDeDatas(){if(!ativa){pausa=false;oferta=null;espera("datas")}}
function reservar(){
  quer=true;const s=oferta;
  if(s)return aceita(s);
  if(!nome&&!pulou)return pergunta("nome");
  pedeData();
}
function aceita(s){quer=true;oferta=s;if(!nome&&!pulou&&!ativa)return pergunta("nome");ficha(s)}
function pedeData(pre){
  if(!A.pronta())return semAgenda();
  oferta=entrada=null;ofertas=[];espera("datas");
  vic((pre||"")+"Quais dias você quer ficar? Escolhe no calendário ou me escreve os dias.",{cal:1});
}
// achou dias livres: se a pessoa disse os dias exatos dentro da reserva, já anota; senão pergunta
function livreEm(s,exata,pre){
  if(ativa&&duvida)return vic((pre||"")+maiu(nomeDt(s))+" está livre! 🎉 Se quiser trocar os seus dias, me escreve: mudar para "+dt(s)+".");
  pausa=false;
  if(quer&&exata)return aceita(s);
  oferta=s;espera("proposta");
  vic((pre||"Está livre! 🎉 ")+maiu(nomeDt(s))+", "+periodo(s)+". "+(quer||ativa?"Reservo esses dias para você?":"Quer reservar?"));
}
function datas(de,ate,titulo){
  if(!A.pronta())return semAgenda();
  falaDeDatas();const l=A.fds(de||A.hoje,ate,4),onde=titulo?"Em "+titulo+" ":"";
  if(!l.length)return vic((onde?onde+"não":"Não")+" achei fim de semana livre."+(ativa?"":" Dá uma olhada nos outros dias no calendário."),{cal:!ativa});
  vic((onde?onde+"estes":"Estes")+" fins de semana estão livres, de sexta a domingo:\n\n"+escrita(l)+QUAL(),{cal:!ativa});
}
function pacotes(so){
  if(!A.pronta())return semAgenda();
  const l=A.pacotes().filter(p=>!so||so(p)),livres=l.filter(p=>p.livre),oc=l.filter(p=>!p.livre).map(p=>p.nome);
  if(so&&l.length===1&&livres.length)return livreEm(livres[0],false);
  falaDeDatas();
  if(!l.length)return vic("Esse feriado ainda não está aberto na agenda."+(ativa?"":" Quer ver outra data?"),{cal:!ativa});
  if(!livres.length)return vic((oc.length>1?"Esses pacotes já estão reservados":"O pacote de "+oc[0]+" já está reservado")+". 😕"+(ativa?"":" Quer ver outra data?"),{cal:!ativa});
  vic("Nos feriados a casa é alugada só no pacote inteiro."+(oc.length?" Já reservado: "+oc.join(", ")+".":"")+" Estes estão livres:\n\n"+escrita(livres)+QUAL(),{cal:!ativa});
}
function responderData(p,confirma){
  if(!A.pronta())return semAgenda();
  if(p.mes)return datas(p.a,p.b,p.nome);
  const {a,b}=p,diz=(t,l)=>{falaDeDatas();vic(t+(ativa?"":" Quer ver outra data?"),{cal:!ativa,l})};
  if(p.ruim)return diz("Essa data não existe no calendário. 😅");
  if(a<A.hoje)return diz("Essa data já passou.");
  if(b>A.fim)return diz("A agenda está aberta até "+A.umDia(A.fim)+" de "+A.fim.getFullYear()+". Para depois disso, fala com a gente no WhatsApp.",[ZAP("Perguntar no WhatsApp","Quero uma data mais para frente: "+dt(p)+".")]);
  const pk=A.pacotes().find(x=>x.a<=b&&x.b>=a);
  if(pk){
    if(+pk.a===+a&&+pk.b===+b&&pk.livre)return livreEm(pk,!confirma);
    if(pk.livre)return livreEm(pk,false,"Essa data é do pacote de "+pk.nome+", que é alugado só inteiro. Ele está livre: ");
    return diz("Essa data pega o pacote de "+pk.nome+" ("+dt(pk)+"), que é alugado só inteiro e já está reservado. 😕");
  }
  if(nDias(p)>31)return diz("Pelo site dá para reservar até 31 dias seguidos. Para ficar mais tempo, fala com a gente no WhatsApp.",[ZAP("Combinar no WhatsApp","Quero ficar mais de 31 dias: "+dt(p)+".")]);
  // um dia só: de sexta a domingo oferece o fim de semana inteiro; nos outros, pergunta a saída
  if(+a===+b){
    if(!A.livre(a,a))return ocupado(a);
    const w=A.semana(a),c=w&&A.ver(w.a,w.b);
    return c?livreEm(c,false,"O fim de semana está livre! 🎉 "):pedeSaida(a);
  }
  const s=A.ver(a,b);return s?livreEm(s,!confirma):ocupado(a);
}
function pedeSaida(a){
  if(ativa&&duvida)return vic("O dia "+A.umDia(a)+" está livre. 😊");
  pausa=false;oferta=null;entrada=a;espera("saida");
  vic("O dia "+A.umDia(a)+" está livre. 😊 Até que dia você quer ficar?",{cal:1});
}
function ocupado(a){
  falaDeDatas();const l=A.fds(a,null,3);
  vic("Essa data já tem reserva. 😕"+(l.length?" Os fins de semana livres mais próximos são:\n\n"+escrita(l)+QUAL():""),{cal:!ativa});
}

// ----- os dados da reserva: uma pergunta de cada vez, e no fim o valor com tudo para conferir -----
const foneBonito=d=>"("+d.slice(0,2)+") "+d.slice(2,-4)+"-"+d.slice(-4);
const primeiro=()=>nome?nome.split(" ")[0]:"";
const maiu=t=>t.charAt(0).toUpperCase()+t.slice(1);
const DIAS=["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
const data=d=>String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0");
const diaTxt=d=>DIAS[d.getDay()]+" "+data(d);
const noDia=d=>(d.getDay()%6?"na ":"no ")+diaTxt(d);
// a chave é entregue no dia da entrada ou na véspera, se a casa estiver livre: dch = "0" ou "1" dia antes
const antes=()=>A.mais(datasR.a,-1),vespera=()=>antes()>=A.hoje&&A.livre(antes(),antes());
const diaChave=()=>A.mais(datasR.a,-dch);
const VEZES=A.VEZES,CARTAO="em até "+A.MAXV+"x, sem juros até "+VEZES+"x";
const lista=v=>[...Array(VEZES)].map((_,i)=>"• "+(i+1)+"x de "+A.parcela(v,i+1)+(i?" sem juros":"")).join("\n");
const REGRA30="Para fechar o contrato, você paga 30% do valor primeiro, antes de receber a chave.";
// o valor: só depois de tudo respondido
const contas=v=>"*Valor da casa: "+brl(v)+"*\n• No Pix, com 15% de desconto: "+brl(A.avista(v))+"\n• No cartão: até "+VEZES+"x de "+A.parcela(v,VEZES)+" sem juros, ou até "+A.MAXV+"x com juros\n\nPara fechar, você paga 30% primeiro, antes de receber a chave: "+brl(A.trinta(A.avista(v)))+" no Pix.";
const semNegrito=t=>t.replace(/\*/g,"");
const PERG={
  nome:{tem:()=>nome.length>1,t:()=>"Como posso te chamar?"},
  dch:{tem:()=>{if(!vespera())dch="0";return dch!==""},t:()=>(hora?"Em que dia":"Que dia e que horas")+" você quer pegar a chave? Pode ser no dia da entrada, "+diaTxt(datasR.a)+", ou um dia antes, "+diaTxt(antes())+"."},
  hora:{tem:()=>hora,t:()=>"Que horas você quer pegar a chave, "+noDia(diaChave())+"?"},
  pess:{tem:()=>pess,t:()=>"Quantas pessoas vão?"},
  mail:{tem:()=>mail,t:()=>"Qual é o seu e-mail?"},
  tel:{tem:()=>tel,t:()=>"Qual é o seu telefone com WhatsApp e DDD?"},
  forma:{tem:()=>forma,r:()=>"Você prefere pagar no Pix ou no cartão?",t:()=>{const s=datasR;return "Tudo certo, "+primeiro()+"! Confere a sua reserva:\n\n"+(s.nome?"Pacote: "+s.nome+"\n":"")+"Dias: "+dt(s)+" ("+periodo(s)+")\nChave: "+diaTxt(diaChave())+", "+hora+"\nPessoas: "+pess+"\nE-mail: "+mail+"\nTelefone: "+foneBonito(tel)+"\n\n"+semNegrito(contas(s.v))+"\n\nVocê prefere pagar no Pix ou no cartão?"}},
  pag:{tem:()=>pag,r:()=>"Em quantas vezes você quer pagar?",t:()=>"No cartão, o total é "+brl(datasR.v)+":\n"+lista(datasR.v)+"\n• De "+(VEZES+1)+"x a "+A.MAXV+"x: com juros"+(A.parcela(1,VEZES+1)?"":", e a gente confirma o valor da parcela no WhatsApp")+"\n\nEm quantas vezes você quer pagar?"}
};
const DADO={nome:v=>{nome=v},tel:v=>{tel=v},mail:v=>{mail=v},pess:v=>{pess=v},forma:v=>{forma=v;pag=""},pag:v=>{pag=v;forma=v[0]==="c"?"cartao":"pix"}};
function guardaDado(k,v,pre){DADO[k](v);(ativa?proxima:seguir)(pre==null?"Anotado! ":pre);return true}
const noFim=()=>ativa&&datasR&&nome&&mail&&tel&&pess&&hora&&PERG.dch.tem();
function pergunta(k,pre,breve){pausa=false;espera("f_"+k);const p=PERG[k];vic((pre||"")+(breve&&p.r||p.t)());return true}
// depois do nome: segue com os dias já escolhidos ou pede os dias
function seguir(pre){oferta?ficha(oferta,pre):pedeData(pre)}
// a primeira pergunta que ainda falta; com tudo respondido, segura a data e abre o WhatsApp
function proxima(pre){const k=Object.keys(PERG).find(k=>!PERG[k].tem());return k?pergunta(k,pre):envia()}
function ficha(s,pre){
  const nova=!ativa;datasR=s;ativa=quer=true;pausa=false;oferta=entrada=null;ofertas=[];forma=pag="";
  if(dch==="1"&&!vespera())dch="";
  proxima((pre||"")+(nova?"Combinado"+(pre||!nome?"":", "+primeiro())+"! ":"Pronto, mudei os dias: ")+maiu(nomeDt(s))+", "+periodo(s)+".\n\n"+(nova?"Olha como funciona o pagamento: no Pix você tem 15% de desconto. No cartão dá para dividir "+CARTAO+".\n\n"+REGRA30+"\n\n":""));
}
// "quero mudar o telefone", "errei os dias": volta só naquela pergunta
function muda(t,s){
  if(quer&&!ativa&&modo==="datas"&&/\b(mud\w+|troc\w+)\b.*\b(dias?|datas?)\b/.test(s)&&!lerData(t))return pedeData(),true;
  if(ativa&&modo!=="f_dch"&&modo!=="f_hora"&&hora&&!duvida&&/\b(na vespera|(um )?dia antes|no dia da entrada)\b/.test(s)){const m=modo;modo="f_dch";if(lerChave(t,s))return true;modo=m}
  if(!ativa||!/\b(mud\w+|troc\w+|corrig\w+|alter\w+|errad\w*|errei)\b/.test(s)||/depois|em cima da hora/.test(s))return;
  const p=lerData(t);if(p&&!/chave/.test(s)){duvida=false;return responderData(p),true}
  return qualDado(s)||(espera("corrige"),vic("Sem problema! O que você quer mudar: os dias, a chave, as pessoas ou os seus dados?"),true);
}
function qualDado(s){
  if(/chave|hora/.test(s)){if(!/hora/.test(s)||/\bdia\b/.test(s))dch="";hora="";return proxima("Sem problema! ")||true}
  const k=[["mail",/mail/],["tel",/telefone|whats|numero|celular/],["pess",/pessoa|gente|quantidade/],["nome",/nome/]].find(x=>x[1].test(s));
  if(k)return pergunta(k[0],"Sem problema! ");
  if(/\bdias?\b|data|periodo/.test(s)){espera("datas");vic("Sem problema! Quais são os novos dias? Escolhe no calendário ou me escreve.",{cal:1});return true}
}
function zera(){ativa=quer=pulou=false;datasR=oferta=entrada=null;ofertas=[];pess=0;hora=dch=forma=pag="";A.marcar(null)}
function desiste(){zera();menu("Sem problema! Não reservei nada. Se tiver alguma dúvida, estou aqui. 😊")}
// o pagamento escolhido, linha por linha: vai para o WhatsApp
function linhasPag(p,v){
  if(p[0]==="c"){const n=+p[1],x=A.parcela(v,n);return["Pagamento: cartão de crédito","Parcelas: "+n+"x"+(x?" de "+x:"")+(n>VEZES?" com juros":n>1?" sem juros":""),...(n>VEZES?(x?[]:["Valor da parcela: a confirmar"]):["Total no cartão: "+brl(v)]),"30% primeiro, antes da chave: "+brl(A.trinta(v))]}
  const t=A.avista(v),e=A.trinta(t);return["Pagamento: Pix","Desconto de 15%: "+brl(v-t),"Total no Pix: "+brl(t),"30% primeiro, antes da chave: "+brl(e),"Restante: "+brl(t-e)];
}
const pagCurto=(p,v)=>p[0]==="c"?"no cartão em "+p[1]+"x"+(+p[1]>VEZES?" com juros":" de "+A.parcela(v,+p[1])):"no Pix";
const MAPA="https://maps.app.goo.gl/s3MJbn8Euj82oUGo6";
// o resumo que vai para o WhatsApp
function pedido(s,f,r,v){
  const dia=d=>DIAS[d.getDay()]+" "+data(d)+"/"+d.getFullYear();
  const l=["*Reserva Sítio Pascoal*","Código: "+r.codigo,"",
    "Nome: "+f.nome,"E-mail: "+f.mail,"Telefone: "+foneBonito(f.tel),"",
    ...(s.nome?["Pacote: "+s.nome]:[]),"Entrada: "+dia(s.a),"Saída: "+dia(s.b),"Total: "+periodo(s),"Pessoas: "+f.pess,"Pegar a chave: "+f.dia+", "+f.hora,"",
    "*Valor da casa: "+brl(v)+"*",...linhasPag(f.pag,v)];
  if(perguntas.length)l.push("","Dúvidas: "+perguntas.join(" / "));
  l.push("","*Localização do sítio*","Praia da Caponga, Cascavel, CE",MAPA);
  l.push("",f.pag[0]==="c"?"Como faço para pagar no cartão?":"Pode me mandar a chave Pix?");
  return WA+encodeURIComponent(l.join("\n"));
}
async function envia(){
  if(enviando||!datasR)return;
  const s=datasR,f={nome,tel,mail,pess,hora,pag,dia:diaTxt(diaChave()),no:noDia(diaChave())};enviando=true;vic("Só um instante, estou segurando a sua data…");
  let depois;
  try{
    const obs=("Pela Vic · "+f.pess+(f.pess>1?" pessoas":" pessoa")+" · chave "+f.dia+" às "+f.hora+" · "+f.mail+" · vai pagar "+pagCurto(f.pag,s.v)+(perguntas.length?" · Perguntas: "+perguntas.join(" / "):"")).slice(0,500);
    const r=await A.reservar(s,f.nome,f.tel,obs),v=r.valor!=null?r.valor:s.v;
    feita=pedido(s,f,r,v);A.feita();perguntas=[];zera();espera("menu");etapa(4);
    // o navegador pode não deixar abrir sozinho; o botão verde faz o mesmo
    const j=window.open(feita,"_blank");if(j)j.opener=null;
    depois=()=>vic("Prontinho, "+primeiro()+"! 🎉 Sua data está segura até "+r.ate+".\nCódigo: "+r.codigo+"\n\nA mensagem com os seus dados, os dias, os valores, o horário da chave e a localização do sítio já está pronta. "+(j?"Se o WhatsApp não abriu, toca no botão verde.":"Toca no botão verde para abrir o WhatsApp.")+" Lá é só apertar em enviar, e a gente te passa como pagar "+(f.pag[0]==="c"?pagCurto(f.pag,v):"os 30% no Pix, "+brl(A.trinta(A.avista(v))))+".",{b:[ENVIADO()]});
  }catch(x){
    const m=x.message;
    if(!x.negocio)depois=()=>{espera("reenvia");vic("Não consegui enviar agora. 😕 Pode ser a internet. Seus dados estão guardados. Quer que eu tente de novo?",{l:[{t:"Tentar de novo",f:()=>envia()},ZAP("Pedir direto no WhatsApp","Quero reservar "+dt(s)+", para "+f.pess+(f.pess>1?" pessoas":" pessoa")+". Quero pegar a chave "+f.no+", às "+f.hora+". Meu WhatsApp é "+foneBonito(f.tel)+" e meu e-mail é "+f.mail+". Vou pagar "+pagCurto(f.pag,s.v)+".")]})};
    else if(/pré-reservas em aberto/.test(m))depois=()=>{zera();espera("menu");vic("Você já tem pré-reservas esperando pagamento com esse WhatsApp. Confirma uma delas com a gente antes de fazer outra.",{l:[ZAP("Falar no WhatsApp","Já tenho pré-reservas em aberto e quero confirmar.")]})};
    else if(/WhatsApp com DDD/.test(m))depois=()=>{tel="";pergunta("tel","Esse número não passou. ")};
    else if(/Informe seu nome/.test(m))depois=()=>{nome="";pergunta("nome","Esse nome não passou. ")};
    else{ativa=false;datasR=null;await A.recarregar();depois=()=>pedeData(m+(/[.!]$/.test(m)?"":".")+" Seus dados eu já guardei. ")}
  }finally{enviando=false}
  depois();
}

// ----- respostas sobre a casa: só o que o dono confirmou -----
function precos(){
  if(noFim())return vic("Para "+dt(datasR)+":\n\n"+semNegrito(contas(datasR.v))+"\n\nÉ o valor da casa toda, e não por pessoa.");
  vic("O valor é da casa inteira, e não por pessoa. Ele depende dos dias e da época do ano: você me diz os dias, responde umas perguntas rápidas e no final eu te mostro o valor certinho.\n\nNo Pix tem 15% de desconto, e no cartão dá para dividir "+CARTAO+".");
}
const curta=(t,l)=>Object.assign(()=>vic(t,{l}),{t,l});
const FOTO=[{t:"Ver as fotos",f:()=>verFotos(0)}];
const desconto=curta("Tem sim! 😊 No Pix você tem 15% de desconto.\n\nNo cartão de crédito é o valor normal, "+CARTAO+".");
const pagar=curta("Você pode pagar assim:\n\n• No Pix, com 15% de desconto.\n• No cartão de crédito, "+CARTAO+".\n\n"+REGRA30+"\n\nQuando a reserva termina, eu seguro a data por 24h e deixo a mensagem pronta no WhatsApp. É por lá que a gente te passa a chave Pix ou como pagar no cartão.");
const cartao=()=>{const s=noFim()&&datasR;vic("Dá para pagar no cartão de crédito, "+CARTAO+"."+(s?" Para "+dt(s)+":\n"+lista(s.v)+"\n\nNo Pix sai mais barato, com 15% de desconto: "+brl(A.avista(s.v))+".":" No Pix sai mais barato, com 15% de desconto."))};
const chave=curta("Durante a reserva você me diz o dia e a hora que quer pegar a chave do sítio, e a gente confirma no WhatsApp. "+REGRA30+"\n\nO horário da saída também é combinado por lá. 🔑");
const casa=curta("A casa é só de vocês! 🏡 Ninguém mais divide o espaço.\n\n• Para 7 a 10 pessoas\n• Piscina com toboágua\n• Deck de madeira lá no alto, com churrasqueira e mesa grande\n• Varanda grande coberta\n• 3 quartos com ar-condicionado, 2 camas em cada um\n• Sala de pé-direito alto\n• Cozinha completa\n• Wi-Fi\n• Vaga para 7 carros\n• Terreno murado\n• O pet pode ir junto\n\nFica a uns 5 minutinhos de carro da praia.",FOTO);
const quartos=curta("São 3 quartos, com 2 camas em cada um. 🛏️ Todos com ar-condicionado.\n\nTem cama de casal, de solteiro e beliche, além de cortinas e guarda-roupa. A casa recebe de 7 a 10 pessoas.",FOTO);
const carros=curta("O sítio tem vaga para 7 carros. 🚗 E o terreno é murado.");
const cozinha=curta("A cozinha é completa: fogão, geladeira, bebedouro e bancada com banquetas. Ela fica junto da sala.",FOTO);
const lazer=curta("Tem piscina com toboágua, bem do lado do deck. 🏊\nNo deck de madeira, lá no alto, ficam a churrasqueira e uma mesa grande para a turma toda. 🍖 E ainda tem a varanda coberta.",FOTO);
const regras=curta("As regras são poucas:\n\n• A casa recebe de 7 a 10 pessoas.\n• Pets são bem-vindos. 🐾\n• Som e festa são liberados, com som alto só até meia-noite. 🎶\n• Nos feriados, a casa é alugada só no pacote inteiro.\n• O horário de entrada e de saída é combinado pelo WhatsApp.");
const local=curta("Fica na Praia da Caponga, em Cascavel, Ceará. De carro, são uns 5 minutinhos até o mar. 🌊",[{t:"Abrir no Google Maps",href:MAPA}]);
const PERGUNTA=/\?|^(e )?(qual|quais|quant[oa]s?|como|onde|quem|quando|por ?que|sera|tem|teria|pode|posso|aceita\w*|da (pra|para)|precisa|preciso|o que|queria saber|gostaria de saber|me (diz|fala|explica))\b/;
function naoSei(t){
  if(!PERGUNTA.test(limpa(t))&&t.length<40&&(!perdida++||!/[a-z]{3}/i.test(t)))return vic("Desculpa, não entendi. 😅 Pode me escrever de outro jeito?");
  perdida=0;const p=t.slice(0,120);if(/[a-zà-ú]{3}.*\s/i.test(p)&&!perguntas.includes(p)){perguntas.push(p);perguntas=perguntas.slice(-3)}
  vic("Essa quem responde é o Paulo Victor. 😊 Anotei a sua pergunta, e ela vai junto quando você fizer a reserva. Se quiser a resposta agora, é só chamar.",{l:[PAULO(t)]});
}
function pessoas(n){
  if(n>10)return vic("A casa recebe de 7 a 10 pessoas. Para "+n+" não dá. 😕");
  if(n&&!pausa){pess=n;return vic("Dá certo para "+n+(n>1?" pessoas":" pessoa")+"! 😊 "+(n<7?"A casa é pensada para 7 a 10, e o valor é o mesmo com menos gente. A gente confirma isso no WhatsApp, antes do pagamento.":"A casa recebe de 7 a 10 pessoas, e o valor é pela casa inteira."))}
  if(n&&ativa){pess=n;if(modo==="f_pess"){pausa=false;return proxima("Anotado! ")}return vic("Anotado, "+n+(n>1?" pessoas":" pessoa")+"!")}
  if(n)pess=n;
  vic("A casa recebe de 7 a 10 pessoas, e o valor é pela casa inteira.");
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
  [/boleto|dinheiro|debito/,curta("O pagamento é no Pix, com 15% de desconto, ou no cartão de crédito, "+CARTAO+". Se precisar de outra forma, pergunta para a gente no WhatsApp.",[PAULO("Posso pagar de outra forma?")])],
  [/cartao|parcel|credito|\bjuros\b|\b\d{1,2} ?x\b|\bvezes\b/,cartao],
  [/toalha|roupa de cama|lencol|travesseiro|gerador|televis|\btv\b|freezer|limpeza|caseiro|roupas? de|berco|mercado|farmacia|energia|voltagem|cadeirante|acessib/,naoSei],
  [/banheiro|suite|chuveiro/,naoSei],
  [/\bpets?\b|cachorr|\bgatos?\b|\bcao\b|\bcaes\b|animal|animais|bicho/,curta("Pode levar sim! 🐾 Pets são bem-vindos no sítio.")],
  [/\bsom\b|festa|paredao|musica|barulho|aniversario|casamento|evento|confraterniza|churrasco com/,curta("Som e festa são liberados! 🎶 Som alto só até meia-noite. A casa recebe de 7 a 10 pessoas.")],
  [/check.?in|check.?out|que horas|horario|\bhoras?\b|\bchaves?\b(?!.*pix)/,chave],
  [/crianca|bebe\b/,naoSei],
  [/pessoas|capacidade|convidad|adultos/,()=>pessoas(0)],
  [/como (eu )?(faco|funciona|reserv|pag|alug)|sinal|entrada de|30 ?%|contrato|\bpix\b|pagamento|pagar|pre.?reserva/,pagar],
  [/feriado|pacote/,()=>pacotes()],
  [/\bquanto\b(?! (tempo|longe))|valor|preco|custa|diaria|tabela|orcamento/,precos],
  [/piscina|toboagua|escorreg/,lazer],
  [/churras/,lazer],
  [/wi.?fi|internet/,curta("Tem Wi-Fi na casa.")],
  [/ar.condicionado|\bar\b|climatiz/,curta("Os quartos têm ar-condicionado.",FOTO)],
  [/cozinha|geladeira|fogao|utensil/,cozinha],
  [/quarto|camas?\b|beliche|dormir/,quartos],
  [/onde|endereco|localiz|quilometro|\bkm\b|\bfica\b|praia|distancia|longe|perto|\bmar\b|mapa|como chego|caponga/,local],
  [/fotos?\b|imagens|video/,curta("Tem foto de cada canto da casa aqui no site. 📷",FOTO)],
  [/\b(reservar|alugar|agendar|marcar)\b|fazer (uma |a )?reserva|quero (uma |a )?reserva/,()=>{if(ativa)return vic("A sua reserva já está em andamento. 😊");pausa=false;reservar()}],
  [/fim de semana|final de semana|\bfds\b|\bdatas?\b|livre|disponi|agenda|calendario|\bvag[ao]s?\b|reserv|alug|\bsexta|\bsabado|\bdomingo/,()=>datas()],
  [/regra|permitid|proibid/,regras],
  [/\bcasa\b|sitio|o que tem|estrutura|lazer/,casa],
  [/whats|atendente|humano|telefone|numero|falar com|contato|paulo/,()=>vic("Claro! Quem atende é o Paulo Victor.",{l:[PAULO()]})],
  [/obrigad|valeu|tchau|ate mais/,()=>vic(pausa?"Eu que agradeço! 😊":"Eu que agradeço! 😊 Quando quiser, é só me chamar.")],
  [/^(oi+|ola|opa|e ai|bom dia|boa tarde|boa noite|tudo bem|hey)\b/,()=>vic(pausa?"Oi! 😊":"Oi! 😊 Como posso ajudar?")]
];
// palavra escrita errada vira a palavra certa: "piscna", "janero", "dispnivel"
const PALAVRAS="piscina toboagua churrasqueira churrasco cachorro animal reservar reserva alugar aluguel disponivel calendario desconto parcelar parcela cartao credito pagamento pagar endereco localizacao internet quarto quartos banheiro cozinha geladeira horario valor preco quanto diaria feriado pacote carnaval reveillon estacionamento garagem cancelar cancelamento pessoas crianca festa musica regras".split(" ");
function dista(a,b){
  if(Math.abs(a.length-b.length)>2)return 9;let l=[...Array(b.length+1).keys()];
  for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(l[j]+1,n[j-1]+1,l[j-1]+(a[i-1]===b[j-1]?0:1));l=n}
  return l[b.length];
}
const conserta=(s,lista)=>s.replace(/[a-z]{5,}/g,w=>lista.includes(w)||/^(marca\w*|maior\w*|junt\w*|casa\w*)$/.test(w)?w:lista.find(x=>dista(w,x)<=(w.length>7?2:1))||w);
// devolve a resposta certa para o texto, ou null
function entende(t,torto){
  const s=limpa(t),f=FERIADO.find(x=>x[0].test(s));
  if(/estaciona|garagem|vagas? .*(carro|veicul)|quant[ao]s (carros?|vagas?|veiculos?)|(cabe|lugar|guardar|deixar|colocar).*\bcarros?\b/.test(s))return carros;
  if(/sao jose|corpus christi/.test(s))return()=>vic("São José e Corpus Christi não têm pacote fechado: você escolhe os dias, como nas outras datas.");
  if(f)return()=>pacotes(p=>f[1].test(limpa(p.nome)));
  const d=lerData(t);if(d)return()=>responderData(d);
  if(/\b(esse|este|proximo|nesse|neste)\b.*(fim|final) de semana|(fim|final) de semana que vem/.test(s))return()=>{const a=A.mais(A.hoje,(5-A.hoje.getDay()+7)%7);responderData({a,b:A.mais(a,2)},true)};
  const n=s.match(/\b(\d{1,3})\s*(?:pessoas|adultos|convidad|amigos)|\bsomos\s+(?:em\s+)?(\d{1,3})\b/);
  if(n)return()=>pessoas(+(n[1]||n[2]));
  if(/quant[ao]s (pessoas|cabem)|\bcabem?\b|capacidade/.test(s))return()=>pessoas(0);
  const l=REGRAS.filter(x=>x[0].test(s)),r=l[0];
  // "tem wifi e ar condicionado?": responde as duas coisas
  if(r&&r[1].t&&/ e |,/.test(s)){const v=[...new Set(l.map(x=>x[1]))].filter(x=>x.t&&x!==casa&&x!==regras).slice(0,3);if(v.length>1)return()=>vic(v.map(x=>x.t).join("\n\n"),{l:[...new Set(v.flatMap(x=>x.l||[]))]})}
  if(r)return()=>r[1](t);
  if(torto)return null;const c=conserta(s,PALAVRAS);return c!==s?entende(c,true):null;
}
const NUM={uma:1,um:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12};
const NUMS=Object.keys(NUM).join("|");
function lerFone(t){let d=t.replace(/\D/g,"");if(d.length>11&&d.startsWith("55"))d=d.slice(2);if(d.length>10&&d[0]==="0")d=d.slice(1);return d}
const DIZNOME=/^(?:(?:oi+|ol[aá]|opa|bom dia|boa tarde|boa noite)[,!\s]+)?(?:o )?(?:meu nome [eé]|me chamo|pode me chamar de|aqui [eé])\s+(?:o\s+|a\s+)?/i;
const lerNome=t=>t.replace(DIZNOME,"").replace(/^(oi|ol[aá])[,!\s]+/i,"").replace(/^(eu sou|sou|[eé])\s+(o\s+|a\s+)?/i,"").replace(/[.!,]+$/,"").trim().slice(0,60);
const SIM=/^(?:(?:esta|ta) )?(sim|s|ok|okay|quero|claro|pode|bora|vamos|isso|beleza|blz|certo|perfeito|fechado|fechou|uhum|aham|confirm\w*|reserv\w*|ta|tudo|continu\w*|esses?|essa)( (sim|ser|quero|mesmo|certo|bom|otimo|reservar|reserva|confirmar|por favor|essa|esses?|dias|data|tudo certo|a reserva|a casa|pra mim|para mim))*$/;
const NAO=/^(nao|n)( (quero|agora|ainda|obrigad[oa]|dizer|precisa|esses?|essa|dias|data))*$/;
const PARA=/^(quero )?(cancela\w*|desist\w*|parar|sair|deixa (pra la|para la)|esquece|nao quero mais)( (a |minha )?(reserva|reservar|tudo|isso))?$/;
// "14h", "2 da tarde", "15:30": devolve 14:00. De 1 a 6 sem dizer o período é à tarde
function lerHora(s){
  if(/^(ao |as )?meio[ -]dia$/.test(s))return"12:00";
  const m=s.match(/^(?:(?:as|a|la pelas|pelas|umas|por volta d?as?|tipo)\s+)*(\d{1,2})(?:\s*(?:h|hs|hrs|:|\s)\s*(\d{2}))?\s*(?:h|hs|hrs|horas?)?(\s+e meia)?(?:\s+d?[ae]\s+(manha|tarde|noite))?$/);if(!m)return"";
  let h=+m[1];const n=m[3]?30:+(m[2]||0);if(m[4]?m[4]!=="manha"&&h<12:h>0&&h<7&&m[1].length<2)h+=12;
  return h>23||n>59?"":String(h).padStart(2,"0")+":"+String(n).padStart(2,"0");
}
// acha a hora no meio da frase: "dia 12 às 3 da tarde" devolve 15:00 e o resto da frase
function acheHora(s){
  s=s.replace(new RegExp("\\b("+NUMS+")(?=\\s+(?:horas?\\b|e meia|d[ae] (?:manha|tarde|noite)))","g"),w=>NUM[w]).replace(new RegExp("\\bas ("+NUMS+")\\b","g"),(_,w)=>"as "+NUM[w]);
  const mei=s.match(/\bmeio[ -]dia\b/);if(mei)return{h:"12:00",r:s.replace(mei[0]," ")};
  for(const m of s.matchAll(/(?:\b(?:as|umas|pelas) )?\b\d{1,2}(?:\s*(?:horas?|hrs|hs|h|:)(?:\s*\d{2}\b)?)?(?:\s+e meia)?(?:\s+d[ae]\s+(?:manha|tarde|noite))?/g)){
    if(!/[^\d\s]/.test(m[0])||/\bdia $/.test(s.slice(0,m.index))||/^\s*(pesso|adult|crianc|amig|convid|dias?\b|noite|carro|vez|x\b)/.test(s.slice(m.index+m[0].length)))continue;
    const h=lerHora(m[0].replace(/(\d) ?horas? ?(\d)/,"$1:$2").trim());if(h)return{h,r:(s.slice(0,m.index)+" "+s.slice(m.index+m[0].length)).trim()};
  }
  return null;
}
// é um nome? "Marco" sem cedilha é gente, não é o mês
const pareceNome=(t,r)=>!/[?\d@]/.test(t)&&lerNome(t).split(/\s+/).length<=5&&lerNome(t).length>1&&(!r||DIZNOME.test(t)||/^\s*(?:sou o )?marco\b/i.test(t));
// "3 dias" muda a quantidade a partir da entrada que já foi dita
function quantos(s,a){
  const m=a&&s.match(new RegExp("\\b(\\d{1,2}|"+NUMS+")\\s+(noite|dia)s?\\b"));if(!m)return;
  const n=(NUM[m[1]]||+m[1])-(m[2]==="dia"?1:0);if(n<0)return;
  const b=A.mais(a,n);if(!n){const x=A.ver(a,a);return x?(livreEm(x,true),true):undefined}
  return responderData({a,b}),true;
}
// o dia e a hora da chave, juntos ou um de cada vez: "dia 12 às 15h", "um dia antes", "às 3 da tarde"
function lerChave(t,s){
  if(/\?|@/.test(t)||/\d+ (pesso|adult|amig)/.test(s)||lerFone(t).length>5&&!/[a-z]/i.test(t))return;
  const x=acheHora(s)||(modo==="f_hora"&&(h=>h&&{h,r:""})(lerHora(s))),r=x?x.r:s,so=!/\//.test(r)&&!MES.some(m=>r.includes(m))&&r.match(/^\D*(\d{1,2})\D*$/),
    // "dia 24" sem o mês é o dia 24 da reserva, e não o próximo do calendário
    d=so?(modo==="f_dch"||/\bdia\b/.test(r))&&{a:[datasR.a,antes()].find(v=>v.getDate()===+so[1])||0}:lerData(r);
  const semana=v=>new RegExp("\\b"+limpa(DIAS[v.getDay()])+"\\b").test(r);let v="";
  if(/vespera|\bantes\b|anterior/.test(r)||d&&+d.a===+antes()||semana(antes()))v="1";
  else if(d&&+d.a===+datasR.a||semana(datasR.a)||/entrada|mesmo dia|no dia|nesse dia|chegada|chegar/.test(r)||!x&&SIM.test(r))v="0";
  else if(d)return pergunta("dch","A chave é entregue no dia da entrada ou um dia antes. ");
  if(!v&&!x){
    if(/\b(manha|tarde|noite|cedo)\b/.test(s)||modo==="f_hora"&&/^\D*\d+\D*$/.test(s))return pergunta(modo.slice(2),"Me diz a hora certinha, por exemplo 14h. ");
    return;
  }
  if(v==="1"&&!vespera()){if(x)hora=x.h;dch="0";return hora?proxima("Um dia antes não dá, então a chave fica para o dia da entrada, "+diaTxt(datasR.a)+", às "+hora+". "):pergunta("hora","Um dia antes não dá, então a chave fica para o dia da entrada. ")}
  if(v)dch=v;if(x)hora=x.h;
  if(PERG.dch.tem()&&hora){
    if(+diaChave()===+A.hoje&&+hora.slice(0,2)<=new Date().getHours()){hora="";return pergunta("hora","Esse horário já passou. ")}
    return proxima("Anotado! Chave "+noDia(diaChave())+", às "+hora+". A gente confirma o horário no WhatsApp.\n\n"),true;
  }
  return proxima("Anotado"+(x?", "+hora:"")+"! "),true;
}
// "pix", "vou querer no pix mesmo", "3x", "em três vezes no cartão". Pergunta ou frase com "não" não escolhe nada, porque dali já vai para o WhatsApp
function lerPag(t,s){
  if(PERGUNTA.test(limpa(t).trim())&&!/^pode (ser|mandar)\b/.test(s)||/\bnao\b/.test(s)||s.split(" ").length>10)return"";
  const c=/cartao|credito|parcel/.test(s),p=/\bpix\b/.test(s),m=s.match(new RegExp("\\b(\\d{1,2}|"+NUMS+") ?(?:x|vez|vezes)\\b"));
  if(p&&c)return"";if(p)return"pix";
  if(m){const n=NUM[m[1]]||+m[1];return n===1&&!c&&forma!=="cartao"?"1":n>=1&&n<=A.MAXV?"c"+n:"x"}
  return c?"cartao":/a vista/.test(s)?"1":/\b(sinal|30 ?%?)\b/.test(s)?"pix":"";
}
const ETAPA={
  // as perguntas da reserva; o que não parece resposta segue adiante e é tratado como dúvida
  f_nome(t,s){
    if(/prefiro nao|nao (quero|vou) (dizer|falar)/.test(s)||NAO.test(s)){if(ativa)return pergunta("nome","Preciso de um nome para fazer a reserva. ");pulou=true;return seguir("Sem problema! "),true}
    if(SIM.test(s))return pergunta("nome");
    if(acheHora(s)||!pareceNome(t,entende(t,true)))return;return guardaDado("nome",lerNome(t),"Prazer, "+lerNome(t).split(" ")[0]+"! 😊 ");
  },
  f_tel(t){
    const d=lerFone(t);
    if(d.length===10||d.length===11)return guardaDado("tel",d);
    if(lerData(t))return;if(d.length>4||d&&/^[\d\s().+-]+$/.test(t))return pergunta("tel","Esse número parece incompleto. Preciso do DDD e do número inteiro. ");
  },
  f_mail(t,s){
    const m=t.match(/[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@.,;<>]{2,}/);if(m)return guardaDado("mail",m[0].replace(/[!?)]+$/,""));
    if(/nao (tenho|uso|lembro|sei)|sem e.?mail/.test(s))return guardaDado("mail","não tem","Sem problema! ");
    if(/@/.test(t)||!/\s/.test(t)&&!entende(t,true))return pergunta("mail","Esse e-mail parece incompleto. Tem que ser tipo voce@exemplo.com. ");
  },
  f_pess(t,s){
    if(/[?%]/.test(t)||lerData(t)||acheHora(s))return;let n=0,m;
    if(/^(so )?(eu e )?(o |um |minha |meu )?(casal|esposa|marido|namorad[oa])$/.test(s))n=2;
    else if(m=s.match(new RegExp("\\beu e (?:mais )?(\\d{1,2}|"+NUMS+")\\b")))n=(NUM[m[1]]||+m[1])+1;
    else{
      const l=[...s.matchAll(new RegExp("\\b(\\d{1,3}|"+NUMS+")\\b(?:\\s+(pessoa|adult|crianc|amig|convidad|homem|homens|mulher))?","g"))],c=l.filter(x=>x[2]);
      if(l.length&&s.split(" ").length<=10)n=(c.length?c:l.slice(0,1)).reduce((a,x)=>a+(NUM[x[1]]||+x[1]),0);
    }
    if(!n)return;return n>10?pergunta("pess","A casa recebe até 10 pessoas. 😕 "):guardaDado("pess",n);
  },
  f_dch:lerChave,f_hora:lerChave,
  f_forma(t,s){
    const p=lerPag(t,s);
    if(p==="1")return pergunta("forma","À vista pode ser no Pix, com 15% de desconto, ou no cartão em 1x. ",true);
    if(p==="x"){forma="cartao";return pergunta("pag","No cartão dá para dividir em até "+A.MAXV+"x. ",true)}
    if(p==="cartao")return guardaDado("forma","cartao","");
    if(p)return guardaDado("pag",p);
    if(/^nao (quero )?(no )?pix$/.test(s))return guardaDado("forma","cartao","");
  },
  f_pag(t,s){
    const m=s.match(new RegExp("^(?:em |de |quero |por )*(\\d{1,2}|"+NUMS+")$")),p=lerPag(t,m?m[1]+" x":s);
    if(p==="x")return pergunta("pag","No cartão dá para dividir em até "+A.MAXV+"x. ",true);
    if(p==="cartao")return pergunta("pag","",true);
    if(p)return guardaDado("pag",p==="1"?"c1":p);
  },
  corrige(t,s){if(SIM.test(s)||NAO.test(s))return proxima(),true;return qualDado(s)||(noFim()?ETAPA.f_forma(t,s):undefined)},
  reenvia(t,s){if(SIM.test(s)||/tent|envia|manda/.test(s))return envia(),true},
  proposta(t,s){
    if(SIM.test(s)||/^(quero|pode|vou|sim).*\breserv/.test(s)&&!lerData(t))return aceita(oferta),true;
    if(NAO.test(s))return ativa?proxima("Tudo bem, fica como estava. "):quer?pedeData("Sem problema! "):menu("Tudo bem! Se quiser ver outra data, é só me escrever. 😊"),true;
    return/\?/.test(t)?undefined:quantos(s,oferta.a);
  },
  datas(t,s){
    const m=ofertas.length&&s.match(/^(?:(?:eu|quero|pode|ser|vou|querer|fico|com|prefiro)\s+)*(?:o|a|os|as|no|na)?\s*(primeir|segund[oa]$|segundo|terceir|quart[oa]$|ultim)/);
    if(m){const i={pri:0,seg:1,ter:2,qua:3,ult:ofertas.length-1}[m[1].slice(0,3)];if(ofertas[i])return livreEm(ofertas[i],true),true}
    if(ofertas.length===1&&SIM.test(s))return livreEm(ofertas[0],true),true;
    if(ativa&&NAO.test(s))return proxima("Tudo bem, os dias ficam como estavam. "),true;
  },
  saida(t,s){
    let b=null,m;
    if(m=s.match(/^(?:(?:ate|o|no|dia|ao|fico|vou|saio|quero)\s+)*(\d{1,2})$/)){const d=+m[1],mm=entrada.getMonth()+(d<entrada.getDate()?1:0);b=new Date(entrada.getFullYear(),mm,d);if(b.getDate()!==d||b-entrada>15*864e5)b=null}
    else if(quantos(s,entrada))return true;
    else if(/so (esse|um|o) dia|mesmo dia/.test(s))b=entrada;
    else{const d=lerData(t);if(d&&!d.mes&&!d.ruim&&+d.a===+d.b)b=d.b}
    if(!b||b<entrada)return;
    if(+b===+entrada){const x=A.ver(b,b);return x?(livreEm(x,true),true):undefined}
    return responderData({a:entrada,b}),true;
  }
};
$("vF").addEventListener("submit",e=>{
  e.preventDefault();let t=inp.value.trim();if(!t||enviando)return;inp.value="";eu(t);
  // mês escrito errado: "3 a 6 de janero"
  if(/\d/.test(t)&&!/@/.test(t)){const c=conserta(limpa(t),MES);if(c!==limpa(t))t=c+(/\?/.test(t)&&!/\?/.test(c)?"?":"")}
  const s=limpa(t).replace(/[,.!?]+/g," ").replace(/\s+/g," ").trim();
  pausa=false;duvida=PERGUNTA.test(limpa(t).trim());
  if((ativa||quer)&&PARA.test(s))return desiste();
  if(muda(t,s))return;
  if(ETAPA[modo]&&ETAPA[modo](t,s))return perdida=0;
  // só os números dos dias, sem mês: "12 a 14", "12, 13 e 14"; vale o próximo
  if(/^\d{1,2}(\s*(a|e|ate|ao|-)?\s*\d{1,2})*$/.test(s)&&s.length<30)t="dia "+(s.match(/\d+/g).length>1?s.match(/\d+/g)[0]+" a "+s.match(/\d+/g).pop():s);
  if(!nome&&DIZNOME.test(t)&&pareceNome(t)){nome=lerNome(t);if(!entende(t,true))return vic("Prazer, "+primeiro()+"! 😊 Como posso ajudar?")}
  // "10 a 12 de janeiro para 8 pessoas": guarda as pessoas também
  const n=limpa(t).match(/\b(\d{1,2})\s*(?:pessoas|adultos|convidad|amigos)/);if(n&&+n[1]<=10&&lerData(t))pess=+n[1];
  // "quero reservar dia 19 a 21": já é a reserva, não só uma pergunta sobre a data
  if(!duvida&&/\b(reserv|alug|agend)(ar|a|o)\b/.test(s)&&lerData(t))quer=true;
  const r=entende(t);
  if(!r&&!quer&&!ativa){if(SIM.test(s))return reservar();if(NAO.test(s))return menu("Tudo bem! Se precisar, é só me escrever. 😊")}
  pausa=quer||ativa||modo==="proposta";
  if(r)perdida=0;
  try{r?r():naoSei(t)}finally{pausa=false}
});

// ----- a página da Vic (vic.html): ?reservar começa a reserva; ?entrada=2027-01-08&saida=2027-01-10 já traz a data tocada no site -----
// quem volta ao site e entra de novo não precisa repetir os dados; some quando a aba é fechada
addEventListener("pagehide",()=>{try{sessionStorage.setItem("vic",JSON.stringify({nome,mail,tel,feita}))}catch(e){}});
$("vicX").addEventListener("click",e=>{if(document.referrer.startsWith(location.origin+"/")&&history.length>1){e.preventDefault();history.back()}});
// com o teclado aberto, a conversa ocupa só a parte que dá para ver. O iPhone também empurra a tela para cima (offsetTop), e a conversa acompanha
if(window.visualViewport){
  const v=visualViewport;let alt=0;
  const cabe=()=>{
    if(v.scale>1.01)return;
    const aberto=Math.max(innerHeight,document.documentElement.clientHeight)-v.height>120;
    tela.classList.toggle("tecl",aberto);
    tela.style.height=aberto?v.height+"px":"";
    tela.style.transform=aberto?"translateY("+v.offsetTop+"px)":"";
    if(!aberto&&alt)scrollTo(0,0);
    const h=aberto?v.height:0;if(h!==alt){alt=h;desce()}
  };
  v.addEventListener("resize",cabe);v.addEventListener("scroll",cabe);
  // o iPhone às vezes termina de mexer na tela sem avisar
  ["focus","blur"].forEach(e=>inp.addEventListener(e,()=>{setTimeout(cabe,150);setTimeout(cabe,450)}));
}
async function comeca(){
  let g={};try{g=JSON.parse(sessionStorage.getItem("vic"))||{}}catch(e){}
  nome=g.nome||"";mail=g.mail||"";tel=g.tel||"";feita=g.feita||null;
  const p=new URLSearchParams(location.search),e=p.get("entrada"),f=p.get("saida"),oi=nome?"Oi de novo, "+primeiro()+"! 😊 ":"Oi! Que bom ter você aqui. 😊 Eu sou a Vic, assistente virtual do Sítio Pascoal. ";
  if(mouse)inp.focus();
  if(!p.has("reservar")&&!e)return menu(oi+"Pode me escrever o que você quer saber sobre a casa.");
  quer=true;let aviso="";
  if(e||nome){
    // precisa da agenda para saber se a data está livre; enquanto ela carrega, mostra que está digitando
    const d=document.createElement("div");d.className="vm b typing";d.textContent="•••";log.append(d);enviando=true;
    await A.quando;enviando=false;d.remove();
    const dia=t=>/^\d{4}-\d\d-\d\d$/.test(t||"")?new Date(+t.slice(0,4),+t.slice(5,7)-1,+t.slice(8)):null,a=dia(e),b=dia(f);
    if(a&&b&&A.pronta()){oferta=A.pacotes().find(x=>x.livre&&+x.a===+a&&+x.b===+b)||(b>=a&&nDias({a,b})<=31?A.ver(a,b):null);if(!oferta)aviso="Essa data não está mais livre, mas a gente acha outra.\n\n"}
  }
  if(nome)return seguir(oi+aviso);
  pergunta("nome",oi+(oferta?"Vamos reservar "+(oferta.nome?"o ":"")+nomeDt(oferta)+"?\n\n":aviso||"Vamos reservar a casa!\n\n"));
}
window.VIC={entende,lerData,lerFone,acheHora};
comeca();
})();
