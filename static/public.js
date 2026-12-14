/* Missão Simplificar — Página Pública (Ranking, Coleção de Selos, Manual do Jogo)
   Não requer login. Usa /api/public/<empresa>/records, uma versão filtrada e sanitizada
   dos dados (sem fotos de evidência, observações ou nomes de responsáveis). */

lucide.createIcons();

let allData = [];
const PILLARS = ['Utilização','Limpeza','Padronização','Disciplina'];

function getDepts(){return allData.filter(r=>r.type==='department'&&r.status!=='inactive').sort((a,b)=>(a.name||'').localeCompare(b.name||''))}
function getAllDepts(){return allData.filter(r=>r.type==='department').sort((a,b)=>(a.name||'').localeCompare(b.name||''))}
function getCriteria(){return allData.filter(r=>r.type==='criterion'&&r.status!=='inactive')}
function getAllCriteria(){return allData.filter(r=>r.type==='criterion')}
function getAudits(){return allData.filter(r=>r.type==='audit')}
function getConfig(key,def){const c=allData.find(r=>r.type==='config'&&r.config_key===key);return c?c.config_value:def}

function classify(val){
  const otimo=parseFloat(getConfig('otimo','95'));
  const bom=parseFloat(getConfig('bom','80'));
  const regular=parseFloat(getConfig('regular','60'));
  if(val>=otimo)return{text:'ÓTIMO',color:'#16a34a',emoji:'😀'};
  if(val>=bom)return{text:'BOM',color:'#2563eb',emoji:'🙂'};
  if(val>=regular)return{text:'REGULAR',color:'#eab308',emoji:'😐'};
  return{text:'RUIM',color:'#ef4444',emoji:'☹️'};
}

// ===== NAVEGAÇÃO =====
function showPublicTab(tab){
  document.querySelectorAll('.public-tab').forEach(t=>t.classList.remove('active'));
  const el=document.getElementById('public-tab-'+tab);if(el)el.classList.add('active');
  document.querySelectorAll('.public-nav-link').forEach(l=>l.classList.remove('active'));
  const link=document.querySelector(`.public-nav-link[data-public-tab="${tab}"]`);if(link)link.classList.add('active');
}
document.querySelectorAll('.public-nav-link').forEach(link=>{
  link.addEventListener('click',()=>showPublicTab(link.dataset.publicTab));
});

// ===== RANKING =====
function renderRanking(){
  const container=document.getElementById('public-ranking-table');const empty=document.getElementById('public-ranking-empty');
  const audits=getAudits();const depts=getDepts();
  if(!depts.length||!audits.length){container.innerHTML='';empty.classList.remove('hidden');return}
  const commonAudits=audits.filter(a=>a.audit_type==='Área Comum');
  const latestCommon=commonAudits.length?commonAudits.reduce((l,c)=>(c.audit_timestamp||'0')>(l.audit_timestamp||'0')?c:l):null;
  const deptScores=[];
  depts.forEach(d=>{
    const officeAudits=audits.filter(a=>a.audit_type==='Escritório'&&a.department===d.name);
    const latestOffice=officeAudits.length?officeAudits.reduce((l,c)=>(c.audit_timestamp||'0')>(l.audit_timestamp||'0')?c:l):null;
    if(!latestOffice&&!latestCommon)return;
    let avg=0;
    const oAvg=latestOffice?parseFloat(latestOffice.overall_average)||0:0;
    const cAvg=latestCommon?parseFloat(latestCommon.overall_average)||0:0;
    if(oAvg>0&&cAvg>0)avg=(oAvg+cAvg)/2;
    else if(oAvg>0)avg=oAvg;else avg=cAvg;
    const recentDate=latestOffice?latestOffice.audit_date:'—';
    deptScores.push({name:d.name,avg,date:recentDate});
  });
  if(!deptScores.length){container.innerHTML='';empty.classList.remove('hidden');return}
  empty.classList.add('hidden');deptScores.sort((a,b)=>b.avg-a.avg);
  container.innerHTML='';
  deptScores.forEach((d,i)=>{const cls=classify(d.avg);const medal=i===0?'🥇':i===1?'🥈':i===2?'🥉':'';const tr=document.createElement('tr');tr.className='border-b hover:bg-gray-50';tr.innerHTML=`<td class="p-3 text-sm font-bold">${medal} ${i+1}º</td><td class="p-3 text-sm">${d.name}</td><td class="p-3 text-center font-extrabold" style="color:${cls.color}">${d.avg.toFixed(1)}%</td><td class="p-3 text-center hidden sm:table-cell"><span class="text-lg">${cls.emoji}</span> <span class="text-xs font-bold" style="color:${cls.color}">${cls.text}</span></td><td class="p-3 text-right text-xs text-gray-500 hidden lg:table-cell">${d.date}</td>`;container.appendChild(tr)});
}

