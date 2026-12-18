// =====================================================================
// SELOS — regras compartilhadas entre o app (app.js) e a página pública
// (public.js). Altere aqui e as duas telas mudam juntas.
//
// Todos os selos saem só das NOTAS das verificações de Escritório
// (por senso, média geral, nota de cada item e histórico). Nenhum selo
// depende de critério específico ou palavra-chave, então cadastrar,
// editar ou apagar critérios não muda selos já conquistados.
//
// Contador (count) = quantas vezes o selo foi conquistado. Ele define o
// nível da carta: Bronze 1×, Prata 5×, Ouro 10×, Diamante 20×.
// =====================================================================

// Duração das temporadas por empresa (meses). Todas começam em 01/09/2026.
const SEASON_DURATION_MONTHS = {
  'royal-cargo': 6,
  'amtrans': 1,
  'rentalog': 1,
  'next': 1,
  'dc-logistics': 1
};

const BADGE_GIF_BASE = 'https://fonts.gstatic.com/s/e/notoemoji/latest/';

const BADGE_CATEGORIES = [
  {key:'organizacao',label:'Organização',icon:'🧹'},
  {key:'limpeza',label:'Limpeza',icon:'🧽'},
  {key:'padronizacao',label:'Padronização',icon:'📁'},
  {key:'disciplina',label:'Disciplina',icon:'🛡️'},
  {key:'especiais',label:'Especiais',icon:'⭐'}
];

