// Vic, assistente do Sítio Pascoal: tira dúvidas, vê datas e valores e faz a pré-reserva inteira na conversa.
// O WhatsApp entra na hora do pagamento, ou quando ela não consegue fechar sozinha (agenda fora do ar, mais de 15 dias, pedido de atendente).
// As respostas são prontas. O que ela não sabe vira uma pergunta anotada, que segue junto com o pedido, sem inventar nada sobre a casa.
(function(){
const A=window.AGENDA,$=id=>document.getElementById(id);
const dlg=$("vic"),log=$("vLog"),q=$("vQ"),inp=$("vIn"),btn=$("vicOpen");
if(!A||!dlg||!dlg.showModal){if(btn)btn.hidden=true;return}
const calmo=matchMedia("(prefers-reduced-motion:reduce)").matches;
const brl=A.brl,WA="https://wa.me/5585986812394?text=";
const wa=t=>WA+encodeURIComponent("Olá! Falei com a Vic no site do Sítio Pascoal"+(nome?". Meu nome é "+nome:"")+". "+t);
let nome="",modo="",vez=0;
// a reserva que está sendo montada: datas, pessoas, telefone e forma de pagar
let datasR=null,pess=0,tel="",pag="",perguntas=[],ativa=false,pausa=false,enviando=false,entrada=null,oferta=null,feita=null;
// data escolhida na página, esperando a pessoa dizer o nome para ouvir o valor
let pendente=null;

// ----- conversa -----
const desce=()=>{log.scrollTop=1e6};
function eu(t){const d=document.createElement("div");d.className="vm u";d.textContent=t;log.append(d);desce()}
function vic(t,itens){
  // dúvida no meio da reserva: responde e oferece voltar de onde parou
  if(pausa)itens=[CONT,...(itens||[]).filter(i=>i!==DATAS&&i.c!=="go")];
  const minha=++vez,d=document.createElement("div");d.className="vm b typing";d.textContent="•••";log.append(d);q.replaceChildren();desce();
  setTimeout(()=>{d.className="vm b";d.textContent=t.replace(/R\$ /g,"R$\u00a0");if(minha===vez)botoes(itens||[]);log.scrollTop=Math.min(log.scrollHeight,d.offsetTop-log.offsetTop-10)},calmo?0:480);
}
function botoes(l){
  q.replaceChildren(...l.map(i=>{
    const e=document.createElement(i.href?"a":"button");e.textContent=i.t;if(i.c)e.className=i.c;
    if(i.href){e.href=i.href;e.target="_blank";e.rel="noopener"}else{e.type="button";e.onclick=()=>{if(!i.mudo)eu(i.t);i.f()}}
    return e;
  }));
}
function espera(m,dica,teclado){modo=m;inp.placeholder=dica;inp.inputMode=teclado||"text"}
const VOLTA={t:"Ver outras opções",c:"back",f:()=>menu()};
const ZAP=(t,msg)=>({t:t||"Falar no WhatsApp",c:"wide",href:wa(msg||"Tenho uma dúvida.")});
const DATAS={t:"Ver datas livres",f:()=>datas()};
const CONT={t:"Continuar a reserva",c:"go",f:()=>pendente?seguir():passo()};
const DUVIDA={t:"Tenho uma dúvida",c:"back",f:()=>menu("Pode perguntar! Toca numa opção ou escreve sua dúvida.")};
function menu(t){
  espera("menu","Escreva sua dúvida ou uma data");
  vic(t||"Como posso ajudar? Toca numa opção ou escreve a data que você quer, tipo “10 a 12 de janeiro”.",[
    ...(feita?[{t:"Pagar pelo WhatsApp",c:"go",href:feita}]:[]),
    ativa||pendente?CONT:{t:feita?"Fazer outra reserva":"Quero reservar",c:feita?"wide":"go",f:()=>pedeData()},
    DATAS,{t:"Quanto custa",f:precos},{t:"Pacotes de feriado",f:()=>pacotes()},{t:"Como é a casa",f:casa},
    {t:"Pets, som e regras",f:regras},{t:"Onde fica",f:local},{t:"Como reservar e pagar",c:"wide",f:pagar}]);
}

// ----- datas e valores que estão na agenda -----
const semAgenda=()=>vic("Não consegui abrir a agenda agora. 😕 Me chama no WhatsApp que a gente confirma a data e o valor.",[ZAP("Perguntar no WhatsApp","Quero saber as datas livres."),VOLTA]);
// "8 a 10 de janeiro", ou só "8 de janeiro" quando é um dia
const dt=s=>+s.a===+s.b?A.umDia(s.a):A.porExtenso(s);
// nos botões vai só a data: o valor a Vic diz depois que a pessoa escolhe os dias
const opData=s=>({t:dt(s),c:"wide",f:()=>proposta(s)});
const noites=s=>{const n=Math.round((s.b-s.a)/864e5);return n?n+(n>1?" noites":" noite"):"sem pernoite"};
const OUTROS={t:"Quero outros dias",f:()=>pedeDias()};
function pedeData(pre){
  espera("datas","Ex.: 10 a 12 de janeiro");
  const l=A.pronta()?A.fds(A.hoje,null,3):[];
  vic((pre||"")+"Para que dias você quer a casa? "+(l.length?"Escolhe um fim de semana livre ou me escreve":"Me escreve")+" a entrada e a saída, tipo “10 a 12 de janeiro”.",[...l.map(opData),{t:"Feriados",f:()=>pacotes()},OUTROS,DUVIDA]);
}
function pedeDias(){
  espera("datas","Ex.: 10 a 12 de janeiro");
  vic("Me escreve o dia da entrada e o da saída, tipo “10 a 12 de janeiro”, que eu vejo se está livre e quanto fica.",[DATAS,{t:"Feriados",f:()=>pacotes()},VOLTA]);
}
function datas(de,ate,titulo){
  if(!A.pronta())return semAgenda();
  if(!pausa)espera("datas","Ex.: 10 a 12 de janeiro");
  const l=A.fds(de||A.hoje,ate,4);
  if(!l.length)return vic((titulo?"Em "+titulo+" não":"Não")+" achei fim de semana livre. Se quiser dias de semana, me escreve a entrada e a saída.",[...(titulo?[{t:"Ver os próximos livres",c:"wide",f:()=>datas()}]:[]),OUTROS,VOLTA]);
  vic((titulo?"Em "+titulo+", estes":"Estes")+" fins de semana estão livres, de sexta a domingo. Escolhe um que eu te digo o valor.",[...l.map(opData),OUTROS,{t:"Feriados",f:()=>pacotes()},VOLTA]);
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
// depois do nome: diz o valor da data que a pessoa tocou, ou pergunta os dias
function seguir(pre){const s=pendente;return s?proposta(s,pre):pedeData(pre)}
function proposta(s,pre){
  const v=s.v;pausa=false;pendente=null;oferta=s;espera("proposta","Sim, outra data ou dúvida");
  vic((pre||"")+"Está livre! 🎉\n"+(s.nome?"Pacote de "+s.nome+": ":"")+dt(s)+", "+noites(s)+".\n\nCasa inteira: "+brl(v)+"\nNo Pix, com 5% de desconto: "+brl(A.noPix(v))+" (sinal de 30%: "+brl(A.sinal(v))+")\nTudo de uma vez no Pix, com 15% de desconto: "+brl(A.avista(v))+"\n\nQuer reservar? Eu faço tudo com você por aqui.",
    [{t:"Quero reservar",c:"go",f:()=>reservar(s)},{t:"Ver outra data",f:()=>datas()},{t:"Tenho uma dúvida",f:DUVIDA.f}]);
}
function responderData(p){
  if(!A.pronta())return semAgenda();
  if(p.mes)return datas(p.a,p.b,p.nome);
  let {a,b}=p;
  if(p.ruim)return vic("Essa data não existe no calendário. 😅 Confere e me escreve de novo?",[DATAS,VOLTA]);
  if(a<A.hoje)return vic("Essa data já passou. Quer ver as próximas livres?",[DATAS,VOLTA]);
  if(b>A.fim)return vic("A agenda está aberta até "+A.umDia(A.fim)+" de "+A.fim.getFullYear()+". Para depois disso, fala com a gente no WhatsApp.",[ZAP("Perguntar no WhatsApp","Quero uma data mais para frente: "+dt(p)+"."),DATAS,VOLTA]);
  const pk=A.pacotes().find(x=>x.a<=b&&x.b>=a);
  if(pk){
    if(+pk.a===+a&&+pk.b===+b&&pk.livre)return proposta(pk);
    return vic("Essa data pega o pacote de "+pk.nome+" ("+dt(pk)+"), que é alugado só inteiro"+(pk.livre?". Quer ver o valor do pacote?":" e já está reservado. 😕"),[...(pk.livre?[{t:"Ver o pacote inteiro",c:"wide",f:()=>proposta(pk)}]:[]),DATAS,OUTROS,VOLTA]);
  }
  if((b-a)/864e5>14)return vic("Pelo site dá para reservar até 15 dias seguidos. Para ficar mais tempo, fala com a gente no WhatsApp.",[ZAP("Combinar no WhatsApp","Quero ficar mais de 15 dias: "+dt(p)+"."),OUTROS,VOLTA]);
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
  entrada=a;espera("saida","Ex.: dia "+A.mais(a,2).getDate());
  const l=[1,2,3].map(n=>A.ver(a,A.mais(a,n))).filter(Boolean),so=A.ver(a,a);
  vic("O dia "+A.umDia(a)+" está livre. 😊 "+(w?"O fim de semana inteiro não está. ":"")+"Até que dia você quer ficar?",[...l.map(s=>({t:"Até "+A.umDia(s.b),c:"wide",f:()=>proposta(s)})),...(so?[{t:"Só esse dia",c:"wide",f:()=>proposta(so)}]:[]),{t:"Ver outra data",c:"back",f:()=>datas()}]);
}
function ocupado(a){
  if(!pausa)espera("datas","Ex.: 10 a 12 de janeiro");
  const l=A.fds(a,null,3);
  vic("Essa data já tem reserva. 😕"+(l.length?" Os fins de semana livres mais próximos depois dela são:":""),[...l.map(opData),OUTROS,VOLTA]);
}

// ----- a reserva, uma pergunta de cada vez -----
const foneBonito=d=>"("+d.slice(0,2)+") "+d.slice(2,-4)+"-"+d.slice(-4);
const primeiro=()=>nome?nome.split(" ")[0]:"";
const nPess=()=>pess+(pess>1?" pessoas":" pessoa");
function reservar(s){datasR=s;ativa=true;passo()}
// faz a próxima pergunta que falta
function passo(pre){
  pre=pre||"";
  if(!datasR)return pedeData(pre);
  if(!nome){espera("rNome","Seu nome");return vic(pre+"Em nome de quem fica a reserva?")}
  if(!pess){espera("rPessoas","Quantas pessoas?","numeric");return vic((pre||"Vamos lá! 😊 ")+"Quantas pessoas vão ficar na casa?",[7,8,9,10].map(n=>({t:n+" pessoas",f:()=>{pess=n;passo()}})).concat({t:"Menos de 7",c:"back",mudo:true,f:()=>vic("Quantas pessoas são? Me escreve só o número.")}))}
  if(!tel){espera("rTel","(85) 9 0000-0000","tel");return vic(pre+"Certo, "+primeiro()+"! Qual é o seu WhatsApp, com DDD?")}
  if(!pag){
    const v=datasR.v;espera("rPag","Sinal ou tudo?");
    return vic(pre+"Como você prefere pagar no Pix?\n\n• Só o sinal agora: "+brl(A.sinal(v))+". O total fica "+brl(A.noPix(v))+", com 5% de desconto, e o restante você acerta antes da entrada.\n• Tudo de uma vez: "+brl(A.avista(v))+", com 15% de desconto.",
      [{t:"Só o sinal · "+brl(A.sinal(v)),c:"wide",f:()=>{pag="sinal";passo()}},{t:"Tudo de uma vez · "+brl(A.avista(v)),c:"wide",f:()=>{pag="tudo";passo()}}]);
  }
  espera("rConf","Escreva sim para confirmar");
  vic(pre+"Confere para mim:\n\nDatas: "+(datasR.nome?"pacote de "+datasR.nome+", ":"")+dt(datasR)+", "+noites(datasR)+"\nPessoas: "+pess+"\nNome: "+nome+"\nWhatsApp: "+foneBonito(tel)+"\nCasa inteira: "+brl(datasR.v)+"\nPagamento: "+txtPag(datasR.v)+(perguntas.length?"\nSuas perguntas: "+perguntas.join(" / "):"")+"\n\nPosso fazer a pré-reserva? Ela segura a data por 24h, e o pagamento é só no próximo passo.",
    [{t:"Confirmar pré-reserva",c:"go",f:confirma},{t:"Corrigir alguma coisa",c:"wide",f:corrige},{t:"Desistir",c:"back",f:desiste}]);
}
const txtPag=v=>pag==="tudo"?"tudo de uma vez, "+brl(A.avista(v))+" (15% de desconto)":"sinal de "+brl(A.sinal(v))+" (total de "+brl(A.noPix(v))+", com 5% de desconto)";
function corrige(){
  vic("O que você quer mudar?",[{t:"A data",f:()=>datas()},{t:"As pessoas",f:()=>{pess=0;passo()}},{t:"O nome",f:()=>{nome="";passo()}},{t:"O WhatsApp",f:()=>{tel="";passo()}},{t:"O pagamento",c:"wide",f:()=>{pag="";passo()}},{t:"Está tudo certo",c:"back",f:()=>passo()}]);
}
function desiste(){ativa=false;pendente=null;datasR=null;pag="";menu("Sem problema! Não reservei nada. Se quiser ver outra data ou tirar uma dúvida, estou aqui. 😊")}
function recebePessoas(n){
  if(n>10)return vic("A casa recebe até 10 pessoas. Vocês conseguem ir em até 10?",[{t:"Sim, vamos em 10",c:"wide",f:()=>{pess=10;passo()}},{t:"Não dá",c:"back",f:desiste}]);
  pess=n;
  passo(n<7?"Anotado! A casa é pensada para 7 a 10 pessoas, e o valor é o mesmo com menos gente. A gente confirma isso com você no WhatsApp, antes do pagamento.\n\n":"");
}
async function confirma(){
  if(enviando)return;enviando=true;
  const s=datasR;vic("Só um instante, estou segurando a sua data…");
  try{
    const obs=("Pela Vic · "+nPess()+" · vai pagar "+(pag==="tudo"?"tudo de uma vez":"o sinal")+(perguntas.length?" · Perguntas: "+perguntas.join(" / "):"")).slice(0,300);
    const r=await A.reservar(s,nome,tel,obs),v=r.valor!=null?r.valor:s.v;
    feita=WA+encodeURIComponent("Olá! Fiz uma pré-reserva com a Vic no site do Sítio Pascoal.\n• Código: "+r.codigo+"\n• Datas: "+(s.nome?"pacote de "+s.nome+", ":"")+dt(s)+" ("+noites(s)+")\n• Pessoas: "+pess+"\n• Nome: "+nome+"\n• WhatsApp: "+foneBonito(tel)+"\n• Casa inteira: "+brl(v)+"\n• Quero pagar: "+txtPag(v)+(perguntas.length?"\n• Minhas perguntas: "+perguntas.join(" / "):"")+"\n\nPode me mandar a chave Pix?");
    const valorPag=pag==="tudo"?A.avista(v):A.sinal(v);
    A.feita({codigo:r.codigo,ate:r.ate,valor:v,txtDatas:dt(s),wa:feita});
    ativa=false;datasR=null;pag="";perguntas=[];espera("menu","Escreva sua dúvida ou uma data");
    vic("Prontinho, "+primeiro()+"! 🎉 Sua data está segura até "+r.ate+".\nCódigo: "+r.codigo+"\n\nAgora falta só o pagamento de "+brl(valorPag)+". Toca no botão que o WhatsApp abre com tudo preenchido. É só enviar, e a gente te passa a chave Pix.",[{t:"Pagar pelo WhatsApp",c:"go",href:feita},VOLTA]);
  }catch(x){
    if(!x.negocio)vic("Não consegui fazer a pré-reserva agora. 😕 Pode ser a internet. Quer tentar de novo?",[{t:"Tentar de novo",c:"go",f:confirma},ZAP("Pedir pelo WhatsApp","Quero reservar "+dt(s)+", para "+nPess()+". Meu WhatsApp é "+foneBonito(tel)+"."),VOLTA]);
    else if(/pré-reservas em aberto/.test(x.message))vic("Você já tem pré-reservas esperando pagamento com esse WhatsApp. Confirma uma delas com a gente antes de fazer outra.",[ZAP("Falar no WhatsApp","Já tenho pré-reservas em aberto e quero confirmar."),VOLTA]);
    else if(/WhatsApp com DDD/.test(x.message)){tel="";passo("Esse número não passou. ")}
    else if(/Informe seu nome/.test(x.message)){nome="";passo("Esse nome não passou. ")}
    else{datasR=null;await A.recarregar();vic(x.message+" Seus outros dados eu já guardei.",[DATAS,{t:"Feriados",f:()=>pacotes()},OUTROS,VOLTA]);espera("datas","Ex.: 10 a 12 de janeiro")}
  }finally{enviando=false}
}

// ----- respostas sobre a casa: só o que está escrito no site -----
function precos(){
  const s=datasR||pendente||(modo==="proposta"&&oferta);
  if(s)return vic("Para "+dt(s)+", a casa inteira fica "+brl(s.v)+".\nNo Pix, com 5% de desconto: "+brl(A.noPix(s.v))+"\nTudo de uma vez no Pix, com 15% de desconto: "+brl(A.avista(s.v)),[...(datasR?[]:[{t:"Quero reservar",c:"go",f:()=>reservar(s)}]),DATAS,VOLTA]);
  pedeData("O valor é da casa inteira e depende dos dias. ");
}
const curta=(t,...b)=>()=>vic(t,[...(b.length?b:[DATAS]),VOLTA]);
const desconto=curta("Pagando no Pix você ganha 5% de desconto. Se pagar tudo de uma vez, ganha 15%. Me diz a data que eu já mostro quanto fica.");
const pagar=curta("É simples, e eu faço tudo com você por aqui:\n1. Você me diz a data e eu mostro o valor.\n2. Eu pergunto quantas pessoas, seu nome e WhatsApp, e seguro a data por 24h.\n3. Você paga no Pix pelo WhatsApp e ganha 5% de desconto. O sinal de 30% já confirma. Se pagar tudo de uma vez, ganha 15%.\n4. Se pagou só o sinal, acerta o restante antes da entrada.",{t:"Quero reservar",c:"go",f:()=>pedeData()});
const casa=()=>vic("A casa é só de vocês! 🏡\nPara 7 a 10 pessoas, com piscina com toboágua, deck com churrasqueira e mesa grande, varanda coberta, ar-condicionado nos quartos, cozinha completa e Wi-Fi. O pet também pode ir.",[{t:"Ver as fotos",c:"wide",mudo:true,f:()=>ir("ambientes")},DATAS,{t:"Onde fica",f:local},VOLTA]);
const regras=curta("As regras são poucas:\n• De 7 a 10 pessoas.\n• Pets são bem-vindos. 🐾\n• Som e festa liberados, com som alto até meia-noite.\n• Entrada e saída com horário combinado pelo WhatsApp.");
const local=()=>vic("Fica na Praia da Caponga, em Cascavel, Ceará. De carro, são uns 5 minutinhos até o mar. 🌊",[{t:"Abrir no Google Maps",c:"wide",href:"https://maps.app.goo.gl/s3MJbn8Euj82oUGo6"},DATAS,VOLTA]);
const fotos={t:"Ver as fotos",mudo:true,f:()=>ir("ambientes")};
function naoSei(t){
  if(feita&&!ativa)return vic("Essa eu prefiro não chutar. 😊 Como você já tem a pré-reserva, pergunta para a gente no WhatsApp.",[ZAP("Perguntar no WhatsApp","Minha dúvida: "+t),VOLTA]);
  const p=t.slice(0,120);if(!perguntas.includes(p)){perguntas.push(p);perguntas=perguntas.slice(-3)}
  vic("Essa eu não sei com certeza e prefiro não chutar. 😊 Anotei sua pergunta: ela vai junto com o seu pedido, e a gente te responde no WhatsApp antes de você pagar.",[DATAS,VOLTA]);
}
function pessoas(n){
  if(n>10)return vic("A casa recebe de 7 a 10 pessoas. Para "+n+" não dá. 😕 Se conseguirem ir em até 10, eu vejo a data para vocês.",[DATAS,VOLTA]);
  if(n&&!ativa){pess=n;return pedeData(n<7?"Anotado, "+nPess()+". A casa é pensada para 7 a 10, e o valor é o mesmo com menos gente. A gente confirma isso com você no WhatsApp, antes do pagamento.\n\n":"Anotado, "+nPess()+"! ")}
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
  [/cartao|parcel|boleto|dinheiro|credito|debito/,curta("O pagamento é no Pix: 30% de sinal para confirmar e o restante antes da entrada. No Pix tem 5% de desconto, e pagando tudo de uma vez, 15%. Outra forma dá para combinar no WhatsApp, na hora do pagamento.")],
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
  [/whats|atendente|humano|telefone|numero|falar com|contato/,()=>vic("Claro! Para falar com uma pessoa, é só tocar aqui embaixo.",[ZAP(),VOLTA])],
  [/obrigad|valeu|tchau|ate mais/,()=>vic("Eu que agradeço! 😊 Quando quiser, é só me chamar.",[DATAS,VOLTA])],
  [/^(oi+|ola|opa|e ai|bom dia|boa tarde|boa noite|tudo bem|hey)\b/,()=>menu("Oi! 😊 Como posso ajudar? Toca numa opção ou me escreve a data que você quer.")]
];
// devolve a resposta certa para o texto, ou null
function entende(t){
  const s=limpa(t),f=FERIADO.find(x=>x[0].test(s));
  if(/sao jose|corpus christi/.test(s))return()=>vic("São José e Corpus Christi não têm pacote: a conta é por dia, como nos outros. Me escreve a entrada e a saída que eu te digo o valor.",[DATAS,VOLTA]);
  if(f)return()=>pacotes(p=>f[1].test(limpa(p.nome)));
  const d=lerData(t);if(d)return()=>responderData(d);
  const n=s.match(/\b(\d{1,3})\s*(?:pessoas|adultos|convidad|amigos)|\bsomos\s+(?:em\s+)?(\d{1,3})\b/);
  if(n)return()=>pessoas(+(n[1]||n[2]));
  if(/quant[ao]s (pessoas|cabem)|\bcabem?\b|capacidade/.test(s))return()=>pessoas(0);
  const r=REGRAS.find(x=>x[0].test(s));return r?()=>r[1](t):null;
}
const NUM={um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,quinze:15,vinte:20};
function lerPessoas(t){
  const s=limpa(t).replace(/\b[a-z]+\b/g,w=>NUM[w]||w).replace(/\d+\s*(?:cachorr|pet|gat|cao|caes)\w*/g,"");
  const n=(s.match(/\d+/g)||[]).map(Number);if(!n.length||n.some(x=>x>200))return 0;
  const soma=n.length>1&&/\d[^\d]*(\+|\be\b|\bmais\b|,)/.test(s)&&!/\bou\b|\d\s*(a|ate|-)\s*\d|grupo/.test(s);
  return (soma?n.reduce((a,b)=>a+b):Math.max(...n))+(/\beu\b.*\be\b/.test(s)?1:0);
}
function lerFone(t){let d=t.replace(/\D/g,"");if(d.length>11&&d.startsWith("55"))d=d.slice(2);if(d.length>10&&d[0]==="0")d=d.slice(1);return d}
const lerNome=t=>t.replace(/^(oi|ol[aá])[,!\s]+/i,"").replace(/^(meu nome [eé]|me chamo|eu sou|sou|[eé])\s+(o\s+|a\s+)?/i,"").replace(/[.!,]+$/,"").trim().slice(0,60);
const SIM=/^(sim|s|ok|okay|quero|claro|pode|bora|isso|beleza|blz|certo|confirm\w*|reserv\w*|ta|tudo)( (sim|ser|quero|mesmo|certo|bom|reservar|confirmar|por favor|essa|esse|tudo certo))*$/;
const NAO=/^(nao|n)( (quero|agora|ainda|obrigad[oa]|dizer|precisa))*$/;
const PARA=/^(quero )?(cancela\w*|desist\w*|parar|sair|deixa (pra la|para la)|esquece)( (a |minha )?(reserva|tudo|isso))?$/;
// é um nome? "Marco" sem cedilha é gente, não é o mês
const pareceNome=(t,r)=>!/[?\d]/.test(t)&&t.split(/\s+/).length<=6&&lerNome(t).length>1&&(!r||/^\s*(?:meu nome [eé] |me chamo |sou o )?marco\b/i.test(t));
// o que fazer com a resposta em cada pergunta da reserva; devolve true quando entendeu
const ETAPA={
  proposta(t,s){if(SIM.test(s))return reservar(oferta),true;if(NAO.test(s))return datas(),true},
  saida(t,s){
    let b=null,m;
    if(m=s.match(/^(?:(?:ate|o|no|dia|ao)\s+)*(\d{1,2})$/)){const d=+m[1],mm=entrada.getMonth()+(d<entrada.getDate()?1:0);b=new Date(entrada.getFullYear(),mm,d);if(b.getDate()!==d)b=null}
    else if(m=s.match(/\b(\d{1,2}|uma?|duas|dois|tres|quatro|cinco)\s+(noite|dia)s?\b/))b=A.mais(entrada,(NUM[m[1]]||+m[1])-(m[2]==="dia"?1:0));
    else if(/so (esse|um|o) dia|mesmo dia/.test(s))b=entrada;
    else{const d=lerData(t);if(d&&!d.mes&&!d.ruim&&+d.a===+d.b)b=d.b}
    if(!b||b<entrada)return;
    if(+b===+entrada){const x=A.ver(b,b);return x?(proposta(x),true):undefined}
    return responderData({a:entrada,b}),true;
  },
  rPessoas(t){if(/\?/.test(t)||lerData(t))return;const n=lerPessoas(t);if(n)return recebePessoas(n),true;if(!entende(t))return vic("Me diz só o número de pessoas, por favor. 😊",[7,8,9,10].map(n=>({t:n+" pessoas",f:()=>{pess=n;passo()}}))),true},
  rNome(t,s){if(NAO.test(s)||SIM.test(s))return passo("Para segurar a data eu preciso de um nome. "),true;if(pareceNome(t,entende(t))){nome=lerNome(t);return passo(),true}},
  rTel(t){
    const d=lerFone(t);
    if(d.length>=10&&d.length<=11&&d[0]!=="0"){tel=d;return passo(),true}
    if(d.length>=7&&!lerData(t))return vic(d.length<10?"Acho que faltou o DDD. Me manda o número completo, tipo (85) 9 0000-0000.":"Esse número ficou comprido demais. Confere e me manda de novo, com DDD?"),true;
    if(!entende(t)&&!/\?/.test(t))return vic("Preciso do seu WhatsApp com DDD para segurar a data, tipo (85) 9 0000-0000."),true;
  },
  rPag(t,s){if(/\?/.test(t))return;const tudo=/tudo|inteir|total|\b15\b|a vista|segund/.test(s),sin=/sinal|\b30\b|\b5\b|parte|metade|primeir/.test(s);if(tudo!==sin){pag=tudo?"tudo":"sinal";return passo(),true}if(!entende(t))return passo(),true},
  rConf(t,s){if(SIM.test(s))return confirma(),true;if(NAO.test(s)||/^(corrig|mudar|trocar|errad)/.test(s))return corrige(),true}
};
$("vF").addEventListener("submit",e=>{
  e.preventDefault();let t=inp.value.trim();if(!t||enviando)return;inp.value="";eu(t);
  const s=limpa(t).replace(/[,.!]+/g," ").replace(/\s+/g," ").trim();
  if((ativa||pendente)&&PARA.test(s))return desiste();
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
  if(!r&&SIM.test(s))return ativa?passo():seguir();
  if(!r&&NAO.test(s))return menu("Tudo bem! Se precisar, é só escolher uma opção ou me escrever.");
  pausa=(ativa&&modo[0]==="r")||(!!pendente&&modo==="nome");
  try{r?r():naoSei(t)}finally{pausa=false}
});
const SEMNOME={t:"Prefiro não dizer",c:"back",mudo:true,f:()=>seguir("Sem problema! ")};

// ----- abrir, fechar e levar até a parte do site -----
const OI="Oi! Que bom ter você aqui. 😊 Eu sou a Vic, assistente virtual do Sítio Pascoal. ";
function mostra(){
  if(!dlg.open)dlg.showModal();document.documentElement.classList.add("vic-on");btn.classList.add("hide","notip");
  if(matchMedia("(hover:hover)").matches)inp.focus();else $("vicX").focus();
}
function pedeNome(pre){espera("nome","Seu nome ou sua dúvida");vic(pre+"Como posso te chamar?",[SEMNOME])}
function abre(){
  mostra();
  if(log.children.length)return desce();
  pedeNome(OI);
}
// os botões de reservar da página: s é a data escolhida; direto quando a pessoa já viu o valor no calendário
function agendar(s,direto){
  const nova=!log.children.length;mostra();
  if(enviando)return;
  pausa=false;
  if(!s)return nova?pedeNome(OI+"Eu faço a sua reserva por aqui. "):ativa?passo():pendente&&!nome?pedeNome(""):seguir();
  if(!nova)eu((direto?"Quero reservar ":"Quanto fica ")+(s.nome?"o pacote de "+s.nome+", ":"")+"de "+dt(s)+(direto?"":"?"));
  if(direto){pendente=null;datasR=s;ativa=true;return passo(nova?OI+"Vou fazer a sua reserva de "+dt(s)+". ":"")}
  pendente=s;
  if(nome||ativa)return proposta(s);
  pedeNome(nova?OI+"Já vou te dizer o valor "+(s.nome?"do pacote de "+s.nome:"de "+dt(s))+". ":"Já te digo o valor. ");
}
function fecha(){dlg.close()}
function ir(id){fecha();document.getElementById(id).scrollIntoView()}
dlg.addEventListener("close",()=>{document.documentElement.classList.remove("vic-on");btn.classList.remove("hide")});
dlg.addEventListener("click",e=>{if(e.target===dlg)fecha()});
$("vicX").onclick=fecha;btn.onclick=abre;
document.querySelectorAll("[data-vic]").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();agendar()}));
setTimeout(()=>btn.classList.add("notip"),9000);
// no celular, a Vic sai da frente enquanto a pessoa preenche a reserva
new IntersectionObserver(es=>btn.classList.toggle("longe",es[0].isIntersecting),{rootMargin:"-45% 0px -10% 0px"}).observe($("agBox"));
window.VIC={agendar,entende,lerData,lerPessoas,lerFone};
})();