// ===== SELOS (BADGES) =====
const BADGE_TIERS=[
  {key:'bronze',label:'Bronze',min:1,icon:'🥉'},
  {key:'prata',label:'Prata',min:5,icon:'🥈'},
  {key:'ouro',label:'Ouro',min:10,icon:'🥇'},
  {key:'diamante',label:'Diamante',min:20,icon:'💎'}
];
function tierForCount(count){let t=null;BADGE_TIERS.forEach(tier=>{if(count>=tier.min)t=tier});return t}
function nextTierForCount(count){return BADGE_TIERS.find(tier=>count<tier.min)||null}

function sortAuditsByDate(audits){return [...audits].sort((a,b)=>(a.audit_timestamp||a.audit_date||'').localeCompare(b.audit_timestamp||b.audit_date||''))}

// Retorna {unlocked,count,lastDate,lastValue,progress,progressLabel}
function getBadgeStatus(badge,deptAudits,deptName,allStatusesForLegend){
  const sorted=sortAuditsByDate(deptAudits);
  if(badge.rule==='legend')return legendBadgeStatus(badge,allStatusesForLegend||{});
  const seasons=getSeasonList(allData,location.pathname.split('/')[2]||'royal-cargo');
  if(badge.rule!=='topRanked')return evaluateScoreBadge(badge,deptAudits,{seasons});
  return topRankedStatus(deptName,seasons,getAudits(),getDepts());
}

function computeAllBadgeStatuses(deptName){
  const deptAudits=getAudits().filter(a=>a.department===deptName&&a.audit_type==='Escritório');
  const base={};
  BADGES.filter(b=>b.rule!=='legend').forEach(b=>{base[b.id]=getBadgeStatus(b,deptAudits,deptName,null)});
  const legendBadge=BADGES.find(b=>b.rule==='legend');
  if(legendBadge)base[legendBadge.id]=getBadgeStatus(legendBadge,deptAudits,deptName,base);
  return base;
}

function overallLevelForRatio(ratio){
  if(ratio>=0.85)return{icon:'💎',label:'Diamante'};
  if(ratio>=0.6)return{icon:'🥇',label:'Ouro'};
  if(ratio>=0.3)return{icon:'🥈',label:'Prata'};
  return{icon:'🥉',label:'Bronze'};
}

let currentSelosDept='';
let currentSelosStatuses={};