// gif: código do emoji animado (Noto). Se o GIF não carregar, aparece o "icon".
const BADGES = [
  // Organização (Senso Utilização)
  {id:'organizacao-em-dia',category:'organizacao',name:'Organização em Dia',icon:'👍',gif:'1f44d',stars:2,rule:'pillar',field:'utilization_score',min:80,description:'Obtenha 80% ou mais no Senso Utilização em uma verificação.'},
  {id:'mestre-organizacao',category:'organizacao',name:'Mestre da Organização',icon:'🧺',stars:4,rule:'pillar',field:'utilization_score',min:95,description:'Obtenha 95% ou mais no Senso Utilização em uma verificação.'},
  {id:'organizacao-total',category:'organizacao',name:'Organização Total',icon:'🏅',stars:5,rule:'pillarTimes',field:'utilization_score',min:95,times:3,description:'Obtenha 95% ou mais no Senso Utilização em 3 verificações.'},

  // Limpeza
  {id:'limpeza-em-dia',category:'limpeza',name:'Limpeza em Dia',icon:'🫧',gif:'1fae7',stars:2,rule:'pillar',field:'cleanliness_score',min:80,description:'Obtenha 80% ou mais no Senso Limpeza em uma verificação.'},
  {id:'mestre-limpeza',category:'limpeza',name:'Mestre da Limpeza',icon:'🧽',stars:4,rule:'pillar',field:'cleanliness_score',min:95,description:'Obtenha 95% ou mais no Senso Limpeza em uma verificação.'},
  {id:'limpeza-absoluta',category:'limpeza',name:'Limpeza Absoluta',icon:'✨',stars:5,rule:'pillarTimes',field:'cleanliness_score',min:95,times:3,description:'Obtenha 95% ou mais no Senso Limpeza em 3 verificações.'},

  // Padronização
  {id:'padronizacao-em-dia',category:'padronizacao',name:'Padronização em Dia',icon:'✅',gif:'2705',stars:2,rule:'pillar',field:'standardization_score',min:80,description:'Obtenha 80% ou mais no Senso Padronização em uma verificação.'},
  {id:'padronizacao-total',category:'padronizacao',name:'Padronização Total',icon:'🏅',stars:4,rule:'pillar',field:'standardization_score',min:95,description:'Obtenha 95% ou mais no Senso Padronização em uma verificação.'},
  {id:'padronizacao-absoluta',category:'padronizacao',name:'Padronização Absoluta',icon:'🌟',gif:'1f31f',stars:5,rule:'pillarTimes',field:'standardization_score',min:95,times:3,description:'Obtenha 95% ou mais no Senso Padronização em 3 verificações.'},

  // Disciplina
  {id:'disciplina-em-dia',category:'disciplina',name:'Disciplina em Dia',icon:'💪',gif:'1f4aa',stars:2,rule:'pillar',field:'discipline_score',min:80,description:'Obtenha 80% ou mais no Senso Disciplina em uma verificação.'},
  {id:'disciplina-total',category:'disciplina',name:'Disciplina Total',icon:'🛡️',stars:4,rule:'pillar',field:'discipline_score',min:95,description:'Obtenha 95% ou mais no Senso Disciplina em uma verificação.'},
  {id:'guardiao-5s',category:'disciplina',name:'Guardião do 5S',icon:'👑',stars:5,rule:'pillarTimes',field:'discipline_score',min:95,times:3,description:'Obtenha 95% ou mais no Senso Disciplina em 3 verificações.'},

  // Especiais
  {id:'tudo-em-ordem',category:'especiais',name:'Tudo em Ordem',icon:'🙌',gif:'1f64c',stars:3,rule:'noItemBelow',min:60,streak:2,description:'Nenhum item abaixo de 60% em 2 verificações seguidas.'},
  {id:'nota-maxima',category:'especiais',name:'Nota Máxima',icon:'💯',gif:'1f4af',stars:4,rule:'allItemsMin',min:90,description:'Todos os itens com 90% ou mais em uma verificação.'},
  {id:'virada',category:'especiais',name:'Virada',icon:'⚡',gif:'26a1',stars:4,rule:'turnaround',below:70,reach:90,description:'Saia de menos de 70% de média geral para 90% ou mais na verificação seguinte.'},
  {id:'verdadeira-equipe',category:'especiais',name:'Uma Verdadeira Equipe',icon:'🤝',gif:'1f91d',stars:4,rule:'teamwork',fields:['utilization_score','cleanliness_score','standardization_score','discipline_score'],keep:95,description:'Os 4 sensos sobem ao mesmo tempo em relação à verificação anterior (senso que já estava em 95% ou mais só precisa se manter nessa faixa). Mostra que todo o setor colaborou.'},
  {id:'auditoria-perfeita',category:'especiais',name:'Verificação Perfeita',icon:'🏆',stars:5,rule:'pillar',field:'overall_average',min:98,description:'Obtenha 98% ou mais de média geral em uma verificação.'},
  {id:'consistencia',category:'especiais',name:'Consistência',icon:'🔥',stars:5,rule:'streakAbove',min:90,streak:4,description:'Alcance 90% ou mais de média geral em 4 verificações seguidas.'},
  {id:'melhor-evolucao',category:'especiais',name:'Melhor Evolução',icon:'🚀',stars:4,rule:'seasonEvolution',minGain:20,minFinal:85,description:'Suba 20 pontos de média geral entre a primeira e a última verificação da temporada, terminando com 85% ou mais.'},
  {id:'campeao-temporada',category:'especiais',name:'Campeão da Temporada',icon:'👑',stars:5,rule:'topRanked',description:'Seja o departamento nº 1 no ranking ao final da temporada.'},
  {id:'lenda-missao',category:'especiais',name:'Lenda do Missão Simplificar',icon:'💎',stars:5,rule:'legend',description:'Desbloqueie todos os outros selos.'}
];

// Desenho do selo: GIF animado para os selos novos, emoji para os demais.
function badgeIconHtml(b){
  if(!b.gif)return b.icon;
  return `<img class="selo-gif" src="${BADGE_GIF_BASE}${b.gif}/512.gif" alt="${b.icon}" loading="lazy" onerror="this.replaceWith(document.createTextNode('${b.icon}'))">`;
}

