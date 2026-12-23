// Vic, assistente do Sítio Pascoal: conversa em tela própria, tira dúvidas, mostra o calendário, diz os valores e manda o pedido pronto para o WhatsApp.
// As respostas são prontas. O que ela não sabe vira uma pergunta anotada, que segue junto com o pedido, sem inventar nada sobre a casa.
(function(){
const A=window.AGENDA,$=id=>document.getElementById(id);
const dlg=$("vic"),log=$("vLog"),q=$("vQ"),inp=$("vIn"),btn=$("vicOpen"),cal=$("vCal"),fic=$("vFicha"),guarda=cal&&cal.parentNode;
if(!A||!dlg||!dlg.showModal){if(btn)btn.hidden=true;return}
const calmo=matchMedia("(prefers-reduced-motion:reduce)").matches;
const brl=A.brl,WA="https://wa.me/5585986812394?text=";
const wa=t=>WA+encodeURIComponent("Olá! Falei com a Vic no site do Sítio Pascoal"+(nome?". Meu nome é "+nome:"")+". "+t);
let nome="",modo="",vez=0;
// a reserva que está sendo montada
let datasR=null,pess=0,perguntas=[],ativa=false,pausa=false,enviando=false,entrada=null,feita=null;
// data escolhida na página, esperando a pessoa dizer o nome para ouvir o valor; quer = veio para reservar
let pendente=null,quer=false;

// ----- conversa -----
const desce=()=>{log.scrollTop=1e6};
function eu(t){const d=document.createElement("div");d.className="vm u";d.textContent=t;log.append(d);desce()}
// cartao é o calendário ou a ficha, que aparece logo abaixo da fala
function vic(t,itens,cartao){
  // dúvida no meio da reserva: responde e oferece voltar de onde parou
  if(pausa)itens=[CONT,...(itens||[]).filter(i=>i!==DATAS&&i.c!=="go")];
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
  q.replaceChildren(...l.map(i=>{
    const e=document.createElement(i.href?"a":"button");e.textContent=i.t;if(i.c)e.className=i.c;
    if(i.href){e.href=i.href;e.target="_blank";e.rel="noopener"}else{e.type="button";e.onclick=()=>{if(!i.mudo)eu(i.t);i.f()}}
    return e;
  }));
}
function espera(m,dica){modo=m;inp.placeholder=dica;if(m==="datas"||m==="proposta"||m==="saida")etapa(0);else if(m==="ficha")etapa(1)}
// mostra em que parte da reserva a pessoa está; -1 esconde
function etapa(n){const p=$("vPassos");p.hidden=n<0;[...p.children].forEach((l,i)=>{l.className=i<n?"feito":"";if(i===n)l.setAttribute("aria-current","step");else l.removeAttribute("aria-current")})}

const VOLTA={t:"Ver outras opções",c:"back",f:()=>menu()};
const ZAP=(t,msg)=>({t:t||"Falar no WhatsApp",c:"wide",href:wa(msg||"Tenho uma dúvida.")});
// dúvida que a Vic não sabe: quem responde é o Paulo Victor, no WhatsApp do site
const PAULO=t=>({t:"Perguntar ao Paulo Victor",c:"wide",href:WA+encodeURIComponent("Olá, Paulo Victor! Falei com a Vic no site do Sítio Pascoal"+(nome?". Meu nome é "+nome:"")+". "+(t?"Minha dúvida: "+t:"Quero falar com você."))});
const DATAS={t:"Ver datas livres",f:()=>datas()};
const CONT={t:"Continuar a reserva",c:"go",f:()=>pendente?seguir():ficha(datasR)};
const DUVIDA={t:"Tenho uma dúvida",c:"back",f:()=>menu("Pode perguntar! Toca numa opção ou escreve sua dúvida.")};
const FERIADOS={t:"Feriados",f:()=>pacotes()};
const RESERVAR={t:"Quero reservar",c:"go",f:()=>pedeData()};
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
// nos botões vai só a data: o valor a Vic diz depois que a pessoa escolhe os dias
const opData=s=>({t:dt(s),c:"wide",f:()=>proposta(s)});
const OUTROS={t:"Escolher no calendário",c:"wide",f:()=>pedeData()};
const SEGUE={t:"Continuar com estes dias",c:"go",f:()=>{const m=A.marcada();m?ficha(m):vic("Falta marcar o dia da saída no calendário. 😊",[DUVIDA],cal)}};
// o calendário avisa aqui quando a escolha muda
function marcou(m){if(!pausa&&!enviando)botoes(m?[SEGUE,DUVIDA]:[FERIADOS,{...DUVIDA,c:""}])}
function pedeData(pre){
  if(!A.pronta())return semAgenda();
  pendente=null;espera("datas","Ou escreva: 10 a 12 de janeiro");A.marcar(null);
  vic((pre||"")+"Quais dias você quer? Marca no calendário a entrada e a saída. Pode ser quantos dias quiser, e o valor aparece na hora.",[FERIADOS,{...DUVIDA,c:""}],cal);
}
function datas(de,ate,titulo){
  if(!A.pronta())return semAgenda();
  if(!pausa)espera("datas","Ou escreva: 10 a 12 de janeiro");
  const l=A.fds(de||A.hoje,ate,4);
  if(!l.length)return vic((titulo?"Em "+titulo+" não":"Não")+" achei fim de semana livre. Se quiser dias de semana, olha no calendário.",[...(titulo?[{t:"Ver os próximos livres",c:"wide",f:()=>datas()}]:[]),OUTROS,VOLTA]);
  vic((titulo?"Em "+titulo+", estes":"Estes")+" fins de semana estão livres, de sexta a domingo. Escolhe um que eu te digo o valor, ou marca outros dias no calendário.",[...l.map(opData),OUTROS,{...FERIADOS,c:"wide"},VOLTA]);
}
function pacotes(so){
  if(!A.pronta())return semAgenda();
  const l=A.pacotes().filter(p=>!so||so(p));
  if(!l.length)return vic("Esse feriado ainda não está aberto na agenda. Quer ver outra data?",[DATAS,{t:"Outros feriados",f:()=>pacotes()},VOLTA]);
  const livres=l.filter(p=>p.livre),oc=l.filter(p=>!p.livre).map(p=>p.nome);
  if(so&&l.length===1&&livres.length)return proposta(livres[0]);
  if(!livres.length)return vic((oc.length>1?"Esses pacotes já estão reservados":"O pacote de "+oc[0]+" já está reservado")+". 😕 Quer ver outra data?",[DATAS,{t:"Outros feriados",f:()=>pacotes()},VOLTA]);
  vic("Nos feriados a casa é alugada só no pacote inteiro."+(oc.length?" Já reservado: "+oc.join(", ")+".":"")+" Estes estão livres. Escolhe um que eu te digo o valor:",[...livres.map(p=>({t:p.nome+" · "+dt(p),c:"wide",f:()=>proposta(p)})),VOLTA]);
}
// depois do nome: diz o valor da data que a pessoa tocou, abre o calendário ou tira dúvidas
function seguir(pre){return pendente?proposta(pendente,pre):quer?pedeData(pre):menu((pre||"")+"Como posso ajudar? Toca numa opção ou escreve a sua dúvida.")}
const contas=v=>"Casa inteira: "+brl(v)+"\nNo Pix, com 5% de desconto: "+brl(A.noPix(v))+" (sinal de 30%: "+brl(A.sinal(v))+")\nTudo de uma vez no Pix, com 15% de desconto: "+brl(A.avista(v));
function proposta(s,pre){
  pausa=false;pendente=null;espera("proposta","Escreva sim, outra data ou dúvida");A.marcar(s);
  vic((pre||"")+"Está livre! 🎉\n"+(s.nome?"Pacote de "+s.nome+": ":"")+dt(s)+", "+noites(s)+".\n\nA casa inteira fica "+brl(s.v)+". No Pix cai para "+brl(A.noPix(s.v))+", e pagando tudo de uma vez, "+brl(A.avista(s.v))+".\n\nQuer reservar? Se preferir outros dias, marca no calendário.",[SEGUE,DUVIDA],cal);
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
    return vic("Essa data pega o pacote de "+pk.nome+" ("+dt(pk)+"), que é alugado só inteiro"+(pk.livre?". Quer ver o valor do pacote?":" e já está reservado. 😕"),[...(pk.livre?[{t:"Ver o pacote inteiro",c:"wide",f:()=>proposta(pk)}]:[]),DATAS,OUTROS,VOLTA]);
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
  vic("O dia "+A.umDia(a)+" está livre. 😊 "+(w?"O fim de semana inteiro não está. ":"")+"Já marquei como entrada. Agora toca no dia da saída.",[FERIADOS,{...DUVIDA,c:""}],cal);
}
function ocupado(a){
  if(!pausa)espera("datas","Ou escreva: 10 a 12 de janeiro");
  const l=A.fds(a,null,3);
  vic("Essa data já tem reserva. 😕"+(l.length?" Os fins de semana livres mais próximos depois dela são:":""),[...l.map(opData),OUTROS,VOLTA]);
}

// ----- a ficha: a pessoa preenche tudo e o pedido vai pronto para o WhatsApp -----
const foneBonito=d=>"("+d.slice(0,2)+") "+d.slice(2,-4)+"-"+d.slice(-4);
const primeiro=()=>nome?nome.split(" ")[0]:"";
const DIAS=["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
const data=d=>String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0");
for(let i=1;i<=10;i++)$("fPess").append(new Option(i+(i>1?" pessoas":" pessoa"),i));
$("fTel").oninput=e=>{const v=lerFone(e.target.value).slice(0,11);e.target.value=v.length>6?foneBonito(v):v.length>2?"("+v.slice(0,2)+") "+v.slice(2):v};
function ficha(s,pre){
  datasR=s;ativa=true;pausa=false;pendente=null;espera("ficha","Tem dúvida? Escreva aqui");
  $("fResumo").textContent=(s.nome?"Pacote de "+s.nome+": ":"")+dt(s)+", "+noites(s)+" · "+brl(s.v).replace(" ","\u00a0");
  $("fSinal").textContent="Só o sinal agora: "+brl(A.sinal(s.v))+". O total fica "+brl(A.noPix(s.v))+", com 5% de desconto.";
  $("fTudo").textContent="Tudo de uma vez: "+brl(A.avista(s.v))+", com 15% de desconto.";
  $("fDica").textContent="A chave é entregue no dia da entrada, "+DIAS[s.a.getDay()]+" "+data(s.a)+". A gente confirma o horário no WhatsApp.";
  if(nome&&!$("fNome").value)$("fNome").value=nome;if(pess)$("fPess").value=pess;
  $("fErr").hidden=true;
  vic(pre||(primeiro()?primeiro()+", falta":"Falta")+" pouco! 😊 Preenche seus dados aqui embaixo. Depois eu seguro a data e deixo a mensagem pronta no WhatsApp, com tudo explicado.",[{t:"Mudar os dias",f:()=>proposta(datasR)},{...DUVIDA,c:""}],fic);
}
function desiste(){etapa(-1);ativa=false;pendente=null;datasR=null;A.marcar(null);menu("Sem problema! Não reservei nada. Se quiser ver outra data ou tirar uma dúvida, estou aqui. 😊")}
function pedido(s,f,r,v){
  const l=["Olá! Fiz uma pré-reserva com a Vic no site do Sítio Pascoal.","",
    "*AGENDAMENTO*","Código: "+r.codigo,...(s.nome?["Pacote: "+s.nome]:[]),
    "Entrada: "+DIAS[s.a.getDay()]+", "+data(s.a)+"/"+s.a.getFullYear(),"Saída: "+DIAS[s.b.getDay()]+", "+data(s.b)+"/"+s.b.getFullYear(),
    "Período: "+nDias(s)+(nDias(s)>1?" dias, ":" dia, ")+noites(s),"Horário para pegar a chave do sítio: "+f.hora+", no dia "+data(s.a),"Pessoas: "+f.pess,"",
    "*MEUS DADOS*","Nome: "+f.nome,"WhatsApp: "+foneBonito(f.tel),"E-mail: "+f.mail,"",
    "*VALORES*","Casa inteira: "+brl(v)];
  if(f.pag==="tudo")l.push("Quero pagar tudo de uma vez no Pix, com 15% de desconto","Valor a pagar agora: "+brl(A.avista(v)));
  else l.push("Quero pagar o sinal no Pix, com 5% de desconto no total","Total com o desconto: "+brl(A.noPix(v)),"Sinal a pagar agora (30%): "+brl(A.sinal(v)),"Restante antes da entrada: "+brl(A.noPix(v)-A.sinal(v)));
  if(perguntas.length)l.push("","*MINHAS PERGUNTAS*",...perguntas);
  l.push("","Pode me mandar a chave Pix e confirmar o horário?");
  return WA+encodeURIComponent(l.join("\n"));
}
fic.addEventListener("submit",async e=>{
  e.preventDefault();if(enviando||!datasR)return;
  const f={nome:$("fNome").value.trim().replace(/\s+/g," "),tel:lerFone($("fTel").value),mail:$("fMail").value.trim(),pess:+$("fPess").value,hora:$("fHora").value,pag:fic.elements.fPag.value};
  const err=$("fErr"),falta=(id,t)=>{err.textContent=t;err.hidden=false;if(id)$(id).focus()};err.hidden=true;
  if(f.nome.length<2)return falta("fNome","Escreve o seu nome.");
  if(f.tel.length<10||f.tel.length>11)return falta("fTel","Confere o WhatsApp: precisa do DDD e do número completo.");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(f.mail))return falta("fMail","Confere o e-mail, tipo voce@exemplo.com.");
  if(!f.pess)return falta("fPess","Escolhe quantas pessoas vão.");
  if(!f.hora)return falta("fHora","Escolhe a hora que você quer pegar a chave.");
  const s=datasR,b=$("fBtn");enviando=true;b.disabled=true;b.textContent="Segurando sua data…";
  nome=f.nome;pess=f.pess;
  try{
    const obs=("Pela Vic · "+f.pess+(f.pess>1?" pessoas":" pessoa")+" · chave às "+f.hora+" · "+f.mail+" · vai pagar "+(f.pag==="tudo"?"tudo de uma vez":"o sinal")+(perguntas.length?" · Perguntas: "+perguntas.join(" / "):"")).slice(0,500);
    const r=await A.reservar(s,f.nome,f.tel,obs),v=r.valor!=null?r.valor:s.v;
    feita=pedido(s,f,r,v);A.feita();ativa=false;datasR=null;perguntas=[];guarda.append(cal,fic);espera("menu","Escreva sua dúvida ou uma data");etapa(2);
    // o navegador pode não deixar abrir sozinho; o botão verde faz o mesmo
    const j=window.open(feita,"_blank");if(j)j.opener=null;
    vic("Prontinho, "+primeiro()+"! 🎉 Sua data está segura até "+r.ate+".\nCódigo: "+r.codigo+"\n\nA mensagem com seus dados, os dias, os valores e o horário da chave já está pronta. "+(j?"Se o WhatsApp não abriu, toca no botão abaixo.":"Toca no botão abaixo para abrir o WhatsApp.")+" Lá é só apertar em enviar, e a gente te passa a chave Pix de "+brl(f.pag==="tudo"?A.avista(v):A.sinal(v))+".",[{t:"Enviar no WhatsApp",c:"go",href:feita},VOLTA]);
  }catch(x){
    if(!x.negocio){falta("","Não consegui enviar agora. Pode ser a internet. Tenta de novo.");
      botoes([ZAP("Pedir direto no WhatsApp","Quero reservar "+dt(s)+", para "+f.pess+(f.pess>1?" pessoas":" pessoa")+". Quero pegar a chave às "+f.hora+". Meu WhatsApp é "+foneBonito(f.tel)+" e meu e-mail é "+f.mail+"."),{t:"Mudar os dias",f:()=>proposta(datasR)},{...DUVIDA,c:""}])}
    else if(/pré-reservas em aberto/.test(x.message))vic("Você já tem pré-reservas esperando pagamento com esse WhatsApp. Confirma uma delas com a gente antes de fazer outra.",[ZAP("Falar no WhatsApp","Já tenho pré-reservas em aberto e quero confirmar."),VOLTA]);
    else if(/WhatsApp com DDD/.test(x.message))falta("fTel","Esse WhatsApp não passou. Confere o número com DDD.");
    else if(/Informe seu nome/.test(x.message))falta("fNome","Esse nome não passou. Confere para mim?");
    else{ativa=false;datasR=null;enviando=false;await A.recarregar();pedeData(x.message+(/[.!]$/.test(x.message)?"":".")+" Seus dados eu já guardei. ")}
  }finally{enviando=false;b.disabled=false;b.textContent="Enviar para o WhatsApp"}
});

// ----- respostas sobre a casa: só o que o dono confirmou -----
function precos(){
  const s=datasR||pendente||A.marcada();
  if(s)return vic("Para "+dt(s)+":\n\n"+contas(s.v)+"\n\nÉ o valor da casa toda, e não por pessoa.",[...(datasR?[]:[{t:"Quero reservar",c:"go",f:()=>ficha(s)}]),DATAS,VOLTA]);
  pedeData("O valor é da casa inteira, e não por pessoa. Ele depende dos dias e da época do ano. No Pix tem 5% de desconto, e pagando tudo de uma vez, 15%.\n\n");
}
const curta=(t,...b)=>()=>vic(t,[...(b.length?b:[DATAS]),VOLTA]);
const fotos={t:"Ver as fotos",mudo:true,f:()=>ir("fotos")};
const desconto=curta("Tem sim! 😊\n• Pagando no Pix: 5% de desconto.\n• Pagando tudo de uma vez no Pix: 15% de desconto.\n\nMe diz os dias que eu já mostro quanto fica.",RESERVAR,DATAS);
const pagar=curta("O pagamento é no Pix, e tem duas formas:\n\n• Só o sinal: você paga 30% agora para confirmar e o restante antes da entrada. O total sai com 5% de desconto.\n• Tudo de uma vez: 15% de desconto.\n\nPara reservar:\n1. Marca os dias no calendário e vê o valor.\n2. Preenche a ficha com nome, WhatsApp, e-mail e a hora de pegar a chave.\n3. Eu seguro a data por 24h e deixo a mensagem pronta no WhatsApp.\n4. Você envia, recebe a chave Pix e paga. Pronto, está confirmado!",RESERVAR);
const chave=curta("Na ficha da reserva você escolhe a hora que quer pegar a chave do sítio, no dia da entrada. Esse horário vai junto com o seu pedido, e a gente confirma no WhatsApp.\n\nO horário da saída também é combinado por lá. 🔑",RESERVAR,DATAS);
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
  if(n&&!ativa){pess=n;return pedeData("Anotado, "+n+(n>1?" pessoas":" pessoa")+"! "+(n<7?"A casa é pensada para 7 a 10, e o valor é o mesmo com menos gente. A gente confirma isso no WhatsApp, antes do pagamento.\n\n":""))}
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
const FERIADO=[[/\bnatal\b/,/natal/],[/reveillon|\bano novo|\bvirada\b/,/reveillon|ano novo/],[/carnaval/,/carnaval/],[/semana santa|pascoa\b|sexta.feira santa/,/santa|pascoa/]];
const REGRAS=[
  [/desconto|promoc|mais barato|abaixa|negoci|melhor preco/,desconto],
  [/cancel|desist|remarc|reembols|devolv|estorno/,naoSei],
  [/cartao|parcel|boleto|dinheiro|credito|debito/,curta("O pagamento é no Pix: 30% de sinal para confirmar e o restante antes da entrada. No Pix tem 5% de desconto, e pagando tudo de uma vez, 15%. Se precisar de outra forma, pergunta para a gente no WhatsApp.")],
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
  if(/sao jose|corpus christi/.test(s))return()=>vic("São José e Corpus Christi não têm pacote: a conta é por dia, como nos outros. Me escreve a entrada e a saída que eu te digo o valor.",[DATAS,VOLTA]);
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
const SIM=/^(sim|s|ok|okay|quero|claro|pode|bora|isso|beleza|blz|certo|confirm\w*|reserv\w*|ta|tudo|continu\w*)( (sim|ser|quero|mesmo|certo|bom|reservar|confirmar|por favor|essa|esse|tudo certo))*$/;
const NAO=/^(nao|n)( (quero|agora|ainda|obrigad[oa]|dizer|precisa))*$/;
const PARA=/^(quero )?(cancela\w*|desist\w*|parar|sair|deixa (pra la|para la)|esquece)( (a |minha )?(reserva|tudo|isso))?$/;
// é um nome? "Marco" sem cedilha é gente, não é o mês
const pareceNome=(t,r)=>!/[?\d]/.test(t)&&t.split(/\s+/).length<=6&&lerNome(t).length>1&&(!r||/^\s*(?:meu nome [eé] |me chamo |sou o )?marco\b/i.test(t));
// o que fazer com a resposta em cada momento; devolve true quando entendeu
const ETAPA={
  proposta(t,s){if(SIM.test(s))return SEGUE.f(),true;if(NAO.test(s))return pedeData("Sem problema! "),true},
  datas(t,s){if(SIM.test(s)&&A.marcada())return SEGUE.f(),true},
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
  },
  ficha(t,s){if(SIM.test(s)||/^\S+@\S+$/.test(t)||lerFone(t).length>9&&!lerData(t))return ficha(datasR,"Para eu mandar tudo certinho, preenche na ficha aqui embaixo e toca em “Enviar para o WhatsApp”. 😊"),true}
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
    if(NAO.test(s)||/prefiro nao|nao (quero|vou) (dizer|falar)/.test(s))return seguir("Sem problema! ");
    if(r&&/^(oi+|ol[aá]|opa|bom dia|boa tarde|boa noite)[!.\s]*$/i.test(t))return vic("Oi! 😊 Como posso te chamar?",[SEMNOME]);
    // quem já chega perguntando recebe a resposta, sem precisar dizer o nome
    if(pareceNome(t,r)){nome=lerNome(t);return seguir("Prazer, "+primeiro()+"! 😊 ")}
    if(!pendente)espera("menu","Escreva sua dúvida ou uma data");
  }
  // "10 a 12 de janeiro para 8 pessoas": guarda as pessoas também
  const n=limpa(t).match(/\b(\d{1,2})\s*(?:pessoas|adultos|convidad|amigos)/);if(n&&+n[1]<=10&&lerData(t))pess=+n[1];
  if(!r&&SIM.test(s))return ativa&&datasR?ficha(datasR):pendente?seguir():pedeData();
  if(!r&&NAO.test(s))return menu("Tudo bem! Se precisar, é só escolher uma opção ou me escrever.");
  pausa=(ativa&&modo==="ficha")||(!!pendente&&modo==="nome");
  try{r?r():naoSei(t)}finally{pausa=false}
});
const SEMNOME={t:"Prefiro não dizer",c:"back",mudo:true,f:()=>seguir("Sem problema! ")};