function renderSelosTab(){
  const sel=document.getElementById('selos-dept-select');
  const dept=sel?sel.value:'';
  currentSelosDept=dept;
  const catsWrap=document.getElementById('selos-categories');
  const empty=document.getElementById('selos-empty');
  const headerDeptLabel=document.getElementById('selos-header-dept');

  if(!dept){
    catsWrap.innerHTML='';
    empty.classList.remove('hidden');
    headerDeptLabel.textContent='Selecione um departamento';
    document.getElementById('selos-total-count').textContent='0 de '+BADGES.length;
    document.getElementById('selos-total-fill').style.width='0%';
    document.getElementById('selos-total-pct').textContent='0%';
    document.getElementById('selos-level-badge').innerHTML='🥉 <span>Bronze</span>';
    return;
  }
  empty.classList.add('hidden');
  headerDeptLabel.textContent=dept;

  const statuses=computeAllBadgeStatuses(dept);
  currentSelosStatuses=statuses;
  const unlockedCount=BADGES.filter(b=>statuses[b.id].unlocked).length;
  const ratio=unlockedCount/BADGES.length;
  document.getElementById('selos-total-count').textContent=`${unlockedCount} de ${BADGES.length}`;
  document.getElementById('selos-total-fill').style.width=(ratio*100)+'%';
  document.getElementById('selos-total-pct').textContent=Math.round(ratio*100)+'%';
  const lvl=overallLevelForRatio(ratio);
  document.getElementById('selos-level-badge').innerHTML=`${lvl.icon} <span>${lvl.label}</span>`;

  catsWrap.innerHTML=BADGE_CATEGORIES.map(cat=>{
    const catBadges=BADGES.filter(b=>b.category===cat.key);
    const catUnlocked=catBadges.filter(b=>statuses[b.id].unlocked).length;
    const catRatio=catBadges.length?Math.round((catUnlocked/catBadges.length)*100):0;
    const cardsHtml=catBadges.map(b=>{
      const st=statuses[b.id];
      const tier=st.unlocked?tierForCount(st.count):null;
      const starsHtml='⭐'.repeat(b.stars);
      return `<div class="selo-card ${st.unlocked?'':'locked'}${tier?` tier-${tier.key}`:''}" data-badge-id="${b.id}">
        ${tier?`<span class="selo-tier-chip" title="${tier.label}">${tier.icon}</span>`:''}
        ${st.unlocked?'':'<span class="selo-lock-badge">🔒</span>'}
        <div class="selo-medal${tier?` tier-${tier.key}`:''}">${st.unlocked?badgeIconHtml(b):'🔒'}</div>
        <div class="selo-name">${b.name}</div>
        <div class="selo-stars">${st.unlocked?starsHtml:'&nbsp;'}</div>
      </div>`;
    }).join('');
    return `<div class="selo-category-block">
      <div class="selo-category-head">
        <span class="selo-category-title">${cat.icon} ${cat.label}</span>
        <span class="selo-category-count">${catUnlocked} / ${catBadges.length}</span>
      </div>
      <div class="selo-category-track"><div class="selo-category-fill" style="width:${catRatio}%"></div></div>
      <div class="selo-grid">${cardsHtml}</div>
    </div>`;
  }).join('');

  catsWrap.querySelectorAll('.selo-card').forEach(card=>{
    card.addEventListener('click',()=>openBadgeModal(card.dataset.badgeId));
  });
  lucide.createIcons();
}
document.getElementById('selos-dept-select').addEventListener('change',renderSelosTab);

function openBadgeModal(badgeId){
  const badge=BADGES.find(b=>b.id===badgeId);if(!badge)return;
  const st=currentSelosStatuses[badgeId];if(!st)return;
  const medal=document.getElementById('badge-modal-medal');
  const modalTier=st.unlocked?tierForCount(st.count):null;
  medal.innerHTML=st.unlocked?badgeIconHtml(badge):'🔒';
  medal.className='selo-modal-medal'+(st.unlocked?'':' locked')+(modalTier?` tier-${modalTier.key}`:'');
  document.getElementById('badge-modal-name').textContent=badge.name;
  document.getElementById('badge-modal-stars').innerHTML=st.unlocked?`${'⭐'.repeat(badge.stars)}${modalTier?` <span class="tier-badge-label tier-${modalTier.key}">${modalTier.icon} ${modalTier.label}</span>`:''}`:'';
  document.getElementById('badge-modal-desc').textContent=badge.description;

  const progressWrap=document.getElementById('badge-modal-progress-wrap');
  const statsWrap=document.getElementById('badge-modal-stats');
  const statusWrap=document.getElementById('badge-modal-status');

  if(st.unlocked){
    progressWrap.classList.add('hidden');
    const tier=modalTier;
    const next=nextTierForCount(st.count);
    let rows=`<div class="selo-modal-row"><span class="label">Conquistado</span><span class="value">${st.count}x</span></div>`;
    if(st.lastDate)rows+=`<div class="selo-modal-row"><span class="label">Última conquista</span><span class="value">${st.lastDate}</span></div>`;
    if(tier)rows+=`<div class="selo-modal-row"><span class="label">Nível</span><span class="value">${tier.icon} ${tier.label}</span></div>`;
    if(next)rows+=`<div class="selo-modal-row"><span class="label">Próximo nível</span><span class="value">${next.icon} ${next.label} (${next.min}x)</span></div>`;
    statsWrap.innerHTML=rows;
    statusWrap.className='mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold bg-green-100 text-green-700';
    statusWrap.innerHTML='<i data-lucide="check-circle" class="w-4 h-4"></i> Desbloqueado';
  }else{
    statsWrap.innerHTML='';
    progressWrap.classList.remove('hidden');
    document.getElementById('badge-modal-progress-fill').style.width=(st.progress||0)+'%';
    document.getElementById('badge-modal-progress-label').textContent=st.progressLabel||'Ainda não conquistado.';
    statusWrap.className='mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold bg-gray-100 text-gray-500';
    statusWrap.innerHTML='<i data-lucide="lock" class="w-4 h-4"></i> Ainda não conquistado';
  }
  document.getElementById('badge-modal').classList.add('show');
  lucide.createIcons();
}
document.getElementById('badge-modal-close').addEventListener('click',()=>document.getElementById('badge-modal').classList.remove('show'));
document.getElementById('badge-modal').addEventListener('click',(e)=>{if(e.target.id==='badge-modal')e.target.classList.remove('show')});