function badgeSortAudits(audits){
  return [...audits].sort((a,b)=>(a.audit_timestamp||a.audit_date||'').localeCompare(b.audit_timestamp||b.audit_date||''));
}
function badgeNum(v){const n=parseFloat(v);return isNaN(n)?0:n}
function badgeItemScores(audit){
  let r={};try{r=JSON.parse(audit.responses_json||'{}')}catch(e){r={}}
  return Object.values(r).map(x=>{
    if(!x)return null;
    if(typeof x.score==='number')return x.score;
    if(x.response==='atende')return 100;
    if(x.response==='parcial')return 50;
    if(x.response==='nao')return 0;
    return null;
  }).filter(v=>v!==null);
}
function fmt1(v){return (Math.round(v*10)/10).toLocaleString('pt-BR')}

// Avalia todos os selos de nota. Recebe só as verificações de Escritório
// do setor. Selos "topRanked" e "legend" ficam por conta de cada tela.
// Retorna {unlocked,count,lastDate,progress,progressLabel}.
function evaluateScoreBadge(badge,audits,opts){
  opts=opts||{};
  const sorted=badgeSortAudits(audits);
  const lastDate=list=>list.length?list[list.length-1].audit_date:null;
  const none=(label)=>({unlocked:false,count:0,lastDate:null,lastValue:0,progress:0,progressLabel:label||'Ainda sem verificações avaliadas'});
  if(!sorted.length)return none();

  if(badge.rule==='pillar'||badge.rule==='pillarTimes'){
    const vals=sorted.map(a=>badgeNum(a[badge.field]));
    const hits=sorted.filter((a,i)=>vals[i]>=badge.min);
    const best=Math.max(...vals);
    if(badge.rule==='pillar'){
      return{unlocked:hits.length>0,count:hits.length,lastDate:lastDate(hits),lastValue:best,
        progress:Math.min(100,Math.round(best/badge.min*100)),
        progressLabel:hits.length?null:`Melhor resultado: ${fmt1(best)}% (faltam ${fmt1(Math.max(0,badge.min-best))}%)`};
    }
    const times=badge.times;
    return{unlocked:hits.length>=times,count:hits.length>=times?hits.length-times+1:0,lastDate:lastDate(hits),lastValue:hits.length,
      progress:Math.min(100,Math.round(hits.length/times*100)),
      progressLabel:hits.length>=times?null:`${hits.length} de ${times} verificações com ${badge.min}% ou mais`};
  }

  if(badge.rule==='noItemBelow'||badge.rule==='allItemsMin'){
    const ok=sorted.map(a=>{const s=badgeItemScores(a);return s.length>0&&Math.min(...s)>=badge.min});
    const streak=badge.streak||1;
    let cur=0,count=0;const hitDates=[];
    ok.forEach((v,i)=>{cur=v?cur+1:0;if(cur>=streak){count++;hitDates.push(sorted[i])}});
    const lastScores=badgeItemScores(sorted[sorted.length-1]);
    const below=lastScores.filter(v=>v<badge.min).length;
    let label;
    if(count)label=null;
    else if(streak>1)label=`Sequência atual: ${cur} de ${streak} verificações`;
    else label=below?`Última verificação: ${below} ${below===1?'item':'itens'} abaixo de ${badge.min}%`:'Ainda sem verificações avaliadas';
    const prog=streak>1?Math.round(Math.min(cur,streak)/streak*100):(lastScores.length?Math.round((lastScores.length-below)/lastScores.length*100):0);
    return{unlocked:count>0,count,lastDate:lastDate(hitDates),lastValue:cur,progress:count?100:prog,progressLabel:label};
  }

  if(badge.rule==='turnaround'){
    let count=0;const hits=[];
    for(let i=1;i<sorted.length;i++){
      if(badgeNum(sorted[i-1].overall_average)<badge.below&&badgeNum(sorted[i].overall_average)>=badge.reach){count++;hits.push(sorted[i])}
    }
    const last=badgeNum(sorted[sorted.length-1].overall_average);
    const label=count?null:(last<badge.below
      ?`Média atual ${fmt1(last)}%: chegue a ${badge.reach}% na próxima`
      :`Conquistado ao sair de menos de ${badge.below}% para ${badge.reach}% ou mais`);
    return{unlocked:count>0,count,lastDate:lastDate(hits),lastValue:last,progress:count?100:0,progressLabel:label};
  }

  if(badge.rule==='teamwork'){
    // Todos os sensos melhoram juntos: só acontece quando o setor inteiro colabora.
    let count=0;const hits=[];
    const ok=(prev,cur)=>badge.fields.every(f=>{const a=badgeNum(prev[f]),b=badgeNum(cur[f]);return a>=badge.keep?b>=badge.keep:b>a});
    for(let i=1;i<sorted.length;i++){if(ok(sorted[i-1],sorted[i])){count++;hits.push(sorted[i])}}
    let label=null,prog=count?100:0;
    if(!count){
      if(sorted.length<2)label='São necessárias ao menos 2 verificações';
      else{
        const prev=sorted[sorted.length-2],cur=sorted[sorted.length-1];
        const n=badge.fields.filter(f=>{const a=badgeNum(prev[f]),b=badgeNum(cur[f]);return a>=badge.keep?b>=badge.keep:b>a}).length;
        label=`Última verificação: ${n} de 4 sensos subiram`;prog=Math.round(n/4*100);
      }
    }
    return{unlocked:count>0,count,lastDate:lastDate(hits),lastValue:0,progress:prog,progressLabel:label};
  }

  if(badge.rule==='streakAbove'){
    let cur=0,best=0,count=0;const hits=[];
    sorted.forEach(a=>{if(badgeNum(a.overall_average)>=badge.min){cur++;best=Math.max(best,cur);if(cur>=badge.streak){count++;hits.push(a)}}else cur=0});
    return{unlocked:count>0,count,lastDate:lastDate(hits),lastValue:best,
      progress:Math.min(100,Math.round(Math.min(cur,badge.streak)/badge.streak*100)),
      progressLabel:count?null:`Sequência atual: ${cur} de ${badge.streak} verificações`};
  }

  if(badge.rule==='seasonEvolution'){
    const seasons=opts.seasons||[];
    let count=0;const hits=[];let cur=[];
    seasons.forEach(se=>{
      const list=sorted.filter(a=>{const d=String(a.audit_date||'').slice(0,10);return d>=se.start&&d<=se.end});
      if(seasonStatus(se)==='current')cur=list;
      if(list.length<2)return;
      const first=badgeNum(list[0].overall_average),last=badgeNum(list[list.length-1].overall_average);
      if(last-first>=badge.minGain&&last>=badge.minFinal){count++;hits.push(list[list.length-1])}
    });
    let label=null,prog=count?100:0;
    if(!count){
      if(cur.length<2)label='São necessárias ao menos 2 verificações na temporada';
      else{
        const gain=badgeNum(cur[cur.length-1].overall_average)-badgeNum(cur[0].overall_average);
        label=`Evolução na temporada: ${gain>=0?'+':''}${fmt1(gain)} pontos`;
        prog=Math.min(100,Math.round(Math.max(0,gain)/badge.minGain*100));
      }
    }
    return{unlocked:count>0,count,lastDate:lastDate(hits),lastValue:0,progress:prog,progressLabel:label};
  }

  return none('');
}