// ----- a tela da Vic: tem endereço próprio (#vic), e o voltar do celular fecha -----
const OI="Oi! Que bom ter você aqui. 😊 Eu sou a Vic, assistente virtual do Sítio Pascoal. ";
const naVic=()=>!!(history.state&&history.state.vic);
// o voltar do navegador demora um pouco: enquanto ele não chega, abrir de novo não pode se confundir com ele
let voltando=false;
function mostra(){
  if(!naVic()&&!voltando)history.pushState({vic:1},"","#vic");
  if(!dlg.open)dlg.showModal();document.documentElement.classList.add("vic-on");btn.classList.add("hide","notip");
  if(matchMedia("(hover:hover)").matches)inp.focus();else $("vicX").focus();
}
function pedeNome(pre){espera("nome","Seu nome ou sua dúvida");vic(pre+"Como posso te chamar?",[SEMNOME])}
function abre(){
  mostra();
  if(log.children.length)return;
  pedeNome(OI);
}
// os botões de reservar da página: s é a data que a pessoa tocou
function agendar(s){
  const nova=!log.children.length;mostra();
  if(enviando)return;
  pausa=false;quer=true;
  if(!s)return nova?pedeNome(OI+"Eu mostro os valores e faço a sua reserva por aqui. "):ativa&&datasR?ficha(datasR):modo==="nome"?pedeNome(""):seguir();
  if(!nova)eu("Quanto fica "+(s.nome?"o pacote de "+s.nome+", ":"")+"de "+dt(s)+"?");
  pendente=s;
  if(nome||modo&&modo!=="nome")return proposta(s);
  pedeNome((nova?OI:"")+"Já te digo o valor "+(s.nome?"do pacote de "+s.nome:"de "+dt(s))+". ");
}
function fecha(){dlg.close()}
// só rola depois que o voltar chegou, senão o navegador devolve a página para onde estava
let destino="";
function rola(){const id=destino;destino="";if(id)setTimeout(()=>document.getElementById(id).scrollIntoView(),60)}
function ir(id){destino=id;fecha();if(!naVic()&&!voltando)rola()}
dlg.addEventListener("close",()=>{document.documentElement.classList.remove("vic-on");btn.classList.remove("hide");if(naVic()&&!voltando){voltando=true;history.back()}});
addEventListener("popstate",()=>{
  if(voltando){voltando=false;if(dlg.open&&!naVic())history.pushState({vic:1},"","#vic");else rola();return}
  if(naVic()){if(!dlg.open)abre()}else if(dlg.open)dlg.close()});
$("vicX").onclick=fecha;btn.onclick=abre;
document.querySelectorAll("[data-fala]").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();abre()}));
document.querySelectorAll("[data-vic]").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();agendar()}));
setTimeout(()=>btn.classList.add("notip"),9000);
// na abertura e no rodapé já existe um botão para falar com ela
{const vis=new Set(),io=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?vis.add(e.target):vis.delete(e.target));btn.classList.toggle("longe",vis.size>0)},{rootMargin:"-120px 0px -120px 0px"});document.querySelectorAll(".hero,footer").forEach(e=>io.observe(e))}

window.VIC={agendar,marcou,entende,lerData,lerFone};
// link direto para a conversa: sitio-pascoal.github.io/#vic
if(location.hash==="#vic"){if(!naVic())history.replaceState(null,"",location.pathname+location.search);abre()}
})();