// ===== SELETOR DE DEPARTAMENTO (Selos) =====
function populatePublicSelosDeptSelect(){
  const sel=document.getElementById('selos-dept-select');
  if(!sel)return;
  const cur=sel.value;
  const depts=getDepts().map(d=>d.name);
  sel.innerHTML='<option value="">Selecione...</option>';
  depts.forEach(d=>{const o=document.createElement('option');o.value=d;o.textContent=d;sel.appendChild(o)});
  // Área Comum não disputa selos: só as verificações de Escritório contam.
  if(cur&&[...sel.options].some(o=>o.value===cur))sel.value=cur;
  else if(depts.length)sel.value=depts[0];
}

// ===== MANUAL DO JOGO (impressão + versão salva) =====
document.getElementById('manual-print-btn').addEventListener('click',()=>{
  showPublicTab('manual');
  setTimeout(()=>window.print(),80);
});

// ===== CRITÉRIOS AVALIADOS (dentro de cada senso do Manual) =====
const MANUAL_SENSO_TARGETS={
  'Utilização':'manual-crit-utilizacao',
  'Limpeza':'manual-crit-limpeza',
  'Padronização':'manual-crit-padronizacao',
  'Disciplina':'manual-crit-disciplina',
};
function renderManualCriteriaLists(){
  PILLARS.forEach(senso=>{
    const targetId=MANUAL_SENSO_TARGETS[senso];
    const el=document.getElementById(targetId);
    if(!el)return;
    const items=getCriteria().filter(c=>c.senso===senso).sort((a,b)=>{
      if((a.checklist||'')!==(b.checklist||''))return (a.checklist||'').localeCompare(b.checklist||'');
      return (a.item_number||'').localeCompare(b.item_number||'',undefined,{numeric:true});
    });
    if(!items.length){el.innerHTML='<p class="manual-criteria-empty">Nenhum critério cadastrado para este senso ainda.</p>';return}
    el.innerHTML=items.map(c=>`<div class="manual-criteria-item"><span class="num">${c.item_number||'—'}</span><span>${c.question||c.criterion||''}</span><span class="checklist-tag">${c.checklist||''}</span></div>`).join('');
  });
}

// ===== CARREGAMENTO INICIAL =====
async function initPublicPage(){
  const parts=window.location.pathname.split('/').filter(Boolean);
  const slug=parts.length>1?parts[1]:'royal-cargo';
  // Logo oficial só na Royal (ela diz "Royal Cargo Brasil").
  const logoImg=document.getElementById('public-logo-img'),logoTxt=document.getElementById('public-logo-text');
  if(logoImg&&logoTxt){logoImg.style.display=slug==='royal-cargo'?'block':'none';logoTxt.style.display=slug==='royal-cargo'?'none':'flex'}
  try{
    const infoRes=await fetch(`/api/public/${encodeURIComponent(slug)}/info`);
    if(infoRes.ok){
      const info=await infoRes.json();
      const nameEl=document.getElementById('public-company-name');
      if(nameEl)nameEl.textContent=info.name;
      document.title=`Missão Simplificar - ${info.name}`;
    }
    const res=await fetch(`/api/public/${encodeURIComponent(slug)}/records`);
    allData=normalizeDeptNames(await res.json());
  }catch(e){
    console.error('Erro ao carregar dados públicos:',e);
    allData=[];
  }
  renderRanking();
  populatePublicSelosDeptSelect();
  renderSelosTab();

  const savedManual=getConfig('manual_html',null);
  if(savedManual){
    document.getElementById('manual-editable').innerHTML=savedManual;
  }
  renderManualCriteriaLists();
  lucide.createIcons();
}
initPublicPage();