function legendBadgeStatus(badge,statuses){
  const others=BADGES.filter(b=>b.id!==badge.id);
  const n=others.filter(b=>statuses[b.id]&&statuses[b.id].unlocked).length;
  const unlocked=n===others.length;
  return{unlocked,count:unlocked?1:0,lastDate:null,lastValue:n,
    progress:Math.round(n/others.length*100),progressLabel:unlocked?null:`${n} de ${others.length} outros selos desbloqueados`};
}

// =====================================================================
// NOMES DE DEPARTAMENTO — as verificações guardam o nome do setor como
// texto. Para renomear sem perder o histórico, cada departamento guarda
// "former_names" (nomes anteriores). Ao carregar os dados, as verificações
// com nome antigo (ou com department_id) passam a mostrar o nome atual.
// Nada é reescrito no banco.
// =====================================================================
function normalizeDeptNames(data){
  const byName={},byId={};
  data.filter(r=>r.type==='department').forEach(d=>{
    if(d.entity_id)byId[d.entity_id]=d.name;
    (Array.isArray(d.former_names)?d.former_names:[]).forEach(n=>{if(n&&n!==d.name)byName[n]=d.name});
  });
  data.forEach(r=>{
    if(r.type!=='audit'||!r.department||r.department==='Área Comum')return;
    const current=(r.department_id&&byId[r.department_id])||byName[r.department];
    if(current&&current!==r.department){r.department_original=r.department;r.department=current}
  });
  return data;
}

// =====================================================================
// TEMPORADAS — cadastradas em Configurações (config "seasons", por empresa).
// Formato: [{id,name,start:'AAAA-MM-DD',end:'AAAA-MM-DD'}].
// Se a empresa ainda não cadastrou nada, usa a regra antiga (início em
// 01/09/2026 com a duração de SEASON_DURATION_MONTHS), então nada muda.
// Com "season_auto" ligado, quando a última temporada termina o app
// considera a próxima com "season_auto_months" meses.
// =====================================================================
function seasonDate(str){const p=String(str||'').slice(0,10).split('-').map(Number);return p.length===3&&p[0]?new Date(p[0],p[1]-1,p[2]):null}
function seasonIso(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function seasonAutoName(startStr,endStr){
  const s=seasonDate(startStr),e=seasonDate(endStr);
  const m=d=>d.toLocaleDateString('pt-BR',{month:'short'}).replace('.','')+'/'+String(d.getFullYear()).slice(2);
  return s.getMonth()===e.getMonth()&&s.getFullYear()===e.getFullYear()?`Temporada ${m(s)}`:`Temporada ${m(s)} – ${m(e)}`;
}
function seasonNextAfter(endStr,months){
  const e=seasonDate(endStr);const start=new Date(e.getFullYear(),e.getMonth(),e.getDate()+1);
  const end=new Date(start.getFullYear(),start.getMonth()+months,start.getDate()-1);
  const s=seasonIso(start),f=seasonIso(end);
  return{id:'auto-'+s,name:seasonAutoName(s,f),start:s,end:f,auto:true};
}
function badgeConfig(data,key,def){const c=(data||[]).find(r=>r.type==='config'&&r.config_key===key);return c&&c.config_value!==undefined&&c.config_value!==null&&c.config_value!==''?c.config_value:def}
function companySeasonMonths(slug){return SEASON_DURATION_MONTHS[slug]||1}
function getSeasonList(data,slug){
  let list=null;
  try{const raw=badgeConfig(data,'seasons',null);if(raw)list=JSON.parse(raw)}catch(e){list=null}
  const today=seasonIso(new Date());
  const defMonths=companySeasonMonths(slug);
  if(!Array.isArray(list)){
    // Regra antiga: blocos a partir de 01/09/2026 até a temporada de hoje.
    list=[];let s={start:'2026-08-31'};
    while(true){const n=seasonNextAfter(s.start==='2026-08-31'?'2026-08-31':s.end,defMonths);n.id='padrao-'+n.start;list.push(n);s=n;if(n.end>=today||list.length>240)break}
    list.forEach(x=>x.auto=false);
  }
  list=list.filter(x=>x&&x.start&&x.end).sort((a,b)=>a.start.localeCompare(b.start));
  const auto=badgeConfig(data,'season_auto','true')==='true';
  const months=parseInt(badgeConfig(data,'season_auto_months',String(defMonths)),10)||defMonths;
  if(auto&&list.length){let guard=0;while(list[list.length-1].end<today&&guard++<240)list.push(seasonNextAfter(list[list.length-1].end,months))}
  return list.map(x=>{const st=seasonDate(x.start),en=seasonDate(x.end);en.setHours(23,59,59,999);return{...x,startDate:st,endDate:en,start_:x.start,end_:x.end}});
}
function seasonForDate(list,date){
  const d=typeof date==='string'?String(date).slice(0,10):seasonIso(date);
  return list.find(s=>d>=s.start&&d<=s.end)||null;
}
function seasonStatus(s){const t=seasonIso(new Date());return s.end<t?'closed':(s.start>t?'next':'current')}

// Ranking de uma temporada: média entre a última verificação de Escritório
// do setor e a última de Área Comum, ambas dentro da temporada.
function computeSeasonRanking(audits,depts,season){
  if(!season)return[];
  const inS=audits.filter(a=>a.audit_date&&String(a.audit_date).slice(0,10)>=season.start&&String(a.audit_date).slice(0,10)<=season.end);
  const latest=list=>list.length?list.reduce((l,c)=>(c.audit_timestamp||'')>(l.audit_timestamp||'')?c:l):null;
  const common=latest(inS.filter(a=>a.audit_type==='Área Comum'));
  const cAvg=common?badgeNum(common.overall_average):0;
  const out=[];
  depts.forEach(d=>{
    if(d.name==='Área Comum')return;
    const office=latest(inS.filter(a=>a.audit_type==='Escritório'&&a.department===d.name));
    if(!office)return;
    const oAvg=badgeNum(office.overall_average);
    out.push({name:d.name,avg:oAvg>0&&cAvg>0?(oAvg+cAvg)/2:(oAvg||cAvg)});
  });
  return out.sort((a,b)=>b.avg-a.avg);
}
// Campeão da Temporada: 1º lugar em cada temporada ENCERRADA.
function topRankedStatus(deptName,seasons,audits,depts){
  let count=0,lastDate=null;
  seasons.filter(s=>seasonStatus(s)==='closed').forEach(s=>{
    const r=computeSeasonRanking(audits,depts,s);
    if(r.length&&r[0].name===deptName){count++;lastDate=s.end}
  });
  const cur=seasons.find(s=>seasonStatus(s)==='current');
  let label=null;
  if(!count){
    const r=cur?computeSeasonRanking(audits,depts,cur):[];
    const pos=r.findIndex(x=>x.name===deptName)+1;
    label=pos?`Hoje em ${pos}º lugar na temporada atual`:'Ainda não foi campeão de uma temporada';
  }
  return{unlocked:count>0,count,lastDate,lastValue:count,progress:count?100:0,progressLabel:label||(count===1?'Campeão de 1 temporada':`Campeão de ${count} temporadas`)};
}

// ===== RANKING COM PÓDIO (usado no app e na página pública) =====
function rankLevel(v,th){
  if(v>=th.otimo)return{label:'Ótimo',fg:'#166534',bg:'#DCFCE7',line:'#16A34A',num:'#15803D'};
  if(v>=th.bom)return{label:'Bom',fg:'#1D4ED8',bg:'#DBEAFE',line:'#2563EB',num:'#2563EB'};
  if(v>=th.regular)return{label:'Regular',fg:'#92400E',bg:'#FEF3C7',line:'#F59E0B',num:'#B45309'};
  return{label:'Ruim',fg:'#B91C1C',bg:'#FEE2E2',line:'#EF4444',num:'#DC2626'};
}
// Mesma regra de sempre: última de Escritório do setor + última de Área Comum.
// Com temporada, só entram verificações com data dentro dela.
function computeRankingRows(audits,depts,season){
  let list=audits;
  if(season)list=audits.filter(a=>{const d=String(a.audit_date||'').slice(0,10);return d&&d>=season.start&&d<=season.end});
  const latest=l=>l.length?l.reduce((x,c)=>(c.audit_timestamp||'0')>(x.audit_timestamp||'0')?c:x):null;
  const common=latest(list.filter(a=>a.audit_type==='Área Comum'));
  const rows=[];
  depts.forEach(d=>{
    const office=latest(list.filter(a=>a.audit_type==='Escritório'&&a.department===d.name));
    if(!office&&!common)return;
    if(season&&!office)return;
    const o=office?parseFloat(office.overall_average)||0:0,c=common?parseFloat(common.overall_average)||0:0;
    rows.push({name:d.name,avg:o>0&&c>0?(o+c)/2:(o||c),date:office?office.audit_date:''});
  });
  return rows.sort((a,b)=>b.avg-a.avg);
}
function rkEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}
function rkInitials(n){const w=String(n).trim().split(/\s+/).filter(x=>x.length>2||/^[A-Z]{2,}$/.test(x));const p=(w.length?w:String(n).split(/\s+/));return((p[0]||'')[0]+((p[1]||p[0]||'')[p[1]?0:1]||'')).toUpperCase()}
function rkFmt(v){return v.toFixed(1).replace('.',',')+'%'}
function rkDate(d){if(!d)return'';const s=String(d).slice(0,10).split('-');return s.length===3?`${s[2]}/${s[1]}/${s[0]}`:d}
function ensureRankingStyles(){
  if(document.getElementById('rk-styles'))return;
  const st=document.createElement('style');st.id='rk-styles';
  st.textContent=`
.rk-head{display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px;margin-bottom:8px}
.rk-title{font-size:22px;font-weight:800;color:#111827}.rk-sub{font-size:13px;color:#6B7280;margin-top:2px}
.rk-seg{display:inline-flex;gap:6px}.rk-seg button{font-size:12px;font-weight:600;border:1px solid #E5E7EB;background:#fff;color:#4B5563;border-radius:999px;padding:6px 12px;cursor:pointer}
.rk-seg button.on{background:#2451F5;border-color:#2451F5;color:#fff}
.rk-podium{display:flex;justify-content:center;align-items:flex-end;gap:12px;margin:26px 0 0}
.rk-step{width:180px;max-width:31%;text-align:center}
.rk-av{border-radius:50%;margin:0 auto;display:flex;align-items:center;justify-content:center;font-weight:800}
.rk-name{font-size:14px;font-weight:700;color:#1F2937;margin-top:8px;line-height:1.2;min-height:34px;display:flex;align-items:center;justify-content:center}
.rk-pct{font-weight:800}
.rk-block{border-radius:12px 12px 0 0;margin-top:8px;display:flex;align-items:center;justify-content:center;font-weight:800}
.rk-base{border-top:2px solid #E5E7EB;margin-bottom:14px}
.rk-list{display:flex;flex-direction:column;gap:8px}
.rk-row{display:grid;grid-template-columns:40px minmax(0,1fr) minmax(80px,200px) 64px 80px;align-items:center;gap:12px;padding:10px 14px;border:1px solid #EEF0F3;border-radius:12px}
.rk-pos{font-weight:800;color:#6B7280}.rk-dn{font-size:14px;color:#1F2937;font-weight:600}.rk-dd{font-size:11px;color:#9CA3AF;font-weight:400}
.rk-bar{background:#EEF0F3;border-radius:99px;height:8px;overflow:hidden}.rk-bar div{height:8px;border-radius:99px}
.rk-val{font-size:14px;font-weight:800;text-align:right}
.rk-tag{font-size:11px;font-weight:700;border-radius:99px;padding:3px 8px;text-align:center}
.rk-foot{font-size:12px;color:#6B7280;margin-top:14px;display:flex;gap:16px;flex-wrap:wrap}
.rk-empty{color:#9CA3AF;font-size:14px;text-align:center;padding:36px 0}
@media(max-width:640px){
 .rk-podium{gap:6px}.rk-name{font-size:12px;min-height:30px}
 .rk-row{grid-template-columns:30px minmax(0,1fr) 56px;gap:8px;padding:10px}
 .rk-row .rk-bar{grid-column:2 / 4;grid-row:2}.rk-row .rk-tag{display:none}
}`;
  document.head.appendChild(st);
}
// el: contêiner; opts: {audits,depts,thresholds,seasons,mode,onMode}
function renderRankingPodium(el,opts){
  ensureRankingStyles();
  const th=opts.thresholds;
  const cur=(opts.seasons||[]).find(s=>seasonStatus(s)==='current')||null;
  const mode=cur?(opts.mode||'all'):'all';
  const rows=computeRankingRows(opts.audits||[],opts.depts||[],mode==='season'?cur:null);
  const fmtD=s=>rkDate(s);
  const sub=mode==='season'&&cur?`${rkEsc(cur.name||'Temporada atual')} · ${fmtD(cur.start)} a ${fmtD(cur.end)} · ${rows.length} ${rows.length===1?'setor verificado':'setores verificados'}`
    :`Todo o período · ${rows.length} ${rows.length===1?'setor verificado':'setores verificados'}`;
  let h=`<div class="rk-head"><div><div class="rk-title">🏆 Ranking dos departamentos</div><div class="rk-sub">${sub}</div></div>`;
  if(cur)h+=`<div class="rk-seg"><button type="button" data-rk="season" class="${mode==='season'?'on':''}">Temporada atual</button><button type="button" data-rk="all" class="${mode==='all'?'on':''}">Todo o período</button></div>`;
  h+='</div>';
  if(!rows.length){
    h+=`<div class="rk-empty">${mode==='season'?'Nenhum setor verificado nesta temporada ainda.':'Sem dados de verificação disponíveis.'}</div>`;
  }else{
    const P=[
      {i:1,av:44,fs:16,pct:19,h:80,num:26,bg:'#E8ECF2',fg:'#64748B',ring:'#A8B2C1',avbg:'#EEF1F6'},
      {i:0,av:56,fs:19,pct:24,h:112,num:32,bg:'#F6E7B0',fg:'#8A6A00',ring:'#D4AF37',avbg:'#FFF7DD',crown:true},
      {i:2,av:44,fs:16,pct:19,h:60,num:24,bg:'#F1DFD1',fg:'#8A4F24',ring:'#C58B5C',avbg:'#F8ECE3'}
    ];
    h+='<div class="rk-podium">';
    P.forEach(p=>{const r=rows[p.i];if(!r){h+='<div class="rk-step"></div>';return}const lv=rankLevel(r.avg,th);
      h+=`<div class="rk-step">${p.crown?'<div style="font-size:24px;line-height:1">👑</div>':''}<div class="rk-av" style="width:${p.av}px;height:${p.av}px;font-size:${p.fs}px;background:${p.avbg};border:3px solid ${p.ring};color:${p.fg}">${rkEsc(rkInitials(r.name))}</div><div class="rk-name">${rkEsc(r.name)}</div><div class="rk-pct" style="font-size:${p.pct}px;color:${lv.num}">${rkFmt(r.avg)}</div><div class="rk-block" style="height:${p.h}px;background:${p.bg};color:${p.fg};font-size:${p.num}px">${p.i+1}º</div></div>`});
    h+='</div><div class="rk-base"></div>';
    if(rows.length>3){
      h+='<div class="rk-list">';
      rows.slice(3).forEach((r,k)=>{const lv=rankLevel(r.avg,th);
        h+=`<div class="rk-row"><span class="rk-pos">${k+4}º</span><div><div class="rk-dn">${rkEsc(r.name)}</div>${r.date?`<div class="rk-dd">Última verificação: ${fmtD(r.date)}</div>`:''}</div><div class="rk-bar"><div style="width:${Math.max(0,Math.min(100,r.avg))}%;background:${lv.line}"></div></div><span class="rk-val" style="color:${lv.num}">${rkFmt(r.avg)}</span><span class="rk-tag" style="background:${lv.bg};color:${lv.fg}">${lv.label}</span></div>`});
      h+='</div>';
    }
    const goals=[[th.bom,'Bom'],[th.otimo,'Ótimo']];
    let near=null;
    rows.forEach(r=>{const g=goals.find(x=>r.avg<x[0]);if(g){const gap=g[0]-r.avg;if(!near||gap<near.gap)near={name:r.name,gap,label:g[1]}}});
    h+=`<div class="rk-foot"><span>🎯 Meta: ${rkFmt(th.bom).replace(',0%','%')}</span>${near?`<span>${rkEsc(near.name)} está a ${near.gap.toFixed(1).replace('.',',')} ${near.gap<2?'ponto':'pontos'} de virar ${near.label}</span>`:''}</div>`;
  }
  el.innerHTML=h;
  el.querySelectorAll('[data-rk]').forEach(b=>b.addEventListener('click',()=>opts.onMode&&opts.onMode(b.dataset.rk)));
}
