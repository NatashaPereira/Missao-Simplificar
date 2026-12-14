lucide.createIcons();

// ===== STATE =====
let allData = [];
const PILLARS = ['Utilização','Limpeza','Padronização','Disciplina'];
const PILLAR_COLORS = ['#eab308','#06b6d4','#f43f5e','#10b981'];
let auditResponses = {};
let currentAuditData = null;
let lastSavedAudit = null;

function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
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

// ===== DATA SDK (agora via API Flask, ver static/data-sdk-shim.js) =====
const handler={onDataChanged(data){
  allData=normalizeDeptNames(data);
  refreshAll();
}};
(async()=>{
  await window.dataSdk.init(handler);
})();

// Lista de critérios padrão. Não roda automaticamente — só quando o
// usuário clica em "Carregar Padrão" na aba Critérios, para nunca
// duplicar dados sem querer.
const DEFAULT_CRITERIA = [
  {checklist:'Escritório',senso:'Utilização',item_number:'1.1',question:'Os arquivos, armários, escaninhos, pastas e prateleiras estão organizados?',criterion:'Armários/Lockers sinalizados e sem itens em cima'},
  {checklist:'Escritório',senso:'Utilização',item_number:'1.2',question:'Existe algum material sem uso ou desnecessário no setor?',criterion:'Sem excesso de canetas, papéis, post-its'},
  {checklist:'Escritório',senso:'Utilização',item_number:'1.3',question:'Os objetos de uso pessoal são guardados em local adequado?',criterion:'Sem chaves, capacetes, óculos sobre a mesa'},
  {checklist:'Escritório',senso:'Utilização',item_number:'1.4',question:'Existe organização dos itens sobre as mesas e bancadas?',criterion:'Sem maquiagem/cremes sobre mesa; cabos organizados'},
  {checklist:'Escritório',senso:'Utilização',item_number:'1.5',question:'A pontuação da verificação está visível e atualizada?',criterion:'Quadro de verificação atualizado'},
  {checklist:'Escritório',senso:'Utilização',item_number:'1.6',question:'As pastas digitais estão organizadas?',criterion:'Pastas pessoais e área de trabalho organizadas'},
  {checklist:'Escritório',senso:'Utilização',item_number:'1.7',question:'Organização digital',criterion:'OneDrive e SharePoint organizados'},
  {checklist:'Escritório',senso:'Utilização',item_number:'1.8',question:'Pasta do setor',criterion:'Pasta do setor organizada'},
  {checklist:'Escritório',senso:'Limpeza',item_number:'2.1',question:'O ambiente de trabalho está limpo?',criterion:'Mesa de trabalho limpa; Piso limpo'},
  {checklist:'Escritório',senso:'Limpeza',item_number:'2.2',question:'Os resíduos são descartados corretamente?',criterion:'Estação sem embalagens ou resíduos'},
  {checklist:'Escritório',senso:'Limpeza',item_number:'2.3',question:'Lixeiras',criterion:'Sem lixeiras improvisadas nos setores ou mesas'},
  {checklist:'Escritório',senso:'Padronização',item_number:'3.1',question:'Identificação de equipamentos',criterion:'Monitores identificados'},
  {checklist:'Escritório',senso:'Padronização',item_number:'3.2',question:'Utilização do crachá',criterion:'Colaborador utilizando crachá visível'},
  {checklist:'Escritório',senso:'Padronização',item_number:'3.3',question:'Padronização de arquivos',criterion:'Arquivos com nomes padronizados'},
  {checklist:'Escritório',senso:'Padronização',item_number:'3.4',question:'Padronização de pastas',criterion:'Pastas com nomenclatura padronizada'},
  {checklist:'Escritório',senso:'Disciplina',item_number:'4.1',question:'Segurança da informação',criterion:'Computadores bloqueados quando não em uso'},
  {checklist:'Escritório',senso:'Disciplina',item_number:'4.2',question:'Organização durante a verificação',criterion:'Setor permanece organizado'},
  {checklist:'Escritório',senso:'Disciplina',item_number:'4.3',question:'Atendimento ao responsável pela verificação',criterion:'Equipe receptiva e prestativa'},
  {checklist:'Escritório',senso:'Disciplina',item_number:'4.4',question:'Plano de Ação',criterion:'Plano de ação executado'},
  {checklist:'Escritório',senso:'Disciplina',item_number:'4.5',question:'Continuidade da melhoria',criterion:'Evidência de melhorias contínuas'},
  {checklist:'Área Comum',senso:'Utilização',item_number:'1.1',question:'Uso consciente de energia e água',criterion:'Lâmpadas/TVs desligadas; torneiras sem vazamento'},
  {checklist:'Área Comum',senso:'Utilização',item_number:'1.2',question:'Cozinha organizada',criterion:'Sem potes sobre bancadas; sem utensílios sujos'},
  {checklist:'Área Comum',senso:'Utilização',item_number:'1.3',question:'Banheiros organizados',criterion:'Sem itens pessoais; sem roupas armazenadas'},
  {checklist:'Área Comum',senso:'Utilização',item_number:'1.4',question:'Sala de reunião organizada',criterion:'Mesas e cadeiras organizadas; cabos organizados'},
  {checklist:'Área Comum',senso:'Limpeza',item_number:'2.1',question:'Cozinha e área de descanso',criterion:'Bancadas limpas; sofás e cadeiras limpos'},
  {checklist:'Área Comum',senso:'Limpeza',item_number:'2.2',question:'Banheiros',criterion:'Sem papel no chão; cabines limpas; pia seca'},
  {checklist:'Área Comum',senso:'Limpeza',item_number:'2.3',question:'Salas de reunião',criterion:'Mesas limpas; resíduos removidos'},
  {checklist:'Área Comum',senso:'Padronização',item_number:'3.1',question:'Padrão de utilização',criterion:'Resíduos descartados corretamente; alimentos identificados'},
  {checklist:'Área Comum',senso:'Disciplina',item_number:'4.1',question:'Organização após utilização',criterion:'Utensílios guardados após o uso'},
  {checklist:'Área Comum',senso:'Disciplina',item_number:'4.2',question:'Área Gourmet',criterion:'Porta mantida fechada'},
  {checklist:'Área Comum',senso:'Disciplina',item_number:'4.3',question:'Controle de alimentos',criterion:'Alimentos vencidos descartados'},
];

async function seedDefaultCriteria(){
  if(!confirm('Isso vai adicionar os critérios padrão que ainda não existirem. Continuar?'))return;
  const existing=new Set(getAllCriteria().map(c=>c.checklist+'|'+c.item_number));
  const btn=document.getElementById('seed-criteria-btn');
  btn.disabled=true;btn.textContent='Carregando...';
  let added=0;
  try{
    for(const c of DEFAULT_CRITERIA){
      const key=c.checklist+'|'+c.item_number;
      if(existing.has(key))continue;
      await window.dataSdk.create({type:'criterion',entity_id:uid(),checklist:c.checklist,senso:c.senso,item_number:c.item_number,question:c.question,criterion:c.criterion,status:'active'});
      added++;
    }
  }finally{
    btn.disabled=false;btn.innerHTML='<i data-lucide="refresh-cw" class="w-4 h-4"></i> Carregar Padrão';
    lucide.createIcons();
  }
  alert(`${added} critério(s) adicionado(s).`);
}
document.getElementById('seed-criteria-btn').addEventListener('click',seedDefaultCriteria);

// ===== NAVIGATION =====
function showTab(nav){
  document.querySelectorAll('.tab-content').forEach(t=>t.classList.remove('active'));
  const tab=document.getElementById('tab-'+nav);if(tab)tab.classList.add('active');
  document.querySelectorAll('.nav-link[data-nav]').forEach(l=>l.classList.remove('active'));
  const link=document.querySelector(`.nav-link[data-nav="${nav}"]`);if(link)link.classList.add('active');
  document.getElementById('header-controls').style.display=nav==='dashboard'?'flex':'none';
  document.getElementById('sidebar').classList.remove('open');

  if(nav==='selos'){renderSelosTab()}
  if(nav==='configuracoes'){renderUsersSection();renderActivityLogSection()}
  if(nav==='manual'){renderManualTab()}
  if(nav==='auditoria'){populateAuditorSelect()}

  if(nav==='relatorios'){
    window.currentReportType='';
    document.getElementById('rel-type-label').textContent='';
    document.getElementById('rel-type-selector').classList.remove('hidden');
    document.getElementById('rel-filters-section').classList.remove('show');
    document.getElementById('rel-dept').value='';
    document.getElementById('rel-classification').value='';
    document.getElementById('rel-search').value='';
    document.getElementById('rel-date-from').value='';
    document.getElementById('rel-date-to').value='';
  }
}
document.querySelectorAll('.nav-link[data-nav]').forEach(link=>{link.addEventListener('click',()=>showTab(link.dataset.nav))});
const mobileBtn=document.getElementById('mobile-menu-btn');
if(mobileBtn)mobileBtn.addEventListener('click',()=>document.getElementById('sidebar').classList.toggle('open'));

// ===== REFRESH =====
function refreshAll(){renderSidebarLogo();renderSeasonCard();renderSeasonsConfig();updateDeptSelects();renderDeptTable();renderCriteriaTable();updateDashboard();renderReports();renderRanking();loadConfigUI();if(document.getElementById('tab-selos').classList.contains('active'))renderSelosTab()}

function updateDeptSelects(){
  const depts=getDepts().map(d=>d.name);
  [['dept-select-dash','Todos'],['audit-dept','Selecione...'],['rel-dept','Todos Departamentos']].forEach(([id,ph])=>{
    const sel=document.getElementById(id);if(!sel)return;
    const cur=sel.value;sel.innerHTML=`<option value="">${ph}</option>`;
    depts.forEach(d=>{const o=document.createElement('option');o.value=d;o.textContent=d;sel.appendChild(o)});
    if(cur&&depts.includes(cur))sel.value=cur;
  });
  const selosSel=document.getElementById('selos-dept-select');
  if(selosSel){
    const cur=selosSel.value;
    selosSel.innerHTML='<option value="">Selecione...</option>';
    depts.forEach(d=>{const o=document.createElement('option');o.value=d;o.textContent=d;selosSel.appendChild(o)});
    // Área Comum não disputa selos: só as verificações de Escritório contam.
    if(cur&&[...selosSel.options].some(o=>o.value===cur))selosSel.value=cur;
    else if(!cur&&depts.length)selosSel.value=depts[0];
  }
}

// ===== DASHBOARD =====
// Filtro do Dashboard: "s:<id>" = temporada cadastrada, "AAAA" = ano.
function auditInSeason(dateStr,season){
  if(!season)return true;
  const d=String(dateStr||'').slice(0,10);
  if(!d||d.length<4)return false;
  if(season.startsWith('s:')){
    const se=getSeasons().find(x=>x.id===season.slice(2));
    return se?d>=se.start&&d<=se.end:false;
  }
  return d.slice(0,4)===season;
}

function populateSeasonSelect(){
  const sel=document.getElementById('dash-season-select');
  if(!sel)return;
  const years=[...new Set(getAudits().map(a=>(a.audit_date||'').slice(0,4)).filter(Boolean))].sort((a,b)=>b.localeCompare(a));
  const seasons=getSeasons().filter(se=>seasonStatus(se)!=='next').slice().reverse();
  const cur=sel.value;
  sel.innerHTML='<option value="">Todo o período</option>'
    +(seasons.length?'<optgroup label="Temporadas">'+seasons.map(se=>`<option value="s:${se.id}">${se.name}</option>`).join('')+'</optgroup>':'')
    +(years.length?'<optgroup label="Anos">'+years.map(y=>`<option value="${y}">Ano ${y}</option>`).join('')+'</optgroup>':'');
  const values=[...sel.options].map(o=>o.value);
  // Respeita a escolha da pessoa (inclusive "Todo o período"); só define o padrão na 1ª vez.
  if(sel.dataset.touched==='1'&&values.includes(cur))sel.value=cur;
  else{const now=getSeasons().find(se=>seasonStatus(se)==='current');sel.value=now?'s:'+now.id:(years[0]||'')}
}

function updateDashboard(){
  populateSeasonSelect();
  const dept=document.getElementById('dept-select-dash').value;
  const season=document.getElementById('dash-season-select')?document.getElementById('dash-season-select').value:'';
  let audits=getAudits();
  if(season)audits=audits.filter(a=>auditInSeason(a.audit_date,season));

  let officeAudits=audits.filter(a=>a.audit_type==='Escritório');
  if(dept)officeAudits=officeAudits.filter(a=>a.department===dept);
  const latestOffice=officeAudits.length?officeAudits.reduce((l,c)=>(c.audit_timestamp||'')>(l.audit_timestamp||'')?c:l):null;

  const commonAudits=audits.filter(a=>a.audit_type==='Área Comum');
  const latestCommon=commonAudits.length?commonAudits.reduce((l,c)=>(c.audit_timestamp||'')>(l.audit_timestamp||'')?c:l):null;

  let officeAvg=latestOffice?parseFloat(latestOffice.overall_average)||0:0;
  let commonAvg=latestCommon?parseFloat(latestCommon.overall_average)||0:0;
  let generalAvg=0;
  if(officeAvg>0&&commonAvg>0)generalAvg=(officeAvg+commonAvg)/2;
  else if(officeAvg>0)generalAvg=officeAvg;
  else generalAvg=commonAvg;

  const SCORE_FIELDS=['utilization_score','cleanliness_score','standardization_score','discipline_score'];
  const scores=SCORE_FIELDS.map(f=>{
    let t=0,c=0;
    if(latestOffice&&latestOffice[f]){t+=parseFloat(latestOffice[f]);c++}
    if(latestCommon&&latestCommon[f]){t+=parseFloat(latestCommon[f]);c++}
    return c>0?t/c:0;
  });

  // ----- Sensos -----
  const SENSOS=[
    {name:'Utilização',icon:'layout-grid',color:'#F5A300',soft:'#FFF4DB'},
    {name:'Limpeza',icon:'sparkles',color:'#00A3D7',soft:'#E0F6FD'},
    {name:'Padronização',icon:'clipboard-check',color:'#E6397D',soft:'#FDE7F0'},
    {name:'Disciplina',icon:'shield-check',color:'#14B866',soft:'#E3F8EC'}
  ];
  const hasData=!!(latestOffice||latestCommon);
  document.getElementById('kpi-container').innerHTML=SENSOS.map((sn,i)=>{
    const val=scores[i];const st=dashStatus(val);
    return `<div class="dz-senso" data-pillar="${sn.name}">
      <div class="dz-senso-h"><span class="dz-senso-ic" style="background:${sn.soft};color:${sn.color}"><i data-lucide="${sn.icon}" class="w-4 h-4"></i></span>${sn.name}</div>
      <div class="dz-senso-row"><span class="dz-senso-val">${hasData?fmtPct(val):'—'}</span><span class="dz-senso-emoji">${hasData?st.emoji:'😶'}</span></div>
      <div class="dz-bar"><div style="width:${hasData?val:0}%;background:${st.line}"></div></div>
      <div style="margin-top:9px">${hasData?`<span class="dz-chip" style="background:${st.bg};color:${st.fg}">${st.label}</span>`:'<span class="dz-chip" style="background:#F1F2F4;color:#6B7280">Sem dados</span>'}</div>
    </div>`;
  }).join('');

  // ----- Topo -----
  const avgSt=dashStatus(generalAvg);
  const seasonSel=document.getElementById('dash-season-select');
  const periodTxt=seasonSel&&seasonSel.selectedIndex>=0?seasonSel.options[seasonSel.selectedIndex].text:'';
  document.getElementById('dz-context').textContent=`${dept||'Todos os setores'}${periodTxt?' · '+periodTxt:''}`;
  document.getElementById('dz-face').textContent=hasData?avgSt.emoji:'😶';
  document.getElementById('dz-headline').innerHTML=hasData?avgSt.headline:'Ainda não há verificações neste período.';
  document.getElementById('dz-avg').textContent=hasData?fmtPct(generalAvg):'—';
  document.getElementById('dash-office-avg').textContent=latestOffice?fmtPct(officeAvg):'—';
  document.getElementById('dash-common-avg').textContent=latestCommon?fmtPct(commonAvg):'—';

  // ----- Próximo passo: olha o senso mais fraco -----
  document.getElementById('dz-tip-text').innerHTML=hasData?dashNextStep(scores,SENSOS.map(x=>x.name)):'Façam a primeira verificação para ver como está o setor.';

  // ----- Rodapé -----
  document.getElementById('sector-text-2').textContent=hasData?avgSt.label:'—';
  document.getElementById('sector-text-2').style.color=hasData?avgSt.fg:'';
  let scopedAudits=audits.filter(a=>a.audit_type==='Escritório'?(!dept||a.department===dept):true);
  document.getElementById('dash-audit-count').textContent=scopedAudits.length;
  if(scopedAudits.length){
    const sorted=[...scopedAudits].sort((a,b)=>(b.audit_timestamp||'0').localeCompare(a.audit_timestamp||'0'));
    document.getElementById('dash-last-audit').textContent=fmtDateBr(sorted[0].audit_date);
  }else{
    document.getElementById('dash-last-audit').textContent='—';
  }
  lucide.createIcons();

  renderHeroLevel(dept);
  renderEvolutionChart(dept,season);
}
document.getElementById('dept-select-dash').addEventListener('change',updateDashboard);
const dashSeasonSelectEl=document.getElementById('dash-season-select');
if(dashSeasonSelectEl)dashSeasonSelectEl.addEventListener('change',()=>{dashSeasonSelectEl.dataset.touched='1';updateDashboard()});

// ===== DASHBOARD: textos e faixas amigáveis =====
// Usa as faixas de Configurações (Ótimo/Bom/Regular). No Dashboard,
// Rótulos iguais aos de Configurações: Ótimo, Bom, Regular e Ruim.
function dashStatus(v){
  const otimo=parseFloat(getConfig('otimo','95')),bom=parseFloat(getConfig('bom','80')),regular=parseFloat(getConfig('regular','60'));
  if(v>=otimo)return{key:'otimo',label:'Ótimo',emoji:'😀',bg:'#DCFCE7',fg:'#166534',line:'#16A34A',headline:'Vocês estão <em>arrasando!</em>'};
  if(v>=bom)return{key:'bom',label:'Bom',emoji:'🙂',bg:'#DBEAFE',fg:'#1D4ED8',line:'#2563EB',headline:'Vocês estão <em>no caminho certo!</em>'};
  if(v>=regular)return{key:'regular',label:'Regular',emoji:'😐',bg:'#FEF3C7',fg:'#B45309',line:'#F59E0B',headline:'Vocês precisam de <em>atenção.</em>'};
  return{key:'ruim',label:'Ruim',emoji:'☹️',bg:'#FEE2E2',fg:'#B91C1C',line:'#EF4444',headline:'Hora de <em>arrumar a casa!</em>'};
}
function fmtPct(v){return (Math.round((v||0)*10)/10).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%'}
function fmtDateBr(d){const p=String(d||'').slice(0,10).split('-');return p.length===3?`${p[2]}/${p[1]}/${p[0]}`:'—'}
function dashNextStep(scores,names){
  const otimo=parseFloat(getConfig('otimo','95')),bom=parseFloat(getConfig('bom','80'));
  let i=0;scores.forEach((v,k)=>{if(v<scores[i])i=k});
  const v=scores[i],n=names[i];
  if(v>=otimo)return 'Todos os sensos estão em <b>Ótimo</b>! Mantenham o ritmo para conquistar os selos Absolutos. 🏆';
  if(v>=bom)return `Falta pouco para o Ótimo: levem <b>${n}</b> de ${fmtPct(v)} para ${otimo}%.`;
  return `Melhorem a <b>${n}</b> (${fmtPct(v)}): é o senso que mais puxa a nota para baixo. Chegando a ${bom}%, ele sobe para <b>Bom</b>.`;
}

// ===== NÍVEL / XP (hero) =====
const DASHBOARD_LEVELS=[
  {key:'bronze',label:'BRONZE',min:0,icon:'🥉'},
  {key:'prata',label:'PRATA',min:0.3,icon:'🥈'},
  {key:'ouro',label:'OURO',min:0.6,icon:'🥇'},
  {key:'diamante',label:'DIAMANTE',min:0.85,icon:'💎'}
];
const DASHBOARD_MAX_XP=3000;

function renderHeroLevel(dept){
  const iconEl=document.getElementById('hero-level-icon');
  const labelEl=document.getElementById('hero-level-label-text');
  const fillEl=document.getElementById('hero-xp-fill');
  const xpLabelEl=document.getElementById('hero-xp-label');
  const nextEl=document.getElementById('hero-next-level');
  if(!iconEl)return;

  // Se nenhum departamento estiver selecionado, usa a média de todos.
  const depts=dept?[dept]:getDepts().map(d=>d.name);
  let ratios=depts.map(d=>{
    const statuses=computeAllBadgeStatuses(d);
    const unlocked=BADGES.filter(b=>statuses[b.id]&&statuses[b.id].unlocked).length;
    return BADGES.length?unlocked/BADGES.length:0;
  });
  const ratio=ratios.length?ratios.reduce((s,r)=>s+r,0)/ratios.length:0;

  let current=DASHBOARD_LEVELS[0];
  DASHBOARD_LEVELS.forEach(l=>{if(ratio>=l.min)current=l});
  const idx=DASHBOARD_LEVELS.indexOf(current);
  const next=DASHBOARD_LEVELS[idx+1]||null;

  const xp=Math.round(ratio*DASHBOARD_MAX_XP);
  const nextXp=next?Math.round(next.min*DASHBOARD_MAX_XP):DASHBOARD_MAX_XP;
  const barFrom=Math.round(current.min*DASHBOARD_MAX_XP);
  const barTo=next?nextXp:DASHBOARD_MAX_XP;
  const barFrac=barTo>barFrom?Math.min(1,Math.max(0,(xp-barFrom)/(barTo-barFrom))):1;

  iconEl.textContent=current.icon;
  labelEl.textContent=current.label.charAt(0)+current.label.slice(1).toLowerCase();
  fillEl.style.width=(barFrac*100)+'%';
  xpLabelEl.textContent=`${xp.toLocaleString('pt-BR')} / ${nextXp.toLocaleString('pt-BR')} XP`;
  const nextName=next?next.label.charAt(0)+next.label.slice(1).toLowerCase():'';
  nextEl.textContent=next?`Faltam ${Math.max(0,nextXp-xp).toLocaleString('pt-BR')} XP para o ${next.icon} ${nextName}`:'Nível máximo atingido! 👑';
  lucide.createIcons();
}

// ===== GRÁFICO EVOLUÇÃO =====
// Setor escolhido: um ponto por verificação. "Todos": média por mês.
// Fundo colorido pelas faixas de Configurações e linha da meta (Bom).
let dashEvoMode='geral';
function renderEvolutionChart(dept,season){
  const wrap=document.getElementById('evo-chart-wrap');
  if(!wrap)return;
  let audits=getAudits().filter(a=>a.audit_type==='Escritório');
  if(dept)audits=audits.filter(a=>a.department===dept);
  if(season)audits=audits.filter(a=>auditInSeason(a.audit_date,season));
  audits=[...audits].sort((a,b)=>(a.audit_timestamp||a.audit_date||'').localeCompare(b.audit_timestamp||b.audit_date||''));
  const FIELDS=[['Utilização','utilization_score','#F5A300'],['Limpeza','cleanliness_score','#00A3D7'],['Padronização','standardization_score','#E6397D'],['Disciplina','discipline_score','#14B866']];
  const monthNames=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  let points=[];
  if(dept){
    points=audits.map(a=>({label:fmtDateBr(a.audit_date).slice(0,5),full:fmtDateBr(a.audit_date),v:parseFloat(a.overall_average)||0,s:FIELDS.map(f=>parseFloat(a[f[1]])||0)}));
  }else{
    const by={};
    audits.forEach(a=>{const k=(a.audit_date||'').slice(0,7);if(!k)return;(by[k]=by[k]||[]).push(a)});
    points=Object.keys(by).sort().map(k=>{const l=by[k];const avg=f=>l.reduce((t,a)=>t+(parseFloat(a[f])||0),0)/l.length;
      const lbl=monthNames[parseInt(k.slice(5,7),10)-1]+'/'+k.slice(2,4);
      return{label:lbl,full:lbl+' ('+l.length+(l.length===1?' verificação)':' verificações)'),v:avg('overall_average'),s:FIELDS.map(f=>avg(f[1]))}});
  }
  document.getElementById('dz-chart-sub').textContent=dept?'Média geral em cada verificação do setor':'Média geral de todos os setores, mês a mês';
  const gain=document.getElementById('dz-gain');
  if(points.length<2){
    wrap.innerHTML='<p class="text-xs text-gray-400 text-center py-10">Ainda não há verificações suficientes para mostrar a evolução (são necessárias pelo menos 2).</p>';
    document.getElementById('dz-legend').innerHTML='';gain.classList.add('hidden');return;
  }
  const diff=points[points.length-1].v-points[0].v;
  gain.classList.remove('hidden');
  gain.style.background=diff>=0?'#DCFCE7':'#FEE2E2';gain.style.color=diff>=0?'#166534':'#B91C1C';
  gain.textContent=`${diff>=0?'⬆ +':'⬇ '}${(Math.round(diff*10)/10).toLocaleString('pt-BR')} pontos desde ${dept?'a 1ª':'o 1º mês'}`;

  const otimo=parseFloat(getConfig('otimo','95')),bom=parseFloat(getConfig('bom','80')),regular=parseFloat(getConfig('regular','60'));
  const allVals=points.flatMap(p=>dashEvoMode==='geral'?[p.v]:p.s);
  const mn=Math.max(0,Math.floor((Math.min(...allVals,regular)-10)/10)*10),mx=100;
  const W=1000,H=270,L=44,R=40,T=26,B=30;
  const x=i=>L+(points.length===1?0:i*(W-L-R)/(points.length-1));
  const y=v=>T+(mx-Math.max(mn,Math.min(mx,v)))*(H-T-B)/(mx-mn);
  // Fundo branco, só com grade cinza-clara (sem faixas coloridas).
  let h='';
  for(let t=mn;t<=100;t+=10)h+=`<line x1="${L}" y1="${y(t)}" x2="${W-R}" y2="${y(t)}" stroke="#F1F2F4" stroke-width="1"/>`;
  [...new Set([mn,regular,bom,100])].filter(t=>t>=mn).forEach(t=>{h+=`<text x="${L-6}" y="${y(t)+4}" text-anchor="end" font-size="10.5" fill="#6B7280" font-weight="600">${t}%</text>`});
  h+=`<line x1="${L}" y1="${y(bom)}" x2="${W-R}" y2="${y(bom)}" stroke="#17202A" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="5 4"/>`;
  const step=Math.ceil(points.length/10);
  points.forEach((p,i)=>{if(i%step===0||i===points.length-1)h+=`<text x="${x(i)}" y="${H-9}" text-anchor="middle" font-size="10.5" fill="#6B7280" font-weight="600">${p.label}</text>`});
  if(dashEvoMode==='geral'){
    const pts=points.map((p,i)=>`${x(i)},${y(p.v)}`).join(' ');
    
    h+=`<polyline points="${pts}" fill="none" stroke="#2451F5" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    let best=0;points.forEach((p,i)=>{if(p.v>points[best].v)best=i});
    const showVals=points.length<=12;
    points.forEach((p,i)=>{
      const last=i===points.length-1;
      h+=`<g class="dz-pt" data-i="${i}"><circle cx="${x(i)}" cy="${y(p.v)}" r="${last?14:12}" fill="#fff" stroke="${dashStatus(p.v).line}" stroke-width="${last?3.5:2.5}"/><text x="${x(i)}" y="${y(p.v)+5}" text-anchor="middle" font-size="14">${dashStatus(p.v).emoji}</text>`;
      if(showVals||last)h+=`<text x="${x(i)}" y="${y(p.v)-19}" text-anchor="middle" font-size="11" font-weight="800" fill="#17202A">${fmtPct(p.v)}</text>`;
      if(i===best)h+=`<text x="${x(i)+13}" y="${y(p.v)-11}" font-size="13">⭐</text>`;
      h+='</g>';
    });
  }else{
    FIELDS.forEach((f,k)=>{
      const pts=points.map((p,i)=>`${x(i)},${y(p.s[k])}`).join(' ');
      h+=`<polyline points="${pts}" fill="none" stroke="${f[2]}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
      points.forEach((p,i)=>{h+=`<circle class="dz-pt" data-i="${i}" data-k="${k}" cx="${x(i)}" cy="${y(p.s[k])}" r="5" fill="#fff" stroke="${f[2]}" stroke-width="2.5"/>`});
    });
  }
  wrap.innerHTML=`<svg viewBox="0 0 ${W} ${H}" class="w-full" style="height:auto;display:block">${h}</svg><div class="dz-tt"></div>`;
  document.getElementById('dz-legend').innerHTML=dashEvoMode==='geral'
    ?[['Ótimo','#16A34A'],['Bom','#2563EB'],['Regular','#F59E0B'],['Ruim','#EF4444']].map(b=>`<span><i style="background:#fff;border:2.5px solid ${b[1]};border-radius:50%"></i>${b[0]}</span>`).join('')+`<span><i style="width:16px;height:0;border-top:2px dashed #9CA3AF;border-radius:0"></i>Meta ${bom}%</span><span>⭐ melhor resultado</span>`
    :FIELDS.map(f=>`<span><i style="background:${f[2]}"></i>${f[0]}</span>`).join('');
  const svg=wrap.querySelector('svg'),tt=wrap.querySelector('.dz-tt');
  wrap.querySelectorAll('.dz-pt').forEach(g=>{
    const show=()=>{
      const i=+g.dataset.i,k=g.dataset.k!==undefined?+g.dataset.k:null;
      const v=k===null?points[i].v:points[i].s[k];
      const prev=i?(k===null?points[i-1].v:points[i-1].s[k]):null;
      const d=prev===null?'primeiro ponto':`${v-prev>=0?'+':''}${(Math.round((v-prev)*10)/10).toLocaleString('pt-BR')} pts`;
      tt.innerHTML=`${k===null?'':FIELDS[k][0]+' · '}${points[i].full}<br><b>${fmtPct(v)} · ${dashStatus(v).label}</b><br>${d}`;
      const r=svg.getBoundingClientRect();
      tt.style.left=(x(i)/W*r.width)+'px';tt.style.top=(y(v)/H*r.height-6)+'px';tt.style.opacity=1;
    };
    g.addEventListener('mouseenter',show);g.addEventListener('click',show);
    g.addEventListener('mouseleave',()=>{tt.style.opacity=0});
  });
}
document.querySelectorAll('.dz-seg button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.dz-seg button').forEach(x=>x.classList.toggle('active',x===b));
  dashEvoMode=b.dataset.evo;
  renderEvolutionChart(document.getElementById('dept-select-dash').value,document.getElementById('dash-season-select')?document.getElementById('dash-season-select').value:'');
}));

// ===== DEPARTMENTS =====
function renderDeptTable(){
  const grid=document.getElementById('dept-grid');if(!grid)return;
  grid.innerHTML='';
  getAllDepts().forEach(d=>{
    const card=document.createElement('div');
    card.className='kpi-card p-4 flex flex-col justify-between cursor-pointer group hover:shadow-lg transition';
    card.style.minHeight='140px';
    const statusColor=d.status==='inactive'?'#dc2626':'#16a34a';
    const statusText=d.status==='inactive'?'Inativo':'Ativo';
    card.innerHTML=`<div><h3 class="font-extrabold text-lg text-gray-800 mb-1 group-hover:text-emerald-600 transition">${d.name||''}</h3><p class="text-xs text-gray-500 mb-3">${d.responsible||'Sem responsável'}</p></div><div class="flex justify-between items-end"><span class="text-xs px-3 py-1 rounded-full font-semibold" style="background:${statusColor}20;color:${statusColor};border:1px solid ${statusColor}40">${statusText}</span><div class="flex gap-1"><button class="edit-dept px-2 py-1 text-blue-600 text-xs font-semibold hover:bg-blue-50 rounded transition">✏️</button><button class="del-dept px-2 py-1 text-red-600 text-xs font-semibold hover:bg-red-50 rounded transition">🗑️</button></div></div>`;
    card.querySelector('.edit-dept').addEventListener('click',()=>openDeptForm(d));
    card.querySelector('.del-dept').addEventListener('click',async()=>{if(confirm('Excluir este departamento?'))await window.dataSdk.delete(d)});
    grid.appendChild(card);
  });
}
function parseFormerNames(txt){return [...new Set(String(txt||'').split(/[\n;]+/).map(x=>x.trim()).filter(Boolean))]}
// Nomes de verificações que não batem com nenhum departamento atual
// (ex.: setor renomeado antes desta correção). Sugeridos no formulário.
function orphanAuditDeptNames(){
  const known=new Set(getAllDepts().map(d=>d.name));
  const count={};
  getAudits().forEach(a=>{const n=a.department;if(n&&n!=='Área Comum'&&!known.has(n))count[n]=(count[n]||0)+1});
  return Object.entries(count).sort((a,b)=>b[1]-a[1]);
}
function renderDeptOrphans(){
  const box=document.getElementById('dept-orphans');if(!box)return;
  const list=orphanAuditDeptNames();
  if(!list.length){box.classList.add('hidden');box.innerHTML='';return}
  box.classList.remove('hidden');
  box.innerHTML='<p class="font-semibold mb-1">Verificações com nome de setor que não existe mais:</p>'+list.map(([n,c])=>`<button type="button" class="dept-orphan-btn" data-name="${n.replace(/"/g,'&quot;')}">+ ${n} <span class="opacity-70">(${c})</span></button>`).join('')+'<p class="mt-1 opacity-80">Toque para vincular ao setor que você está editando.</p>';
  box.querySelectorAll('.dept-orphan-btn').forEach(b=>b.addEventListener('click',()=>{
    const ta=document.getElementById('dept-former-names');
    ta.value=parseFormerNames(ta.value+'\n'+b.dataset.name).join('\n');
  }));
}
function openDeptForm(d){
  document.getElementById('dept-modal').classList.add('show');
  document.getElementById('dept-modal-title').textContent=d?'Editar Departamento':'Novo Departamento';
  document.getElementById('dept-name').value=d?d.name||'':'';
  document.getElementById('dept-responsible').value=d?d.responsible||'':'';
  document.getElementById('dept-former-names').value=d&&Array.isArray(d.former_names)?d.former_names.join('\n'):'';
  document.getElementById('dept-edit-id').value=d?d.__backendId:'';
  renderDeptOrphans();
}
document.getElementById('add-dept-btn').addEventListener('click',()=>openDeptForm(null));
document.getElementById('cancel-dept').addEventListener('click',()=>document.getElementById('dept-modal').classList.remove('show'));
document.getElementById('dept-form').addEventListener('submit',async(e)=>{
  e.preventDefault();
  const name=document.getElementById('dept-name').value.trim();if(!name)return;
  const responsible=document.getElementById('dept-responsible').value.trim();
  const editId=document.getElementById('dept-edit-id').value;
  let former=parseFormerNames(document.getElementById('dept-former-names').value);
  const btn=e.target.querySelector('button[type="submit"]');btn.disabled=true;btn.textContent='Salvando...';
  try{
    if(editId){
      const ex=allData.find(r=>r.__backendId===editId);
      if(ex){
        // Ao renomear, o nome antigo vira "nome anterior" para manter o histórico.
        if(ex.name&&ex.name!==name)former.push(ex.name);
        former=[...new Set(former)].filter(n=>n!==name);
        await window.dataSdk.update({...ex,name,responsible,former_names:former});
      }
    }
    else{await window.dataSdk.create({type:'department',entity_id:uid(),name,responsible,status:'active',former_names:former.filter(n=>n!==name)})}
    document.getElementById('dept-modal').classList.remove('show');document.getElementById('dept-form').reset();document.getElementById('dept-edit-id').value='';
  }finally{btn.disabled=false;btn.textContent='Salvar'}
});

// ===== CRITERIA =====
function renderCriteriaTable(){
  const tbody=document.getElementById('criteria-table');
  const typeF=document.getElementById('filter-type-crit').value;
  const pillarF=document.getElementById('filter-pillar-crit').value;
  let crits=getAllCriteria();
  if(typeF)crits=crits.filter(c=>c.checklist===typeF);
  if(pillarF)crits=crits.filter(c=>c.senso===pillarF);
  crits.sort((a,b)=>(a.checklist||'').localeCompare(b.checklist||'')||(a.item_number||'').localeCompare(b.item_number||'',undefined,{numeric:true}));
  tbody.innerHTML='';
  crits.forEach(c=>{
    const tr=document.createElement('tr');tr.className='border-b hover:bg-gray-50';
    tr.innerHTML=`<td class="p-2 text-xs">${c.checklist||''}</td><td class="p-2 text-xs">${c.senso||''}</td><td class="p-2 text-xs">${c.ambiente?`<span class="ambiente-tag">${c.ambiente}</span>`:'<span class="text-gray-300">—</span>'}</td><td class="p-2 text-xs font-bold">${c.item_number||''}</td><td class="p-2 text-xs">${c.question||''}</td><td class="p-2 text-xs text-gray-500">${c.criterion||''}</td><td class="p-2 text-xs text-center">${c.status!=='inactive'?'✓':'✗'}</td><td class="p-2 flex gap-1"><button class="edit-crit text-blue-600 text-xs font-semibold">Editar</button><button class="del-crit text-red-500 text-xs font-semibold">Excluir</button></td>`;
    tr.querySelector('.edit-crit').addEventListener('click',()=>openCriterionForm(c));
    tr.querySelector('.del-crit').addEventListener('click',async()=>{if(confirm('Excluir este critério?'))await window.dataSdk.delete(c)});
    tbody.appendChild(tr);
  });
}
document.getElementById('filter-type-crit').addEventListener('change',renderCriteriaTable);
document.getElementById('filter-pillar-crit').addEventListener('change',renderCriteriaTable);
function openCriterionForm(c){
  document.getElementById('criterion-modal').classList.add('show');
  document.getElementById('criterion-modal-title').textContent=c?'Editar Critério':'Novo Critério';
  document.getElementById('crit-checklist').value=c?c.checklist||'':'';
  document.getElementById('crit-senso').value=c?c.senso||'':'';
  document.getElementById('crit-item').value=c?c.item_number||'':'';
  document.getElementById('crit-question').value=c?c.question||'':'';
  document.getElementById('crit-criterion').value=c?c.criterion||'':'';
  document.getElementById('crit-ambiente').value=c?c.ambiente||'':'';
  document.getElementById('crit-edit-id').value=c?c.__backendId:'';
  refreshAmbienteField();
}
const DEFAULT_AMBIENTES={'Área Comum':['Banheiro','Espaço Gourmet','Sala de Reuniões'],'Escritório':['Estação de trabalho','Armários e arquivos','Organização digital']};
function refreshAmbienteField(){
  const checklist=document.getElementById('crit-checklist').value;
  document.getElementById('crit-ambiente-wrap').classList.toggle('hidden',!checklist);
  // Sugere os ambientes já usados no mesmo checklist + alguns padrões.
  const used=getAllCriteria().filter(c=>c.checklist===checklist).map(c=>(c.ambiente||'').trim()).filter(Boolean);
  const opts=[...new Set([...(DEFAULT_AMBIENTES[checklist]||[]),...used])].sort((a,b)=>a.localeCompare(b));
  document.getElementById('crit-ambiente').placeholder='Ex: '+((DEFAULT_AMBIENTES[checklist]||[]).join(', ')||'Estação de trabalho');
  document.getElementById('crit-ambiente-list').innerHTML=opts.map(a=>`<option value="${a.replace(/"/g,'&quot;')}"></option>`).join('');
}
document.getElementById('crit-checklist').addEventListener('change',refreshAmbienteField);
document.getElementById('add-criterion-btn').addEventListener('click',()=>openCriterionForm(null));
document.getElementById('cancel-criterion').addEventListener('click',()=>document.getElementById('criterion-modal').classList.remove('show'));
document.getElementById('criterion-form').addEventListener('submit',async(e)=>{
  e.preventDefault();
  const data={type:'criterion',entity_id:uid(),checklist:document.getElementById('crit-checklist').value,senso:document.getElementById('crit-senso').value,item_number:document.getElementById('crit-item').value,question:document.getElementById('crit-question').value,criterion:document.getElementById('crit-criterion').value,ambiente:document.getElementById('crit-ambiente').value.trim(),status:'active'};
  const editId=document.getElementById('crit-edit-id').value;
  try{
    if(editId){const ex=allData.find(r=>r.__backendId===editId);if(ex)await window.dataSdk.update({...ex,checklist:data.checklist,senso:data.senso,item_number:data.item_number,question:data.question,criterion:data.criterion,ambiente:data.ambiente})}
    else{await window.dataSdk.create(data)}
    document.getElementById('criterion-modal').classList.remove('show');document.getElementById('criterion-form').reset();document.getElementById('crit-edit-id').value='';refreshAmbienteField();
  }catch(err){}
});

// ===== AUDIT =====
document.getElementById('audit-date').value=new Date().toISOString().slice(0,10);

document.getElementById('audit-start-btn').addEventListener('click',()=>{
  const selectedType=document.querySelector('input[name="audit-type"]:checked');
  const auditor=document.getElementById('audit-auditor').value.trim();
  const errElem=document.getElementById('audit-start-err');
  if(!selectedType){errElem.textContent='Selecione um tipo de verificação.';errElem.classList.remove('hidden');return}
  if(!auditor){errElem.textContent='Informe o nome do responsável pela verificação.';errElem.classList.remove('hidden');return}
  errElem.classList.add('hidden');errElem.textContent='';
  loadChecklistForType(selectedType.value);
});

function initAuditTypeRadios(){
  const group=document.getElementById('audit-type-radio-group');
  group.innerHTML='';
  const types=['Escritório','Área Comum'];
  types.forEach(type=>{
    const label=document.createElement('label');
    label.className='flex items-center gap-2 cursor-pointer p-3 border-2 rounded-lg transition hover:border-emerald-400';
    label.innerHTML=`<input type="radio" name="audit-type" value="${type}" class="audit-type-radio w-4 h-4 accent-emerald-600"> <span class="text-sm font-semibold">${type}</span>`;
    label.querySelector('input').addEventListener('change',()=>{
      document.querySelectorAll('#audit-type-radio-group label').forEach(l=>l.classList.remove('border-emerald-600','bg-emerald-50'));
      label.classList.add('border-emerald-600','bg-emerald-50');
      updateChecklistOnTypeChange(type);
    });
    group.appendChild(label);
  });
}

function updateChecklistOnTypeChange(auditType){
  const dc=document.getElementById('audit-dept-container');
  if(auditType==='Escritório'){dc.classList.remove('hidden')}else{dc.classList.add('hidden');document.getElementById('audit-dept').value=''}
}

function loadChecklistForType(auditType){
  auditResponses={};
  currentAuditData={auditType,dept:auditType==='Escritório'?document.getElementById('audit-dept').value:null,auditor:document.getElementById('audit-auditor').value.trim(),date:document.getElementById('audit-date').value};

  const container=document.getElementById('audit-checklist-container');
  container.innerHTML='';
  const crits=getUniqueCriteria(auditType);
  if(!crits.length){container.innerHTML=`<p class="text-gray-400 text-sm">Nenhum critério cadastrado para ${auditType}.</p>`}
  else{buildChecklistUI(crits,auditType,container)}

  document.getElementById('checklist-title').textContent=`📋 Checklist ${auditType}`;
  document.getElementById('audit-step-info').classList.add('hidden');
  document.getElementById('audit-step-checklist').classList.remove('hidden');
}
initAuditTypeRadios();

function getUniqueCriteria(checklistType){
  const all=getCriteria().filter(c=>c.checklist===checklistType);
  const seen=new Set();const result=[];
  all.sort((a,b)=>{
    const itemCmp=(a.item_number||'').localeCompare(b.item_number||'',undefined,{numeric:true});
    if(itemCmp!==0)return itemCmp;
    return(a.__backendId||'').localeCompare(b.__backendId||'');
  });
  all.forEach(c=>{
    const key=c.checklist+'|'+c.item_number;
    if(!seen.has(key)){seen.add(key);result.push(c)}
  });
  return result;
}

// Avaliação por porcentagem (0–100). Faixas: >=80 Atende, 40–79 Parcial, <40 Não atende.
// Verificações antigas (sem "score") continuam valendo 100/50/0.
const SCORE_STYLE={atende:{label:'Atende',color:'#2F855A',bg:'#dcfce7'},parcial:{label:'Parcial',color:'#ca8a04',bg:'#fef9c3'},nao:{label:'Não atende',color:'#dc2626',bg:'#fee2e2'}};
function categoryFromScore(v){return v>=80?'atende':v>=40?'parcial':'nao'}
function scoreOf(r){if(!r)return 0;if(typeof r.score==='number')return r.score;return r.response==='atende'?100:r.response==='parcial'?50:0}

function buildChecklistUI(crits,checklistType,container){
  PILLARS.forEach(pillar=>{
    const items=crits.filter(c=>c.senso===pillar);
    if(!items.length)return;
    const section=document.createElement('div');section.className='mb-4';
    section.innerHTML=`<h4 class="font-bold text-sm text-gray-700 mb-2 border-b pb-1 flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-emerald-500"></span>${pillar}</h4>`;
    items.forEach(c=>{
      const key=checklistType+'|'+c.__backendId;
      auditResponses[key]={response:null,score:null,observation:'',photos:[],entity_id:c.entity_id};
      const row=document.createElement('div');row.className='p-3 bg-gray-50 rounded-lg mb-2';
      row.innerHTML=`<div class="mb-1"><span class="text-xs font-bold text-emerald-700 mr-2">${c.item_number}</span>${c.ambiente?`<span class="ambiente-tag mr-2">${c.ambiente}</span>`:''}<span class="text-sm font-medium text-gray-800">${c.question}</span></div>${c.criterion?`<p class="text-xs text-gray-500 mb-2">${c.criterion}</p>`:''}<div class="score-wrap untouched mb-2" data-key="${key}"><div class="flex items-center gap-3"><div class="flex-1 min-w-0"><input type="range" min="0" max="100" step="1" value="0" class="score-slider" data-key="${key}" aria-label="Percentual de atendimento do item ${c.item_number}"><div class="score-ticks">${[0,25,50,75,100].map(v=>`<span data-key="${key}" data-v="${v}">${v}%</span>`).join('')}</div></div><div class="flex flex-col items-end gap-1 shrink-0"><div class="flex items-center gap-1"><button type="button" class="score-step" data-key="${key}" data-d="-1" aria-label="Diminuir 1%">−</button><span class="score-pct" data-key="${key}">—</span><button type="button" class="score-step" data-key="${key}" data-d="1" aria-label="Aumentar 1%">+</button></div><span class="score-chip" data-key="${key}">Arraste para avaliar</span></div></div></div><div class="mb-2"><input class="obs-input w-full border rounded px-2 py-1 text-xs" placeholder="Observação" data-key="${key}"></div><div class="mb-1"><div class="flex items-center gap-2 flex-wrap"><label class="photo-btn cursor-pointer flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border rounded-lg bg-white hover:bg-gray-100" data-key="${key}"><i data-lucide="camera" class="w-3.5 h-3.5"></i> <span class="photo-btn-label">Foto (0/3)</span><input type="file" accept="image/*" capture="environment" class="photo-input hidden" data-key="${key}"></label></div><div class="photo-thumbs flex gap-2 flex-wrap mt-2" data-key="${key}"></div><p class="photo-status text-[11px] text-gray-400 mt-1 hidden" data-key="${key}"></p></div>`;
      section.appendChild(row);
    });
    container.appendChild(section);
  });
  const setScore=(key,v)=>{
    v=Math.max(0,Math.min(100,Math.round(+v)));
    const k=cssEscape(key);
    const wrap=container.querySelector(`.score-wrap[data-key="${k}"]`);
    const slider=container.querySelector(`.score-slider[data-key="${k}"]`);
    const pct=container.querySelector(`.score-pct[data-key="${k}"]`);
    const chip=container.querySelector(`.score-chip[data-key="${k}"]`);
    const cat=categoryFromScore(v);const st=SCORE_STYLE[cat];
    auditResponses[key].score=v;auditResponses[key].response=cat;
    slider.value=v;wrap.classList.remove('untouched');
    pct.textContent=v+'%';pct.style.color=st.color;
    chip.textContent=st.label;chip.style.background=st.bg;chip.style.color=st.color;
    slider.style.setProperty('--thumb',st.color);
    slider.style.background=`linear-gradient(to right,${st.color} 0%,${st.color} ${v}%,#e5e7eb ${v}%,#e5e7eb 100%)`;
  };
  container.querySelectorAll('.score-slider').forEach(sl=>sl.addEventListener('input',()=>setScore(sl.dataset.key,sl.value)));
  container.querySelectorAll('.score-ticks span').forEach(t=>t.addEventListener('click',()=>setScore(t.dataset.key,t.dataset.v)));
  container.querySelectorAll('.score-step').forEach(b=>b.addEventListener('click',()=>{
    const cur=auditResponses[b.dataset.key].score;
    setScore(b.dataset.key,cur===null?(+b.dataset.d>0?1:0):cur+(+b.dataset.d));
  }));
  container.querySelectorAll('.obs-input').forEach(inp=>{inp.addEventListener('input',()=>{auditResponses[inp.dataset.key].observation=inp.value})});
  container.querySelectorAll('.photo-input').forEach(inp=>{inp.addEventListener('change',async(e)=>{
    const key=inp.dataset.key;
    const file=e.target.files[0];
    inp.value=''; // limpa logo para permitir escolher a mesma foto de novo e evitar estado travado
    if(!file)return;
    if(!auditResponses[key].photos)auditResponses[key].photos=[];
    if(auditResponses[key].photos.length>=3){alert('Máximo de 3 fotos por critério.');return}
    if(file.size>10*1024*1024){alert('Essa foto é muito grande (máx. 10MB). Tente outra ou tire com menos resolução.');return}
    const statusEl=document.querySelector(`.photo-status[data-key="${cssEscape(key)}"]`);
    if(statusEl){statusEl.textContent='Processando foto...';statusEl.classList.remove('hidden')}
    try{
      const compressed=await compressImage(file,1280,0.72);
      auditResponses[key].photos.push(compressed);
      renderPhotoThumbs(key);
      if(statusEl)statusEl.classList.add('hidden');
    }catch(err){
      console.error('Erro ao processar foto:',err);
      if(statusEl){statusEl.textContent='Não foi possível processar essa foto. Tente novamente.';statusEl.classList.remove('hidden')}
      else alert('Não foi possível processar essa foto. Tente novamente ou escolha outra imagem.');
    }
  })});
  container.querySelectorAll('.photo-thumbs').forEach(el=>renderPhotoThumbs(el.dataset.key));
  lucide.createIcons();
}

function cssEscape(s){return String(s).replace(/["\\]/g,'\\$&')}

function compressImage(file,maxDim,quality){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(reader.error||new Error('Falha ao ler arquivo'));
    reader.onload=()=>{
      const img=new Image();
      img.onerror=()=>reject(new Error('Falha ao carregar imagem'));
      img.onload=()=>{
        try{
          let w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
          if(!w||!h){reject(new Error('Imagem inválida'));return}
          if(w>maxDim||h>maxDim){
            if(w>h){h=Math.round(h*maxDim/w);w=maxDim}
            else{w=Math.round(w*maxDim/h);h=maxDim}
          }
          const canvas=document.createElement('canvas');
          canvas.width=w;canvas.height=h;
          const ctx=canvas.getContext('2d');
          ctx.drawImage(img,0,0,w,h);
          const dataUrl=canvas.toDataURL('image/jpeg',quality);
          if(!dataUrl||dataUrl==='data:,'){reject(new Error('Falha ao gerar imagem comprimida'));return}
          resolve(dataUrl);
        }catch(err){reject(err)}
      };
      img.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderPhotoThumbs(key){
  const labelBtn=document.querySelector(`.photo-btn[data-key="${cssEscape(key)}"]`);
  if(!labelBtn)return;
  const row=labelBtn.closest('.p-3');
  const wrap=row.querySelector('.photo-thumbs');
  const label=labelBtn.querySelector('.photo-btn-label');
  const photos=(auditResponses[key]&&auditResponses[key].photos)||[];
  label.textContent=`Foto (${photos.length}/3)`;
  wrap.innerHTML=photos.map((p,i)=>`<div class="relative inline-block"><img src="${p}" class="w-14 h-14 object-cover rounded-lg border"><button type="button" class="photo-remove-btn absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px] leading-none" data-key="${key}" data-idx="${i}">✕</button></div>`).join('');
  wrap.querySelectorAll('.photo-remove-btn').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const k=btn.dataset.key;
      auditResponses[k].photos.splice(parseInt(btn.dataset.idx,10),1);
      renderPhotoThumbs(k);
    });
  });
  if(photos.length>=3){labelBtn.classList.add('opacity-50','pointer-events-none')}
  else{labelBtn.classList.remove('opacity-50','pointer-events-none')}
}

document.getElementById('finish-audit-btn').addEventListener('click',async()=>{
  const keys=Object.keys(auditResponses);
  const missing=keys.filter(k=>!auditResponses[k].response);
  if(missing.length>0){
    document.getElementById('audit-validation-msg').textContent=`Existem ${missing.length} critério(s) sem avaliação.`;
    document.getElementById('audit-validation-msg').classList.remove('hidden');return;
  }
  document.getElementById('audit-validation-msg').classList.add('hidden');
  const btn=document.getElementById('finish-audit-btn');btn.disabled=true;btn.textContent='Salvando...';

  const pillarScores={};PILLARS.forEach(p=>{pillarScores[p]={total:0,count:0}});
  keys.forEach(k=>{
    const eid=auditResponses[k].entity_id;
    const crit=getCriteria().find(c=>c.entity_id===eid);if(!crit)return;
    const score=scoreOf(auditResponses[k]);
    pillarScores[crit.senso].total+=score;pillarScores[crit.senso].count++;
  });
  const pillarAvgs={};PILLARS.forEach(p=>{pillarAvgs[p]=pillarScores[p].count>0?pillarScores[p].total/pillarScores[p].count:0});
  const typeAvg=keys.length>0?keys.reduce((s,k)=>s+scoreOf(auditResponses[k]),0)/keys.length:0;

  const responsesClean={};keys.forEach(k=>{responsesClean[k]={response:auditResponses[k].response,score:auditResponses[k].score,observation:auditResponses[k].observation,photos:auditResponses[k].photos||[],entity_id:auditResponses[k].entity_id}});
  const photoCount=keys.reduce((sum,k)=>sum+((auditResponses[k].photos||[]).length),0);
  const auditNumber=getAudits().length+1;
  const isCommon=currentAuditData.auditType==='Área Comum';
  const now=new Date();
  const record={
    type:'audit',entity_id:uid(),audit_number:auditNumber,audit_date:currentAuditData.date,
    department:isCommon?'Área Comum':currentAuditData.dept||'',
    department_id:isCommon?'':((getDepts().find(d=>d.name===currentAuditData.dept)||{}).entity_id||''),
    auditor:currentAuditData.auditor||'',audit_type:currentAuditData.auditType||'',
    overall_average:parseFloat((Math.round(typeAvg*100)/100).toFixed(2)),
    office_average:isCommon?0:parseFloat((Math.round(typeAvg*100)/100).toFixed(2)),
    common_average:isCommon?parseFloat((Math.round(typeAvg*100)/100).toFixed(2)):0,
    utilization_score:parseFloat((Math.round(pillarAvgs['Utilização']*100)/100).toFixed(2)),
    cleanliness_score:parseFloat((Math.round(pillarAvgs['Limpeza']*100)/100).toFixed(2)),
    standardization_score:parseFloat((Math.round(pillarAvgs['Padronização']*100)/100).toFixed(2)),
    discipline_score:parseFloat((Math.round(pillarAvgs['Disciplina']*100)/100).toFixed(2)),
    classification:classify(typeAvg).text||'',
    responses_json:JSON.stringify(responsesClean),
    evidence_count:photoCount,audit_timestamp:now.toISOString(),companion:'',status:'active'
  };

  const result=await window.dataSdk.create(record);
  btn.disabled=false;btn.textContent='Avaliação Finalizada';
  if(result&&result.isError){
    document.getElementById('audit-validation-msg').textContent='Erro ao salvar verificação: '+result.message;
    document.getElementById('audit-validation-msg').classList.remove('hidden');
    return;
  }

  lastSavedAudit=record;
  document.getElementById('audit-step-checklist').classList.add('hidden');
  document.getElementById('audit-step-result').classList.remove('hidden');
  showResult(record);
});

function showResult(a){
  const cls=classify(a.overall_average);
  document.getElementById('result-summary').innerHTML=`<div class="p-3 bg-emerald-50 rounded-lg text-center border"><p class="text-xs font-bold text-emerald-600 mb-1">Média</p><span class="font-extrabold text-xl" style="color:${cls.color}">${a.overall_average.toFixed(1)}%</span></div><div class="p-3 bg-gray-50 rounded-lg text-center border"><p class="text-xs font-bold text-gray-600 mb-1">Tipo</p><span class="font-bold text-sm">${a.audit_type}</span></div><div class="p-3 bg-gray-50 rounded-lg text-center border"><p class="text-xs font-bold text-gray-600 mb-1">Departamento</p><span class="font-bold text-sm">${a.department}</span></div>`;
  document.getElementById('result-emoji').textContent=cls.emoji;
  document.getElementById('result-class').textContent=cls.text;document.getElementById('result-class').style.color=cls.color;
  const scores=[a.utilization_score,a.cleanliness_score,a.standardization_score,a.discipline_score];
  document.getElementById('result-pillars').innerHTML=PILLARS.map((p,i)=>{const pc=classify(scores[i]);return`<div class="p-2 rounded-lg bg-gray-50 border text-center"><p class="text-[10px] text-gray-500 font-bold">${p}</p><p class="font-extrabold text-lg" style="color:${pc.color}">${scores[i].toFixed(1)}%</p><p class="text-[10px]">${pc.emoji} ${pc.text}</p></div>`}).join('');
}

document.getElementById('new-audit-btn').addEventListener('click',()=>{
  document.getElementById('audit-step-result').classList.add('hidden');
  document.getElementById('audit-step-info').classList.remove('hidden');
  document.getElementById('audit-dept').value='';
  document.getElementById('audit-auditor').value='';document.getElementById('audit-date').value=new Date().toISOString().slice(0,10);
  document.getElementById('audit-dept-container').classList.add('hidden');
  document.querySelectorAll('input[name="audit-type"]').forEach(r=>r.checked=false);
  document.querySelectorAll('#audit-type-radio-group label').forEach(l=>l.classList.remove('border-emerald-600','bg-emerald-50'));
  auditResponses={};
  currentAuditData=null;
});
document.getElementById('result-pdf-btn').addEventListener('click',()=>{if(lastSavedAudit)generatePDF(lastSavedAudit)});
document.getElementById('cancel-audit-btn').addEventListener('click',()=>document.getElementById('cancel-confirm-modal').classList.add('show'));
document.getElementById('cancel-back-btn').addEventListener('click',()=>document.getElementById('cancel-confirm-modal').classList.remove('show'));
document.getElementById('cancel-yes-btn').addEventListener('click',()=>{
  document.getElementById('cancel-confirm-modal').classList.remove('show');
  document.getElementById('audit-step-checklist').classList.add('hidden');
  document.getElementById('audit-validation-msg').classList.add('hidden');
  document.getElementById('audit-step-info').classList.remove('hidden');
  auditResponses={};
});

// ===== HISTORY =====
function renderReports(){
  const container=document.getElementById('reports-list');const empty=document.getElementById('rel-empty');
  let audits=getAudits();
  const typeF=window.currentReportType||'';
  const deptF=document.getElementById('rel-dept').value;
  const classF=document.getElementById('rel-classification').value;
  const searchF=document.getElementById('rel-search').value.trim().toLowerCase();
  const dateFrom=document.getElementById('rel-date-from').value;
  const dateTo=document.getElementById('rel-date-to').value;
  if(typeF)audits=audits.filter(a=>a.audit_type===typeF);
  if(deptF)audits=audits.filter(a=>a.department===deptF);
  if(classF)audits=audits.filter(a=>a.classification===classF);
  if(searchF)audits=audits.filter(a=>(a.auditor||'').toLowerCase().includes(searchF)||(a.department||'').toLowerCase().includes(searchF));
  if(dateFrom)audits=audits.filter(a=>a.audit_date>=dateFrom);
  if(dateTo)audits=audits.filter(a=>a.audit_date<=dateTo);
  audits.sort((a,b)=>(b.audit_timestamp||'').localeCompare(a.audit_timestamp||''));
  container.innerHTML='';
  if(!audits.length){empty.classList.remove('hidden');return}
  empty.classList.add('hidden');
  audits.forEach(a=>{
    const cls=classify(a.overall_average||0);
    const div=document.createElement('div');
    div.className='p-4 bg-white rounded-lg border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:shadow-md transition';
    const canDelete=currentUserInfo&&currentUserInfo.isAdmin;
    div.innerHTML=`<div class="flex-1 min-w-0"><p class="font-bold text-sm">#${a.audit_number||'—'} ${a.department||'Área Comum'}</p><p class="text-xs text-gray-500 mt-1">${a.audit_date||'—'} · ${a.auditor||'—'}</p></div><div class="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 flex-shrink-0"><div class="text-right"><p class="text-xs font-bold text-gray-600">Nota Final</p><span class="font-extrabold text-lg" style="color:${cls.color}">${(a.overall_average||0).toFixed(1)}%</span></div><span class="text-xl">${cls.emoji}</span><button class="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg view-btn hover:bg-blue-700 transition">Visualizar</button><button class="px-3 py-1.5 bg-red-600 text-white text-xs font-semibold rounded-lg pdf-btn hover:bg-red-700 transition">PDF</button>${canDelete?'<button class="px-3 py-1.5 bg-gray-100 text-red-600 border border-red-200 text-xs font-semibold rounded-lg delete-audit-btn hover:bg-red-50 transition flex items-center gap-1"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>':''}</div>`;
    div.querySelector('.view-btn').addEventListener('click',()=>openReport(a));
    div.querySelector('.pdf-btn').addEventListener('click',()=>generatePDF(a));
    const delBtn=div.querySelector('.delete-audit-btn');
    if(delBtn)delBtn.addEventListener('click',()=>openDeleteAuditConfirm(a));
    container.appendChild(div);
  });
  lucide.createIcons();
}
document.getElementById('rel-filter-btn').addEventListener('click',renderReports);
document.getElementById('rel-clear-btn').addEventListener('click',()=>{
  document.getElementById('rel-dept').value='';
  document.getElementById('rel-classification').value='';
  document.getElementById('rel-search').value='';
  document.getElementById('rel-date-from').value='';
  document.getElementById('rel-date-to').value='';
  renderReports();
});
document.getElementById('rel-search').addEventListener('keyup',(e)=>{if(e.key==='Enter')renderReports()});
document.getElementById('rel-dept').addEventListener('change',renderReports);
document.getElementById('rel-classification').addEventListener('change',renderReports);
document.getElementById('rel-date-from').addEventListener('change',renderReports);
document.getElementById('rel-date-to').addEventListener('change',renderReports);

document.getElementById('rel-btn-escritorio').addEventListener('click',()=>{
  window.currentReportType='Escritório';
  document.getElementById('rel-type-label').textContent='Verificações de Escritório';
  document.getElementById('rel-type-selector').classList.add('hidden');
  document.getElementById('rel-filters-section').classList.add('show');
  renderReports();
});
document.getElementById('rel-btn-comum').addEventListener('click',()=>{
  window.currentReportType='Área Comum';
  document.getElementById('rel-type-label').textContent='Verificações de Área Comum';
  document.getElementById('rel-type-selector').classList.add('hidden');
  document.getElementById('rel-filters-section').classList.add('show');
  renderReports();
});
document.getElementById('rel-back-btn').addEventListener('click',()=>{
  window.currentReportType='';
  document.getElementById('rel-type-label').textContent='';
  document.getElementById('rel-type-selector').classList.remove('hidden');
  document.getElementById('rel-filters-section').classList.remove('show');
  document.getElementById('rel-dept').value='';
  document.getElementById('rel-classification').value='';
  document.getElementById('rel-search').value='';
  document.getElementById('rel-date-from').value='';
  document.getElementById('rel-date-to').value='';
});

function openReport(audit){
  document.getElementById('report-modal').classList.add('show');
  document.getElementById('report-title').textContent=`Verificação #${audit.audit_number||'—'} - ${audit.department||''}`;
  const cls=classify(audit.overall_average||0);
  let html=`<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 pb-4 border-b"><div class="text-center"><p class="text-xs font-bold text-gray-500">Departamento</p><p class="font-bold text-sm">${audit.department||'—'}</p></div><div class="text-center"><p class="text-xs font-bold text-gray-500">Responsável</p><p class="font-bold text-sm">${audit.auditor||'—'}</p></div><div class="text-center"><p class="text-xs font-bold text-gray-500">Tipo</p><p class="font-bold text-sm">${audit.audit_type||'—'}</p></div><div class="text-center"><p class="text-xs font-bold text-gray-500">Data</p><p class="font-bold text-sm">${audit.audit_date||'—'}</p></div></div>`;
  html+=`<div class="text-center mb-4"><span class="font-extrabold text-3xl" style="color:${cls.color}">${(audit.overall_average||0).toFixed(1)}%</span><span class="text-2xl ml-2">${cls.emoji}</span></div>`;
  const scores=[audit.utilization_score||0,audit.cleanliness_score||0,audit.standardization_score||0,audit.discipline_score||0];
  html+=`<div class="grid grid-cols-4 gap-2 mb-4">${PILLARS.map((p,i)=>{const pc=classify(scores[i]);return`<div class="p-2 rounded-lg border text-center" style="background:${PILLAR_COLORS[i]}10"><p class="text-xs font-bold" style="color:${PILLAR_COLORS[i]}">${p}</p><p class="font-extrabold" style="color:${PILLAR_COLORS[i]}">${scores[i].toFixed(1)}%</p></div>`}).join('')}</div>`;
  try{
    const responses=JSON.parse(audit.responses_json||'{}');const rkeys=Object.keys(responses);
    if(rkeys.length){
      html+=`<h4 class="font-bold text-sm text-gray-800 mb-2 border-b pb-1">Critérios Avaliados</h4><div class="space-y-1 max-h-64 overflow-y-auto">`;
      rkeys.forEach(k=>{
        const eid=responses[k].entity_id;
        const crit=allData.find(c=>c.type==='criterion'&&c.entity_id===eid);
        const r=responses[k];
        const rL=(r.response==='atende'?'✅':r.response==='parcial'?'🟡':'❌')+' '+scoreOf(r)+'%';
        const photos=(r.photos&&r.photos.length)?r.photos:(r.photo?[r.photo]:[]);
        const thumbs=photos.length?`<div class="flex gap-1 mt-1">${photos.map(p=>`<img src="${p}" class="w-10 h-10 object-cover rounded border">`).join('')}</div>`:'';
        html+=`<div class="p-2 bg-gray-50 rounded text-xs"><div class="flex justify-between items-center"><span><strong>${crit?crit.item_number:''}</strong> ${crit&&crit.ambiente?`<span class="ambiente-tag">${crit.ambiente}</span> `:''}${crit?crit.question:eid}</span><span>${rL}${r.observation?' · '+r.observation:''}</span></div>${thumbs}</div>`
      });
      html+=`</div>`;
    }
  }catch(e){}
  document.getElementById('report-content').innerHTML=html;
  document.getElementById('report-pdf-btn').onclick=()=>generatePDF(audit);
}
document.getElementById('close-report-btn').addEventListener('click',()=>document.getElementById('report-modal').classList.remove('show'));
document.getElementById('report-close-btn').addEventListener('click',()=>document.getElementById('report-modal').classList.remove('show'));

// ===== RANKING =====
function renderRanking(){
  const container=document.getElementById('ranking-table');const empty=document.getElementById('ranking-empty');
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

// ===== CONFIG =====
function loadConfigUI(){
  document.getElementById('cfg-otimo').value=getConfig('otimo','95');
  document.getElementById('cfg-bom').value=getConfig('bom','80');
  document.getElementById('cfg-regular').value=getConfig('regular','60');
  document.getElementById('cfg-pdf-fotos').checked=getConfig('pdf_fotos','true')==='true';
  document.getElementById('cfg-pdf-obs').checked=getConfig('pdf_obs','true')==='true';
}
document.getElementById('save-config-btn').addEventListener('click',async()=>{
  const configs={otimo:document.getElementById('cfg-otimo').value,bom:document.getElementById('cfg-bom').value,regular:document.getElementById('cfg-regular').value,pdf_fotos:document.getElementById('cfg-pdf-fotos').checked?'true':'false',pdf_obs:document.getElementById('cfg-pdf-obs').checked?'true':'false'};
  for(const[key,value]of Object.entries(configs)){
    const existing=allData.find(r=>r.type==='config'&&r.config_key===key);
    if(existing)await window.dataSdk.update({...existing,config_value:value});
    else await window.dataSdk.create({type:'config',entity_id:uid(),config_key:key,config_value:value});
  }
  const msg=document.getElementById('config-msg');msg.classList.remove('hidden');setTimeout(()=>msg.classList.add('hidden'),2000);
});

document.getElementById('dash-pdf-btn').addEventListener('click',()=>generateDashboardPDF(document.getElementById('dept-select-dash').value));

// ===== PDF (auditoria individual, com critérios completos e observações) =====

// =====================================================================
// PDF · ESTILO PREMIUM (cores da logo: verde-escuro e dourado)
// Usado pelo PDF do Dashboard e pelo PDF da verificação.
// =====================================================================
const PREM={green:'#0F3D2E',gold:'#B98A22',cream:'#F7F3E8',line:'#E8E2D0',grid:'#F3F0E8',ink:'#17202A',mute:'#6B7280'};
function premStatus(v){
  const otimo=parseFloat(getConfig('otimo','95')),bom=parseFloat(getConfig('bom','80')),regular=parseFloat(getConfig('regular','60'));
  if(v>=otimo)return{label:'Ótimo',color:'#15803D'};
  if(v>=bom)return{label:'Bom',color:'#2563EB'};
  if(v>=regular)return{label:'Regular',color:'#D97706'};
  return{label:'Ruim',color:'#DC2626'};
}
function premEsc(t){return String(t==null?'':t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function premLogo(){
  if(getCurrentCompanySlug()==='royal-cargo')return `<img src="${location.origin}/static/img/logo-missao-simplificar.png" alt="Missão Simplificar" style="height:62px;width:auto;display:block">`;
  return `<div style="display:flex;align-items:center;gap:9px"><div style="width:36px;height:36px;border-radius:50%;border:3px solid ${PREM.gold};color:${PREM.gold};display:flex;align-items:center;justify-content:center;font-weight:900;font-size:16px">✓</div><div><div style="font-size:15px;font-weight:800;letter-spacing:.4px;color:${PREM.green}">MISSÃO SIMPLIFICAR</div><div style="font-size:8px;letter-spacing:1.8px;color:${PREM.gold};font-weight:700">${premEsc((currentUserInfo&&currentUserInfo.company&&currentUserInfo.company.name)||'').toUpperCase()}</div></div></div>`;
}
function premSensosTable(scores){
  return `<table class="pt-sensos">${PILLARS.map((p,i)=>{const v=parseFloat(scores[i])||0,st=premStatus(v);
    return `<tr><td class="pt-sn">${p}</td><td class="pt-bar"><div class="pt-track"><div style="width:${Math.min(100,Math.max(0,v))}%;background:${st.color}"></div></div></td><td class="pt-val">${fmtPct(v)}</td><td class="pt-st" style="color:${st.color}"><span class="pt-dot" style="background:${st.color}"></span>${st.label}</td></tr>`}).join('')}</table>`;
}
function premChart(audits,perVerification){
  const list=[...audits].sort((a,b)=>(a.audit_timestamp||a.audit_date||'').localeCompare(b.audit_timestamp||b.audit_date||''));
  const mn3=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  let pts;
  if(perVerification)pts=list.map(a=>({label:fmtDateBr(a.audit_date).slice(0,5),v:parseFloat(a.overall_average)||0}));
  else{const by={};list.forEach(a=>{const k=(a.audit_date||'').slice(0,7);if(k)(by[k]=by[k]||[]).push(parseFloat(a.overall_average)||0)});
    pts=Object.keys(by).sort().map(k=>({label:mn3[parseInt(k.slice(5,7),10)-1]+'/'+k.slice(2,4),v:by[k].reduce((t,x)=>t+x,0)/by[k].length}))}
  pts=pts.slice(-12);
  if(pts.length<2)return '<p class="pt-empty">Ainda não há verificações suficientes para mostrar a evolução (são necessárias pelo menos 2).</p>';
  const bom=parseFloat(getConfig('bom','80')),regular=parseFloat(getConfig('regular','60'));
  const mn=Math.max(0,Math.floor((Math.min(...pts.map(p=>p.v),regular)-10)/10)*10),mx=100;
  const W=560,H=170,L=34,R=18,T=18,B=22;
  const x=i=>L+i*(W-L-R)/(pts.length-1),y=v=>T+(mx-Math.max(mn,Math.min(mx,v)))*(H-T-B)/(mx-mn);
  let h='';
  for(let t=mn;t<=100;t+=10)h+=`<line x1="${L}" y1="${y(t)}" x2="${W-R}" y2="${y(t)}" stroke="${PREM.grid}" stroke-width="1"/><text x="${L-6}" y="${y(t)+3}" text-anchor="end" font-size="8" fill="#9CA3AF">${t}%</text>`;
  h+=`<line x1="${L}" y1="${y(bom)}" x2="${W-R}" y2="${y(bom)}" stroke="${PREM.gold}" stroke-width="1.2" stroke-dasharray="4 3"/>`;
  h+=`<polyline points="${pts.map((p,i)=>`${x(i)},${y(p.v)}`).join(' ')}" fill="none" stroke="${PREM.green}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
  pts.forEach((p,i)=>{const c=premStatus(p.v).color,last=i===pts.length-1;
    h+=`<circle cx="${x(i)}" cy="${y(p.v)}" r="${last?6:4.6}" fill="${c}" stroke="#fff" stroke-width="2"/><text x="${x(i)}" y="${y(p.v)-10}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${PREM.ink}">${fmtPct(p.v)}</text><text x="${x(i)}" y="${H-6}" text-anchor="middle" font-size="8" fill="#9CA3AF">${p.label}</text>`});
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${h}</svg><div class="pt-legend">${[['Ótimo','#15803D'],['Bom','#2563EB'],['Regular','#D97706'],['Ruim','#DC2626']].map(l=>`<span><span class="pt-dot" style="background:${l[1]}"></span>${l[0]}</span>`).join('')}<span><span style="display:inline-block;width:14px;border-top:1.5px dashed ${PREM.gold};vertical-align:middle;margin-right:4px"></span>Meta ${bom}%</span></div>`;
}
function premBadges(earned,total,title,subFn){
  const body=earned.length?earned.map(b=>{const t=tierForCount(b.count);return `<div class="pt-medal"><div class="pt-medal-c${t?` tier-${t.key}`:''}">${b.icon}</div><p class="pt-medal-n">${premEsc(b.name)}</p><p class="pt-medal-s">${subFn(b)}</p></div>`}).join(''):'<p class="pt-empty" style="text-align:left;padding:4px 0">Nenhum selo conquistado ainda neste recorte.</p>';
  return `<div class="pt-badges"><p class="pt-sec" style="margin-top:0">${premEsc(title)}${total?` · ${earned.length} de ${total}`:''}</p><div class="pt-medals">${body}</div></div>`;
}
const PREM_CSS=`*{margin:0;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
@page{size:A4 portrait;margin:9mm 11mm}
body{font-family:'DM Sans',Arial,sans-serif;color:${PREM.ink};font-size:11px;line-height:1.4}
.pt-page{min-height:279mm;display:flex;flex-direction:column}
.pt-break{page-break-before:always}
.pt-bar-top{height:6px;background:${PREM.green};border-radius:2px;margin-bottom:14px}
.pt-head{display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:12px;border-bottom:1px solid ${PREM.line}}
.pt-head-r{text-align:right;font-size:9.5px;color:${PREM.mute};line-height:1.6}
.pt-head-r b{display:block;font-size:13px;color:${PREM.green};font-weight:800}
.pt-sum{display:grid;grid-template-columns:175px 1fr;gap:20px;padding:16px 0;border-bottom:1px solid ${PREM.line}}
.pt-score{background:${PREM.cream};border-radius:10px;padding:13px 15px}
.pt-lbl{font-size:8.5px;letter-spacing:1px;text-transform:uppercase;color:${PREM.gold};font-weight:800}
.pt-big{font-size:36px;font-weight:800;color:${PREM.green};line-height:1.1;margin-top:3px;letter-spacing:-.5px}
.pt-stat{font-size:11px;font-weight:800;margin-top:4px}
.pt-kv{display:grid;grid-template-columns:1fr 1fr;gap:12px 18px;align-content:center}
.pt-kv .k{font-size:8.5px;letter-spacing:.9px;text-transform:uppercase;color:#9CA3AF;font-weight:700}
.pt-kv .v{font-size:12.5px;font-weight:800;margin-top:1px}
.pt-sec{font-size:8.5px;letter-spacing:1px;text-transform:uppercase;color:${PREM.gold};font-weight:800;margin:16px 0 6px}
.pt-sensos{width:100%;border-collapse:collapse}
.pt-sensos td{padding:8px 0;border-bottom:1px solid ${PREM.grid};vertical-align:middle}
.pt-sn{width:24%;font-weight:800;font-size:11.5px}
.pt-bar{width:48%;padding-right:16px!important}
.pt-track{height:6px;border-radius:999px;background:${PREM.grid};overflow:hidden}
.pt-track div{height:100%;border-radius:999px}
.pt-val{width:12%;text-align:right;font-weight:800;font-size:11.5px}
.pt-st{width:16%;text-align:right;font-weight:800;font-size:10.5px}
.pt-dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:4px;vertical-align:1px}
.pt-legend{display:flex;gap:12px;flex-wrap:wrap;font-size:8.5px;color:${PREM.mute};margin-top:2px}
.pt-empty{font-size:9.5px;color:#9CA3AF;font-style:italic;padding:18px 0;text-align:center}
.pt-badges{margin-top:16px;border:1px solid ${PREM.line};border-radius:10px;padding:12px 14px;page-break-inside:avoid}
.pt-medals{display:grid;grid-template-columns:repeat(8,1fr);gap:10px 6px}
.pt-medal{text-align:center}
.pt-medal-c{width:34px;height:34px;border-radius:50%;margin:0 auto 4px;background:linear-gradient(135deg,#F3E6C0,#D4AF37);display:flex;align-items:center;justify-content:center;font-size:16px;border:2.5px solid ${PREM.line}}
.pt-medal-c img{width:62%;height:62%}
.pt-medal-c.tier-bronze{border-color:#cd7f32}.pt-medal-c.tier-prata{border-color:#a8adb4}.pt-medal-c.tier-ouro{border-color:#C9A227}.pt-medal-c.tier-diamante{border-color:#4FC3F7}
.pt-medal-n{font-size:7.6px;font-weight:800;line-height:1.15}
.pt-medal-s{font-size:7px;color:${PREM.gold};font-weight:700;margin-top:1px}
.pt-foot{margin-top:auto;padding-top:9px;border-top:1px solid ${PREM.line};display:flex;justify-content:space-between;font-size:8.5px;color:#9CA3AF}
.pt-title{font-size:15px;font-weight:800;color:${PREM.green};margin-bottom:4px}
.pt-crit-sec{margin-top:14px;page-break-inside:auto}
.pt-crit-h{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:800;color:${PREM.green};padding-bottom:5px;border-bottom:1.5px solid ${PREM.gold};margin-bottom:6px}
.pt-crit{border:1px solid ${PREM.line};border-left:4px solid #CBD5E1;border-radius:6px;padding:8px 11px;margin-bottom:5px;page-break-inside:avoid}
.pt-crit-row{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:10px}
.pt-chip{flex-shrink:0;font-size:8.5px;font-weight:800;padding:2px 9px;border-radius:999px;white-space:nowrap}
.pt-obs{font-size:8.8px;color:${PREM.mute};margin-top:3px;padding-left:8px;border-left:2px solid ${PREM.line}}
.pt-photos{margin-top:6px;display:flex;gap:6px;flex-wrap:wrap}
.pt-photos img{max-width:150px;max-height:110px;border-radius:6px;border:1px solid ${PREM.line};object-fit:cover}`;
function premDoc(title,pages){
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${premEsc(title)}</title><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap" rel="stylesheet"><style>${PREM_CSS}</style></head><body>${pages}</body></html>`;
}
function premFooter(){return `<div class="pt-foot"><span>Missão Simplificar · Em contribuição aos ODS 8 e 12</span><span>Gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</span></div>`}
function premLevelFor(depts){
  if(typeof BADGES==='undefined')return null;
  const ratios=depts.map(d=>{const st=computeAllBadgeStatuses(d);return BADGES.filter(b=>st[b.id]&&st[b.id].unlocked).length/BADGES.length});
  const ratio=ratios.length?ratios.reduce((a,b)=>a+b,0)/ratios.length:0;
  let cur=DASHBOARD_LEVELS[0];DASHBOARD_LEVELS.forEach(l=>{if(ratio>=l.min)cur=l});
  return `${cur.icon} ${cur.label.charAt(0)}${cur.label.slice(1).toLowerCase()}`;
}

// ===== PDF: peças no visual novo (mesmo do Dashboard) =====
const PDF_SENSOS=[
  {name:'Utilização',color:'#F5A300',soft:'#FFF4DB',icon:'▦'},
  {name:'Limpeza',color:'#00A3D7',soft:'#E0F6FD',icon:'✦'},
  {name:'Padronização',color:'#E6397D',soft:'#FDE7F0',icon:'▤'},
  {name:'Disciplina',color:'#14B866',soft:'#E3F8EC',icon:'◈'}
];
function pdfBrandMark(){
  if(getCurrentCompanySlug()==='royal-cargo')return `<img src="${location.origin}/static/img/logo-missao-simplificar.png" alt="Missão Simplificar" style="height:58px;width:auto;display:block">`;
  return '<div class="brand-mark">MS</div>';
}
function pdfSensoCards(scores){
  return PDF_SENSOS.map((sn,i)=>{const v=parseFloat(scores[i])||0,st=dashStatus(v);
    return `<div class="metric-card"><div class="metric-header"><div class="metric-icon" style="background:${sn.soft};color:${sn.color}">${sn.icon}</div><div class="metric-label">${sn.name}</div><div style="margin-left:auto;font-size:17px;line-height:1">${st.emoji}</div></div><div class="metric-value" style="color:#17202A">${fmtPct(v)}</div><div class="progress-bar"><div class="progress-fill" style="width:${Math.min(100,Math.max(0,v))}%;background:${st.line}"></div></div><span class="pdf-chip" style="background:${st.bg};color:${st.fg}">${st.label}</span></div>`}).join('');
}
// Gráfico do PDF: faixas de Configurações, meta (Bom), rostinho e valor em cada ponto.
function pdfEvoChart(audits,perVerification){
  const list=[...audits].sort((a,b)=>(a.audit_timestamp||a.audit_date||'').localeCompare(b.audit_timestamp||b.audit_date||''));
  const mn3=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  let pts;
  if(perVerification)pts=list.map(a=>({label:fmtDateBr(a.audit_date).slice(0,5),v:parseFloat(a.overall_average)||0}));
  else{const by={};list.forEach(a=>{const k=(a.audit_date||'').slice(0,7);if(k)(by[k]=by[k]||[]).push(parseFloat(a.overall_average)||0)});
    pts=Object.keys(by).sort().map(k=>({label:mn3[parseInt(k.slice(5,7),10)-1]+'/'+k.slice(2,4),v:by[k].reduce((t,x)=>t+x,0)/by[k].length}))}
  pts=pts.slice(-12);
  if(pts.length<2)return '<p class="evo-empty">Ainda não há verificações suficientes para mostrar a evolução (são necessárias pelo menos 2).</p>';
  const otimo=parseFloat(getConfig('otimo','95')),bom=parseFloat(getConfig('bom','80')),regular=parseFloat(getConfig('regular','60'));
  const mn=Math.max(0,Math.floor((Math.min(...pts.map(p=>p.v),regular)-10)/10)*10),mx=100;
  const W=480,H=170,L=32,R=10,T=18,B=20;
  const x=i=>L+i*(W-L-R)/(pts.length-1),y=v=>T+(mx-Math.max(mn,Math.min(mx,v)))*(H-T-B)/(mx-mn);
  let h='';for(let t=mn;t<=100;t+=10)h+=`<line x1="${L}" y1="${y(t)}" x2="${W-R}" y2="${y(t)}" stroke="#F1F2F4" stroke-width="1"/>`;
  [...new Set([mn,regular,bom,100])].forEach(t=>{h+=`<text x="${L-4}" y="${y(t)+3}" text-anchor="end" font-size="7.5" fill="#6B7280" font-weight="700">${t}%</text>`});
  h+=`<line x1="${L}" y1="${y(bom)}" x2="${W-R}" y2="${y(bom)}" stroke="#17202A" stroke-opacity=".45" stroke-width="1" stroke-dasharray="4 3"/><text x="${L+4}" y="${y(bom)+9}" text-anchor="start" font-size="8" font-weight="800" fill="#17202A" fill-opacity=".7">Meta ${bom}%</text>`;
  const line=pts.map((p,i)=>`${x(i)},${y(p.v)}`).join(' ');
  h+=`<polyline points="${line}" fill="none" stroke="#2451F5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  let best=0;pts.forEach((p,i)=>{if(p.v>pts[best].v)best=i});
  pts.forEach((p,i)=>{h+=`<circle cx="${x(i)}" cy="${y(p.v)}" r="9" fill="#fff" stroke="${dashStatus(p.v).line}" stroke-width="${i===pts.length-1?2.6:2}"/><text x="${x(i)}" y="${y(p.v)+3.6}" text-anchor="middle" font-size="10">${dashStatus(p.v).emoji}</text><text x="${x(i)}" y="${y(p.v)-13}" text-anchor="middle" font-size="7.5" font-weight="800" fill="#17202A">${fmtPct(p.v)}</text><text x="${x(i)}" y="${H-5}" text-anchor="middle" font-size="7.5" fill="#6B7280" font-weight="700">${p.label}</text>`;
    if(i===best)h+=`<text x="${x(i)+9}" y="${y(p.v)-7}" font-size="9">⭐</text>`});
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">${h}</svg><div class="pdf-legend"><span><i style="background:#fff;border:2px solid #16A34A;border-radius:50%"></i>Ótimo</span><span><i style="background:#fff;border:2px solid #2563EB;border-radius:50%"></i>Bom</span><span><i style="background:#fff;border:2px solid #F59E0B;border-radius:50%"></i>Regular</span><span><i style="background:#fff;border:2px solid #EF4444;border-radius:50%"></i>Ruim</span><span>⭐ melhor resultado</span></div>`;
}
// Sobrescreve o visual antigo (verde-escuro) pelo novo (branco + azul royal).
const PDF_THEME_CSS=`
.header{border-bottom:3px solid #2451F5}
.header .brand-mark{background:#2451F5;color:#fff}
.header h1{color:#17202A}
.hero{background:#fff;border:1.5px solid #E6E8EC;color:#17202A}
.hero-left .dept-tag{background:#E9EEFF;border-color:#E9EEFF;color:#2451F5}
.hero-left h2{font-size:17px;font-weight:800;color:#17202A}
.hero-left h2 em{font-style:normal;color:#2451F5}
.hero-left p{color:#6B7280}
.hero-level{background:#FFF5E8;border:none}
.hero-level-lbl{color:#8A4B00}
.hero-level-val{color:#17202A}
.hero-right .value{color:#17202A}
.metric-card{background:#fff;border-color:#E6E8EC}
.metric-icon{font-size:12px}
.pdf-chip{display:inline-block;font-size:8.5px;font-weight:800;padding:2px 9px;border-radius:999px}
.pdf-legend{display:flex;gap:10px;flex-wrap:wrap;font-size:7.8px;color:#6B7280;font-weight:600;margin-top:3px}
.pdf-legend i{display:inline-block;width:8px;height:8px;border-radius:2px;border:1px solid;margin-right:3px;vertical-align:-1px}
.donut-card,.side-info-card{background:#fff;border-color:#E6E8EC}
.title{color:#17202A}
.criteria-title{display:flex;align-items:center;gap:7px;color:#17202A;font-size:12.5px;font-weight:800;border-bottom:2px solid #E6E8EC}
.crit-dot{width:9px;height:9px;border-radius:3px;display:inline-block}
.criteria-item{background:#fff;border:1px solid #E6E8EC;border-left:4px solid #CBD5E1;border-radius:6px;font-size:9.5px}
.criteria-item.atende{border-left-color:#16A34A;background:#fff}
.criteria-item.parcial{border-left-color:#F59E0B;background:#fff}
.criteria-item.nao{border-left-color:#EF4444;background:#fff}
.crit-row{display:flex;justify-content:space-between;align-items:center;gap:10px}
.crit-chip{flex-shrink:0;font-size:8.5px;font-weight:800;padding:2px 9px;border-radius:999px;white-space:nowrap}
`;

function generatePDF(audit){
  const cls=classify(audit.overall_average||0);
  const empresa=getConfig('empresa_nome','MISSÃO SIMPLIFICAR');
  const scores=[audit.utilization_score||0,audit.cleanliness_score||0,audit.standardization_score||0,audit.discipline_score||0];
  const deptForReport=audit.department||'';
  const PILLAR_ICONS={'Utilização':'▦','Limpeza':'✦','Padronização':'▤','Disciplina':'◈'};

  let criteriaByPillar={};
  PILLARS.forEach(p=>criteriaByPillar[p]=[]);
  try{
    const responses=JSON.parse(audit.responses_json||'{}');
    Object.keys(responses).forEach(k=>{
      const eid=responses[k].entity_id;
      const crit=allData.find(x=>x.type==='criterion'&&x.entity_id===eid);
      if(!crit)return;
      const r=responses[k];
      const photos=(r.photos&&r.photos.length)?r.photos:(r.photo?[r.photo]:[]);
      criteriaByPillar[crit.senso].push({item:crit.item_number,question:(crit.ambiente?`[${crit.ambiente}] `:'')+crit.question,response:r.response,score:scoreOf(r),observation:r.observation,photos});
    });
  }catch(e){console.error('Erro ao processar critérios do PDF:',e)}

  const showPhotos=getConfig('pdf_fotos','true')==='true';

  // ---- Gráfico de evolução (histórico do departamento/tipo desta auditoria) ----
  let evoAudits=getAudits().filter(a=>a.audit_type===audit.audit_type);
  if(audit.audit_type==='Escritório')evoAudits=evoAudits.filter(a=>a.department===deptForReport);
  const byMonth={};
  evoAudits.forEach(a=>{
    const d=a.audit_date;if(!d)return;
    const key=d.slice(0,7);
    if(!byMonth[key])byMonth[key]={sum:0,count:0};
    byMonth[key].sum+=parseFloat(a.overall_average||0);
    byMonth[key].count++;
  });
  const monthKeys=Object.keys(byMonth).sort();
  const monthNames=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
  const evoPoints=monthKeys.map(m=>({label:monthNames[parseInt(m.slice(5,7),10)-1],value:byMonth[m].sum/byMonth[m].count}));
  let evoSvg='';
  if(evoPoints.length>=2){
    const W=480,H=150,padL=30,padR=8,padT=10,padB=20;
    const plotW=W-padL-padR,plotH=H-padT-padB;
    const xStep=plotW/(evoPoints.length-1);
    const yFor=v=>padT+plotH-(Math.max(0,Math.min(100,v))/100)*plotH;
    const xFor=i=>padL+i*xStep;
    const linePts=evoPoints.map((p,i)=>`${xFor(i)},${yFor(p.value)}`).join(' ');
    const areaPts=`${padL},${padT+plotH} ${linePts} ${padL+plotW},${padT+plotH}`;
    const grid=[100,75,50].map(v=>`<line x1="${padL}" y1="${yFor(v)}" x2="${padL+plotW}" y2="${yFor(v)}" stroke="#f1f5f9" stroke-width="1"/><text x="1" y="${yFor(v)+3}" font-size="8" fill="#9ca3af" font-weight="700">${v}%</text>`).join('');
    const labels=evoPoints.map((p,i)=>`<text x="${xFor(i)}" y="${H-4}" font-size="8" fill="#9ca3af" font-weight="700" text-anchor="middle">${p.label}</text>`).join('');
    const dots=evoPoints.map((p,i)=>`<circle cx="${xFor(i)}" cy="${yFor(p.value)}" r="${i===evoPoints.length-1?4:2.5}" fill="#16a34a" stroke="#fff" stroke-width="1.2"/>`).join('');
    evoSvg=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">
      <defs><linearGradient id="evoGradAudit" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2D6A4F" stop-opacity=".35"/><stop offset="100%" stop-color="#2D6A4F" stop-opacity="0"/></linearGradient></defs>
      ${grid}<polygon points="${areaPts}" fill="url(#evoGradAudit)"/><polyline points="${linePts}" fill="none" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>${dots}${labels}
    </svg>`;
  }else{
    evoSvg='<p class="evo-empty">Histórico insuficiente (mín. 2 meses com verificações) para exibir a evolução.</p>';
  }

  evoSvg=pdfEvoChart(evoAudits,audit.audit_type==='Escritório');

  // ---- Selos conquistados pelo departamento desta auditoria ----
  let earnedBadges=[],totalBadgesCount=0;
  if(typeof BADGES!=='undefined'&&typeof computeAllBadgeStatuses==='function'&&deptForReport){
    totalBadgesCount=BADGES.length;
    const statuses=computeAllBadgeStatuses(deptForReport);
    earnedBadges=BADGES.filter(b=>statuses[b.id]&&statuses[b.id].unlocked).map(b=>({...b,count:statuses[b.id].count}));
    earnedBadges.sort((a,b)=>b.count-a.count);
  }
  const badgesHtml=earnedBadges.length?earnedBadges.map(b=>
    `<div class="medal"><div class="medal-circle${tierForCount(b.count)?` tier-${tierForCount(b.count).key}`:''}">${b.icon}</div><p class="medal-name">${b.name}</p><p class="medal-count">${b.count}x conquistado</p></div>`
  ).join(''):'<p class="badges-empty">Nenhum selo conquistado ainda por este departamento. Continue evoluindo nas verificações! 🚀</p>';

  const showObs=getConfig('pdf_obs','true')==='true';
  const ast=premStatus(parseFloat(audit.overall_average)||0);
  const critPage=PILLARS.map(pillar=>{
    const items=criteriaByPillar[pillar]||[];if(!items.length)return'';
    return `<div class="pt-crit-sec"><div class="pt-crit-h">${pillar}</div>${items.map(item=>{
      const c=item.response==='atende'?['#15803D','#DCFCE7','#166534','Atende']:item.response==='parcial'?['#D97706','#FEF3C7','#B45309','Parcial']:['#DC2626','#FEE2E2','#B91C1C','Não atende'];
      const photos=(showPhotos&&item.photos&&item.photos.length)?`<div class="pt-photos">${item.photos.map(p=>`<img src="${p}">`).join('')}</div>`:'';
      return `<div class="pt-crit" style="border-left-color:${c[0]}"><div class="pt-crit-row"><span><b>${premEsc(item.item)}</b> ${premEsc(item.question)}</span><span class="pt-chip" style="background:${c[1]};color:${c[2]}">${c[3]} · ${item.score}%</span></div>${showObs&&item.observation?`<div class="pt-obs"><b>Observação:</b> ${premEsc(item.observation)}</div>`:''}${photos}</div>`;
    }).join('')}</div>`;
  }).join('');
  let html=premDoc(`Relatório da Verificação #${audit.audit_number}`,`<div class="pt-page">
<div class="pt-bar-top"></div>
<div class="pt-head">${premLogo()}<div class="pt-head-r"><b>Relatório da verificação #${premEsc(audit.audit_number||'—')}</b>Emitido em ${new Date().toLocaleDateString('pt-BR')}</div></div>
<div class="pt-sum">
  <div class="pt-score"><p class="pt-lbl">Média da verificação</p><div class="pt-big">${fmtPct(parseFloat(audit.overall_average)||0)}</div><div class="pt-stat" style="color:${ast.color}"><span class="pt-dot" style="background:${ast.color}"></span>${ast.label}</div></div>
  <div class="pt-kv">
    <div><p class="k">Departamento</p><p class="v">${premEsc(audit.department||'—')}</p></div>
    <div><p class="k">Tipo</p><p class="v">${premEsc(audit.audit_type||'—')}</p></div>
    <div><p class="k">Data</p><p class="v">${fmtDateBr(audit.audit_date)}</p></div>
    <div><p class="k">Responsável</p><p class="v">${premEsc(audit.auditor||'—')}</p></div>
  </div>
</div>
<p class="pt-sec">Sensos avaliados</p>
${premSensosTable(scores)}
<p class="pt-sec">Evolução · ${premEsc(audit.audit_type==='Escritório'?(deptForReport||'—'):'Área comum')}</p>
${premChart(evoAudits,true)}
${deptForReport&&audit.audit_type==='Escritório'?premBadges(earnedBadges,totalBadgesCount,'Selos conquistados · '+deptForReport,b=>`${b.count}× conquistado`):''}
${premFooter()}
</div>
${critPage?`<div class="pt-page pt-break"><p class="pt-title">Checklist da verificação</p><p style="font-size:9.5px;color:${PREM.mute}">${premEsc(audit.department||audit.audit_type||'')} · ${fmtDateBr(audit.audit_date)}</p>${critPage}${premFooter()}</div>`:''}`);

  const blob=new Blob([html],{type:'text/html'});
  const url=URL.createObjectURL(blob);
  const printWin=window.open(url,'_blank');
  if(printWin){printWin.onload=()=>{printWin.print()}}
  else{alert('Não foi possível abrir o PDF. Verifique o bloqueador de pop-ups.')}
}

// ===== PDF (dashboard) =====
function generateDashboardPDF(deptFilter){
  const empresa=getConfig('empresa_nome','MISSÃO SIMPLIFICAR');
  const audits=getAudits();
  let officeAudits=audits.filter(a=>a.audit_type==='Escritório');
  if(deptFilter)officeAudits=officeAudits.filter(a=>a.department===deptFilter);
  const latestOffice=officeAudits.length?officeAudits.reduce((l,c)=>(c.audit_timestamp||'0')>(l.audit_timestamp||'0')?c:l):null;
  const commonAudits=audits.filter(a=>a.audit_type==='Área Comum');
  const latestCommon=commonAudits.length?commonAudits.reduce((l,c)=>(c.audit_timestamp||'0')>(l.audit_timestamp||'0')?c:l):null;
  let officeAvg=latestOffice?parseFloat(latestOffice.overall_average)||0:0;
  let commonAvg=latestCommon?parseFloat(latestCommon.overall_average)||0:0;
  let generalAvg=officeAvg>0&&commonAvg>0?(officeAvg+commonAvg)/2:officeAvg||commonAvg;
  const cls=classify(generalAvg);
  const SCORE_FIELDS=['utilization_score','cleanliness_score','standardization_score','discipline_score'];
  const scores=SCORE_FIELDS.map(f=>{let t=0,c=0;if(latestOffice&&latestOffice[f]){t+=parseFloat(latestOffice[f]);c++}if(latestCommon&&latestCommon[f]){t+=parseFloat(latestCommon[f]);c++}return c>0?t/c:0});
  let scopedAudits=audits.filter(a=>a.audit_type==='Escritório'?(!deptFilter||a.department===deptFilter):true);
  let lastAuditDate='—';
  if(scopedAudits.length){const sorted=[...scopedAudits].sort((a,b)=>(b.audit_timestamp||'0').localeCompare(a.audit_timestamp||'0'));lastAuditDate=sorted[0].audit_date||'—'}

  const PILLAR_ICONS={'Utilização':'▦','Limpeza':'✦','Padronização':'▤','Disciplina':'◈'};

  // ---- Nível (mesma lógica da Coleção de Selos) ----
  let levelBlockHtml='';
  if(typeof BADGES!=='undefined'&&typeof computeAllBadgeStatuses==='function'&&typeof DASHBOARD_LEVELS!=='undefined'){
    const depts=deptFilter?[deptFilter]:getDepts().map(d=>d.name);
    const ratios=depts.map(d=>{
      const statuses=computeAllBadgeStatuses(d);
      const unlocked=BADGES.filter(b=>statuses[b.id]&&statuses[b.id].unlocked).length;
      return BADGES.length?unlocked/BADGES.length:0;
    });
    const ratio=ratios.length?ratios.reduce((s,r)=>s+r,0)/ratios.length:0;
    let current=DASHBOARD_LEVELS[0];
    DASHBOARD_LEVELS.forEach(l=>{if(ratio>=l.min)current=l});
    levelBlockHtml=`<div class="hero-level"><p class="hero-level-lbl">NÍVEL ATUAL</p><div class="hero-level-val">${current.icon} ${current.label}</div></div>`;
  }

  // ---- Gráfico de evolução (mesmo cálculo do dashboard) ----
  let evoAudits=getAudits().filter(a=>a.audit_type==='Escritório');
  if(deptFilter)evoAudits=evoAudits.filter(a=>a.department===deptFilter);
  const byMonth={};
  evoAudits.forEach(a=>{
    const d=a.audit_date;if(!d)return;
    const key=d.slice(0,7);
    if(!byMonth[key])byMonth[key]={sum:0,count:0};
    byMonth[key].sum+=parseFloat(a.overall_average||0);
    byMonth[key].count++;
  });
  const monthKeys=Object.keys(byMonth).sort();
  const monthNames=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
  const evoPoints=monthKeys.map(m=>({label:monthNames[parseInt(m.slice(5,7),10)-1],value:byMonth[m].sum/byMonth[m].count}));
  let evoSvg='';
  if(evoPoints.length>=2){
    const W=480,H=150,padL=30,padR=8,padT=10,padB=20;
    const plotW=W-padL-padR,plotH=H-padT-padB;
    const xStep=plotW/(evoPoints.length-1);
    const yFor=v=>padT+plotH-(Math.max(0,Math.min(100,v))/100)*plotH;
    const xFor=i=>padL+i*xStep;
    const linePts=evoPoints.map((p,i)=>`${xFor(i)},${yFor(p.value)}`).join(' ');
    const areaPts=`${padL},${padT+plotH} ${linePts} ${padL+plotW},${padT+plotH}`;
    const grid=[100,75,50].map(v=>`<line x1="${padL}" y1="${yFor(v)}" x2="${padL+plotW}" y2="${yFor(v)}" stroke="#f1f5f9" stroke-width="1"/><text x="1" y="${yFor(v)+3}" font-size="8" fill="#9ca3af" font-weight="700">${v}%</text>`).join('');
    const labels=evoPoints.map((p,i)=>`<text x="${xFor(i)}" y="${H-4}" font-size="8" fill="#9ca3af" font-weight="700" text-anchor="middle">${p.label}</text>`).join('');
    const dots=evoPoints.map((p,i)=>`<circle cx="${xFor(i)}" cy="${yFor(p.value)}" r="${i===evoPoints.length-1?4:2.5}" fill="#16a34a" stroke="#fff" stroke-width="1.2"/>`).join('');
    evoSvg=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">
      <defs><linearGradient id="evoGradPdf" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2D6A4F" stop-opacity=".35"/><stop offset="100%" stop-color="#2D6A4F" stop-opacity="0"/></linearGradient></defs>
      ${grid}<polygon points="${areaPts}" fill="url(#evoGradPdf)"/><polyline points="${linePts}" fill="none" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>${dots}${labels}
    </svg>`;
  }else{
    evoSvg='<p class="evo-empty">Histórico insuficiente (mín. 2 meses com verificações) para exibir a evolução.</p>';
  }

  evoSvg=pdfEvoChart(evoAudits,!!deptFilter);

  // ---- Donut Média Geral ----
  const circ=2*Math.PI*46;
  const donutDash=(generalAvg/100)*circ;
  const donutSvg=`<svg viewBox="0 0 110 110" style="width:100%;height:100%;display:block;transform:rotate(-90deg)">
    <circle cx="55" cy="55" r="46" fill="none" stroke="#f3f4f6" stroke-width="12"/>
    <circle cx="55" cy="55" r="46" fill="none" stroke="${cls.color}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${donutDash} ${circ}"/>
  </svg>`;

  // ---- Selos conquistados (rodapé, estilo medalha) ----
  let badgeSectionTitle='Selos Conquistados';
  let badgeDepts=deptFilter?[deptFilter]:getDepts().map(d=>d.name);
  let earnedBadges=[],totalBadgesCount=0;
  if(typeof BADGES!=='undefined'&&typeof computeAllBadgeStatuses==='function'){
    totalBadgesCount=BADGES.length;
    if(deptFilter){
      const statuses=computeAllBadgeStatuses(deptFilter);
      earnedBadges=BADGES.filter(b=>statuses[b.id]&&statuses[b.id].unlocked).map(b=>({...b,count:statuses[b.id].count}));
    }else{
      const seen={};
      badgeDepts.forEach(d=>{
        const statuses=computeAllBadgeStatuses(d);
        BADGES.forEach(b=>{if(statuses[b.id]&&statuses[b.id].unlocked){seen[b.id]=seen[b.id]||{...b,count:0,depts:0};seen[b.id].count+=statuses[b.id].count;seen[b.id].depts+=1}});
      });
      earnedBadges=Object.values(seen);
      badgeSectionTitle='Selos Conquistados · Todos os Departamentos';
    }
  }
  earnedBadges.sort((a,b)=>b.count-a.count);

  const badgesHtml=earnedBadges.length?earnedBadges.map(b=>
    `<div class="medal"><div class="medal-circle${(deptFilter&&tierForCount(b.count))?` tier-${tierForCount(b.count).key}`:''}">${b.icon}</div><p class="medal-name">${b.name}</p><p class="medal-count">${deptFilter?`${b.count}x conquistado`:`${b.depts} depto${b.depts>1?'s':''}`}</p></div>`
  ).join(''):'<p class="badges-empty">Nenhum selo conquistado ainda neste recorte. Continue evoluindo nas verificações! 🚀</p>';

  const periodSel=document.getElementById('dash-season-select');
  const periodTxt=periodSel&&periodSel.selectedIndex>=0?periodSel.options[periodSel.selectedIndex].text:'Todo o período';
  const gst=premStatus(generalAvg);
  const level=premLevelFor(deptFilter?[deptFilter]:getDepts().map(d=>d.name));
  let html=premDoc(`Dashboard - ${deptFilter||'Todos os setores'}`,`<div class="pt-page">
<div class="pt-bar-top"></div>
<div class="pt-head">${premLogo()}<div class="pt-head-r"><b>Relatório de desempenho 5S</b>${premEsc(deptFilter||'Todos os setores')} · ${premEsc(periodTxt)}</div></div>
<div class="pt-sum">
  <div class="pt-score"><p class="pt-lbl">Média geral</p><div class="pt-big">${fmtPct(generalAvg)}</div><div class="pt-stat" style="color:${gst.color}"><span class="pt-dot" style="background:${gst.color}"></span>${gst.label}</div></div>
  <div class="pt-kv">
    <div><p class="k">Escritório</p><p class="v">${latestOffice?fmtPct(officeAvg):'—'}</p></div>
    <div><p class="k">Área comum</p><p class="v">${latestCommon?fmtPct(commonAvg):'—'}</p></div>
    <div><p class="k">Verificações</p><p class="v">${scopedAudits.length}</p></div>
    <div><p class="k">Última verificação</p><p class="v">${fmtDateBr(lastAuditDate)}</p></div>
    ${level?`<div><p class="k">Nível atual</p><p class="v">${level}</p></div>`:''}
  </div>
</div>
<p class="pt-sec">Sensos avaliados</p>
${premSensosTable(scores)}
<p class="pt-sec">Evolução${deptFilter?' · '+premEsc(deptFilter):' · média mensal'}</p>
${premChart(evoAudits,!!deptFilter)}
${premBadges(earnedBadges,totalBadgesCount,badgeSectionTitle,b=>deptFilter?`${b.count}× conquistado`:`${b.depts} setor${b.depts>1?'es':''}`)}
${premFooter()}
</div>`);

  const blob=new Blob([html],{type:'text/html'});
  const url=URL.createObjectURL(blob);
  const printWin=window.open(url,'_blank');
  if(printWin){printWin.onload=()=>{printWin.print()}}
  else{alert('Não foi possível abrir o PDF. Verifique o bloqueador de pop-ups.')}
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

// ============================================================
// CONFIGURAÇÃO DE TEMPORADAS POR EMPRESA
// ============================================================
//
// Todas começam em 01/09/2026.
//
// Royal Cargo = 6 meses
// AMTrans     = 1 mês
// Rentalog    = 1 mês
// Next        = 1 mês
// DC Logistics= 1 mês
// ============================================================

// SEASON_DURATION_MONTHS fica em static/badges.js (compartilhado).

function getCurrentCompanySlug(){

  // 1. Fonte principal: empresa ativa da sessão
  if(
    typeof currentUserInfo !== 'undefined' &&
    currentUserInfo
  ){

    if(
      currentUserInfo.company &&
      currentUserInfo.company.slug
    ){
      return String(currentUserInfo.company.slug)
        .trim()
        .toLowerCase();
    }

    // 2. Fallback: procura a empresa pelo companyId
    if(
      currentUserInfo.companyId &&
      Array.isArray(currentUserInfo.companies)
    ){
      const company = currentUserInfo.companies.find(
        c => String(c.id) === String(currentUserInfo.companyId)
      );

      if(company && company.slug){
        return String(company.slug)
          .trim()
          .toLowerCase();
      }
    }
  }

  // 3. Fallback para instalações antigas
  const configured = getConfig('empresa_nome','');

  const legacyMap = {
    'royal cargo': 'royal-cargo',
    'royal cargo do brasil': 'royal-cargo',
    'amtrans': 'amtrans',
    'rentalog': 'rentalog',
    'next': 'next',
    'dc logistics': 'dc-logistics',
    'dc logistics brasil': 'dc-logistics'
  };

  const normalized = String(configured)
    .trim()
    .toLowerCase();

  if(legacyMap[normalized]){
    return legacyMap[normalized];
  }

  // Instalação antiga sem identificação da empresa.
  return 'royal-cargo';
}

function getSeasonDurationMonths(){

  const companySlug = getCurrentCompanySlug();

  return SEASON_DURATION_MONTHS[companySlug] || 1;
}

function addMonths(date, months){
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

function getSeasons(){return getSeasonList(allData,getCurrentCompanySlug())}
// Temporada da data (null se a data não cair em nenhuma temporada cadastrada).
function getSeasonForDate(dateValue){
  const d=dateValue instanceof Date?dateValue:new Date(dateValue);
  if(isNaN(d.getTime()))return null;
  const se=seasonForDate(getSeasons(),d);
  return se?{...se,start:se.startDate,end:se.endDate,startStr:se.start_,endStr:se.end_}:null;
}

// ===== CARTÃO DA TEMPORADA (menu lateral) =====
// Mostra dias restantes da temporada atual e quantos setores já tiveram
// verificação de Escritório nela. Visível só para quem faz login.
function renderSeasonCard(){
  const card=document.getElementById('season-card');
  if(!card)return;
  const season=getSeasonForDate(new Date());
  if(!season){card.classList.remove('hidden');document.getElementById('season-card-name').textContent='Sem temporada ativa';document.getElementById('season-card-days').textContent='';document.getElementById('season-card-count').textContent='Cadastre em Configurações';document.getElementById('season-card-pct').textContent='';document.getElementById('season-card-fill').style.width='0%';return}
  card.classList.remove('hidden');
  document.getElementById('season-card-name').textContent=season.name;
  const today=new Date();today.setHours(0,0,0,0);
  const end=new Date(season.end);end.setHours(0,0,0,0);
  const days=Math.round((end-today)/86400000);
  document.getElementById('season-card-days').textContent=days<=0?'último dia':(days===1?'falta 1 dia':`faltam ${days} dias`);
  const depts=getDepts().filter(d=>d.name!=='Área Comum');
  const done=new Set(getAudits().filter(a=>a.audit_type==='Escritório'&&auditBelongsToSeason(a,season)).map(a=>a.department));
  const verified=depts.filter(d=>done.has(d.name)).length;
  const pct=depts.length?Math.round(verified/depts.length*100):0;
  document.getElementById('season-card-count').textContent=`${verified} de ${depts.length} setores verificados`;
  document.getElementById('season-card-pct').textContent=pct+'%';
  document.getElementById('season-card-fill').style.width=pct+'%';
}
document.getElementById('season-card')?.addEventListener('click',()=>{showTab('ranking');document.getElementById('sidebar')?.classList.remove('open')});

function isSeasonClosed(season){
  return new Date() > season.end;
}

function auditBelongsToSeason(audit, season){
  if(!audit || !audit.audit_date || !season) return false;

  const d = new Date(audit.audit_date + 'T23:59:59');

  return d >= season.start && d <= season.end;
}

function getSeasonRanking(season){
  if(!season)return[];
  const se=season.startStr?{start:season.startStr,end:season.endStr}:season;
  return computeSeasonRanking(getAudits(),getDepts(),se);
}


// Retorna {unlocked,count,lastDate,lastValue,progress,progressLabel}
function getBadgeStatus(badge,deptAudits,deptName,allStatusesForLegend){
  const sorted=sortAuditsByDate(deptAudits);
  if(badge.rule==='legend')return legendBadgeStatus(badge,allStatusesForLegend||{});
  if(badge.rule!=='topRanked')return evaluateScoreBadge(badge,deptAudits,{seasons:getSeasons()});
  return topRankedStatus(deptName,getSeasons(),getAudits(),getDepts());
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

// ===== USUÁRIOS (Configurações) =====
let currentUserInfo=null;
let cachedUsers=[];

async function loadCurrentUserInfo(){
  try{
    const res=await fetch('/api/me');
    if(!res.ok)return null;

    currentUserInfo=await res.json();

    renderSidebarUserCard();
    renderCompanySwitcher();
    updatePublicLink();
    {const t=document.getElementById('cfg-tab-empresas');if(t)t.classList.toggle('hidden',!currentUserInfo.isSuperAdmin)}
    if(typeof renderSidebarLogo==='function')renderSidebarLogo();

    if(
      typeof renderReports==='function' &&
      document.getElementById('reports-list')
    ){
      renderReports();
    }

    // IMPORTANTE:
    // Se os dados já tiverem sido carregados antes da sessão,
    // recalcula os selos/ranking agora que sabemos a empresa ativa.
    if(
      Array.isArray(allData) &&
      allData.length &&
      typeof refreshAll==='function'
    ){
      refreshAll();
    }

    return currentUserInfo;

  }catch(e){
    return null;
  }
}
loadCurrentUserInfo();


function renderCompanySwitcher(){
  const sel=document.getElementById('company-switcher');
  if(!sel||!currentUserInfo)return;
  if(!currentUserInfo.isSuperAdmin){sel.classList.add('hidden');return}
  const companies=currentUserInfo.companies||[];
  sel.innerHTML=companies.map(c=>`<option value="${c.id}">${c.name}</option>`).join('');
  if(currentUserInfo.companyId)sel.value=String(currentUserInfo.companyId);
  sel.classList.remove('hidden');
  if(!sel.dataset.bound){
    sel.dataset.bound='1';
    sel.addEventListener('change',async()=>{
      sel.disabled=true;
      try{
        const res=await fetch('/api/company/switch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({company_id:sel.value})});
        const data=await res.json();
        if(!res.ok||data.isError){alert(data.message||'Não foi possível trocar a empresa.');return}
        cachedUserNames=null;
        await loadCurrentUserInfo();
        await reloadAllData();
        if(document.getElementById('tab-configuracoes').classList.contains('active')){await renderUsersSection();await renderActivityLogSection()}
      }finally{sel.disabled=false}
    });
  }
}

function updatePublicLink(){
  const input=document.getElementById('public-link-input');
  if(!input||!currentUserInfo)return;
  const path=currentUserInfo.publicUrl||'/publico/royal-cargo';
  input.value=window.location.origin+path;
}

function renderSidebarUserCard(){
  if(!currentUserInfo)return;
  const avatar=document.getElementById('sidebar-user-avatar');
  const nameEl=document.getElementById('sidebar-user-name');
  const roleEl=document.getElementById('sidebar-user-role');
  if(!avatar)return;
  avatar.innerHTML=currentUserInfo.photo?`<img src="${currentUserInfo.photo}">`:'<i data-lucide="user" class="w-5 h-5"></i>';
  nameEl.textContent=currentUserInfo.name||currentUserInfo.email||'—';
  const roleTxt=currentUserInfo.isSuperAdmin?'Superadministrador':(currentUserInfo.isAdmin?'Administrador':'Responsável pela Verificação');
  const coName=currentUserInfo.company&&currentUserInfo.company.name?currentUserInfo.company.name:'';
  roleEl.textContent=coName?`${roleTxt} · ${coName}`:roleTxt;
  roleEl.title=roleEl.textContent;
  lucide.createIcons();
}
const sidebarUserCardEl=document.getElementById('sidebar-user-card');
if(sidebarUserCardEl){
  sidebarUserCardEl.addEventListener('click',(e)=>{
    if(e.target.closest('.sidebar-user-menu-item'))return;
    sidebarUserCardEl.classList.toggle('open');
  });
  document.addEventListener('click',(e)=>{
    if(!sidebarUserCardEl.contains(e.target))sidebarUserCardEl.classList.remove('open');
  });
}

function formatLastAccess(val){
  if(!val)return 'Nunca';
  const d=new Date(val.replace(' ','T'));
  if(isNaN(d.getTime()))return val;
  return d.toLocaleDateString('pt-BR')+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
}

async function renderUsersSection(){
  if(!currentUserInfo)await loadCurrentUserInfo();
  const fieldset=document.getElementById('users-fieldset');
  const forbidden=document.getElementById('users-forbidden');
  if(!currentUserInfo||!currentUserInfo.isAdmin){
    fieldset.classList.add('hidden');
    forbidden.classList.remove('hidden');
    return;
  }
  forbidden.classList.add('hidden');
  fieldset.classList.remove('hidden');
  await fetchAndRenderUsers();
}

async function fetchAndRenderUsers(){
  try{
    const res=await fetch('/api/users');
    if(!res.ok){cachedUsers=[];renderUsersTable();return}
    cachedUsers=await res.json();
  }catch(e){cachedUsers=[]}
  renderUsersTable();
}

function renderUsersTable(){
  const tbody=document.getElementById('users-table');
  const empty=document.getElementById('users-empty');
  if(!cachedUsers.length){
    tbody.innerHTML='';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');
  tbody.innerHTML=cachedUsers.map(u=>{
    const avatar=u.photo?`<img src="${u.photo}" class="user-avatar">`:`<div class="user-avatar"><i data-lucide="user" class="w-4 h-4"></i></div>`;
    const profileLabel=u.profile==='super_admin'?'Superadministrador':(u.profile==='admin'?'Administrador':'Responsável pela Verificação');
    const statusLabel=u.status==='inactive'?'Inativo':'Ativo';
    const isSelf=currentUserInfo&&String(currentUserInfo.email).toLowerCase()===String(u.email).toLowerCase();
    const isFixedSuper=u.profile==='super_admin';
    return `<tr class="border-b border-gray-50" data-user-id="${u.id}">
      <td class="p-2">${avatar}</td>
      <td class="p-2 font-semibold text-gray-800">${u.name||'—'}${isSelf?' <span class=\"text-[10px] text-gray-400\">(você)</span>':''}</td>
      <td class="p-2 text-gray-600">${u.company_name||'Todas'}</td>
      <td class="p-2 text-gray-600">${u.department||'—'}</td>
      <td class="p-2 text-gray-600">${u.email}</td>
      <td class="p-2"><span class="profile-pill">${profileLabel}</span></td>
      <td class="p-2"><span class="status-pill ${u.status==='inactive'?'inactive':'active'}">${statusLabel}</span></td>
      <td class="p-2 text-gray-500 text-xs">${formatLastAccess(u.last_access)}</td>
      <td class="p-2">
        <div class="flex gap-1 flex-wrap">
          <button type="button" class="user-edit-btn text-blue-600 hover:text-blue-800" title="Editar" data-id="${u.id}" ${isFixedSuper?'disabled style="opacity:.3;cursor:not-allowed"':''}><i data-lucide="pencil" class="w-4 h-4"></i></button>
          <button type="button" class="user-reset-btn text-amber-600 hover:text-amber-800" title="Resetar senha" data-id="${u.id}" ${isFixedSuper?'disabled style="opacity:.3;cursor:not-allowed"':''}><i data-lucide="key-round" class="w-4 h-4"></i></button>
          <button type="button" class="user-toggle-btn text-gray-500 hover:text-gray-700" title="${u.status==='inactive'?'Ativar':'Inativar'}" data-id="${u.id}" ${isFixedSuper?'disabled style="opacity:.3;cursor:not-allowed"':''}><i data-lucide="${u.status==='inactive'?'toggle-left':'toggle-right'}" class="w-4 h-4"></i></button>
          <button type="button" class="user-delete-btn text-red-600 hover:text-red-800" title="Excluir" data-id="${u.id}" ${isSelf||isFixedSuper?'disabled style="opacity:.3;cursor:not-allowed"':''}><i data-lucide="trash-2" class="w-4 h-4"></i></button>
        </div>
      </td>
    </tr>`;
  }).join('');
  lucide.createIcons();

  tbody.querySelectorAll('.user-edit-btn').forEach(btn=>btn.addEventListener('click',()=>{if(!btn.disabled)openUserForm(cachedUsers.find(u=>String(u.id)===btn.dataset.id))}));
  tbody.querySelectorAll('.user-reset-btn').forEach(btn=>btn.addEventListener('click',()=>{if(!btn.disabled)openResetPasswordModal(cachedUsers.find(u=>String(u.id)===btn.dataset.id))}));
  tbody.querySelectorAll('.user-toggle-btn').forEach(btn=>btn.addEventListener('click',()=>{if(!btn.disabled)toggleUserStatus(cachedUsers.find(u=>String(u.id)===btn.dataset.id))}));
  tbody.querySelectorAll('.user-delete-btn').forEach(btn=>btn.addEventListener('click',()=>{if(!btn.disabled)openDeleteUserConfirm(cachedUsers.find(u=>String(u.id)===btn.dataset.id))}));
}


function populateUserCompanySelect(selected){
  const wrap=document.getElementById('user-company-wrap');
  const sel=document.getElementById('user-company');
  if(!wrap||!sel||!currentUserInfo)return;
  const companies=currentUserInfo.companies||[];
  sel.innerHTML=companies.map(c=>`<option value="${c.id}">${c.name}</option>`).join('');
  const target=selected||currentUserInfo.companyId;
  if(target)sel.value=String(target);
  wrap.classList.toggle('hidden',!currentUserInfo.isSuperAdmin);
}

const COMPANY_DOMAIN_HINTS={
  'royalcargo.com.br':'royal-cargo',
  'amtrans.com.br':'amtrans',
  'dclogistics.com.br':'dc-logistics',
  'dc-logistics.com.br':'dc-logistics',
  'rentalog.com.br':'rentalog',
  'next.com.br':'next',
  'nextlog.com.br':'next',
  'nextshipping.com.br':'next'
};

function suggestCompanyFromEmail(email){
  if(!currentUserInfo||!currentUserInfo.isSuperAdmin)return;
  const sel=document.getElementById('user-company');
  const hint=document.getElementById('user-company-suggestion');
  if(!sel||!hint)return;
  const value=String(email||'').trim().toLowerCase();
  const domain=value.includes('@')?value.split('@').pop():'';
  const slug=COMPANY_DOMAIN_HINTS[domain];
  if(!slug){hint.classList.add('hidden');hint.textContent='';return;}
  const company=(currentUserInfo.companies||[]).find(c=>c.slug===slug);
  if(!company){hint.classList.add('hidden');hint.textContent='';return;}
  sel.value=String(company.id);
  hint.textContent=`Empresa sugerida pelo domínio do e-mail: ${company.name}`;
  hint.classList.remove('hidden');
}

function populateUserDeptSelect(selected){
  const sel=document.getElementById('user-dept');
  const depts=getAllDepts().map(d=>d.name);
  sel.innerHTML='<option value="">Selecione</option>'+depts.map(d=>`<option value="${d}">${d}</option>`).join('');
  if(selected&&depts.includes(selected))sel.value=selected;
}

function openUserForm(user){
  populateUserCompanySelect(user?user.company_id:null);
  populateUserDeptSelect(user?user.department:'');
  document.getElementById('user-form-error').classList.add('hidden');
  document.getElementById('user-edit-id').value=user?user.id:'';
  document.getElementById('user-modal-title').textContent=user?'Editar Usuário':'Novo Usuário';
  document.getElementById('user-name').value=user?user.name||'':'';
  document.getElementById('user-email').value=user?user.email||'':'';
  document.getElementById('user-email').disabled=!!user;
  if(!user)suggestCompanyFromEmail(document.getElementById('user-email').value);
  document.getElementById('user-role').value=user?user.role||'':'';
  document.querySelector(`input[name="user-profile"][value="${user&&user.profile==='admin'?'admin':'auditor'}"]`).checked=true;
  document.querySelector(`input[name="user-status"][value="${user&&user.status==='inactive'?'inactive':'active'}"]`).checked=true;
  document.getElementById('user-photo-data').value=user?user.photo||'':'';
  const preview=document.getElementById('user-photo-preview');
  preview.innerHTML=user&&user.photo?`<img src="${user.photo}" class="w-full h-full object-cover">`:'<i data-lucide="user" class="w-8 h-8 text-gray-400"></i>';
  const pwWrap=document.getElementById('user-password-wrap');
  const pwInput=document.getElementById('user-password');
  if(user){
    pwWrap.classList.add('hidden');
    pwInput.removeAttribute('required');
  }else{
    pwWrap.classList.remove('hidden');
    pwInput.value='';
    pwInput.setAttribute('required','required');
  }
  document.getElementById('user-modal').classList.add('show');
  lucide.createIcons();
}
document.getElementById('add-user-btn').addEventListener('click',()=>openUserForm(null));
document.getElementById('cancel-user').addEventListener('click',()=>document.getElementById('user-modal').classList.remove('show'));
document.getElementById('user-email').addEventListener('input',(e)=>suggestCompanyFromEmail(e.target.value));

document.getElementById('user-photo-input').addEventListener('change',async(e)=>{
  const file=e.target.files[0];if(!file)return;
  try{
    const dataUrl=await compressImage(file,300,0.85);
    document.getElementById('user-photo-data').value=dataUrl;
    document.getElementById('user-photo-preview').innerHTML=`<img src="${dataUrl}" class="w-full h-full object-cover">`;
  }catch(err){alert('Não foi possível processar a imagem.')}
});

document.getElementById('user-form').addEventListener('submit',async(e)=>{
  e.preventDefault();
  const errBox=document.getElementById('user-form-error');
  errBox.classList.add('hidden');
  const editId=document.getElementById('user-edit-id').value;
  const body={
    name:document.getElementById('user-name').value.trim(),
    email:document.getElementById('user-email').value.trim(),
    department:document.getElementById('user-dept').value,
    role:document.getElementById('user-role').value.trim(),
    profile:document.querySelector('input[name="user-profile"]:checked').value,
    status:document.querySelector('input[name="user-status"]:checked').value,
    photo:document.getElementById('user-photo-data').value,
    company_id:document.getElementById('user-company')?document.getElementById('user-company').value:null,
  };
  let url='/api/users',method='POST';
  if(editId){url=`/api/users/${editId}`;method='PUT'}
  else{body.password=document.getElementById('user-password').value}

  try{
    const res=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const data=await res.json();
    if(!res.ok||data.isError){errBox.textContent=data.message||'Erro ao salvar usuário.';errBox.classList.remove('hidden');return}
    document.getElementById('user-modal').classList.remove('show');
    await fetchAndRenderUsers();
  }catch(err){errBox.textContent='Erro de conexão.';errBox.classList.remove('hidden')}
});

function openResetPasswordModal(user){
  if(!user)return;
  document.getElementById('reset-password-user-id').value=user.id;
  document.getElementById('reset-password-user-label').textContent=`${user.name||user.email} (${user.email})`;
  document.getElementById('reset-password-input').value='';
  document.getElementById('reset-password-error').classList.add('hidden');
  document.getElementById('reset-password-modal').classList.add('show');
}
document.getElementById('cancel-reset-password').addEventListener('click',()=>document.getElementById('reset-password-modal').classList.remove('show'));
document.getElementById('reset-password-form').addEventListener('submit',async(e)=>{
  e.preventDefault();
  const id=document.getElementById('reset-password-user-id').value;
  const password=document.getElementById('reset-password-input').value;
  const errBox=document.getElementById('reset-password-error');
  try{
    const res=await fetch(`/api/users/${id}/reset-password`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})});
    const data=await res.json();
    if(!res.ok||data.isError){errBox.textContent=data.message||'Erro ao resetar senha.';errBox.classList.remove('hidden');return}
    document.getElementById('reset-password-modal').classList.remove('show');
    alert('Senha resetada com sucesso.');
  }catch(err){errBox.textContent='Erro de conexão.';errBox.classList.remove('hidden')}
});

async function toggleUserStatus(user){
  if(!user)return;
  const newStatus=user.status==='inactive'?'active':'inactive';
  try{
    const res=await fetch(`/api/users/${user.id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({
      name:user.name,department:user.department,role:user.role,profile:user.profile,status:newStatus,company_id:user.company_id
    })});
    const data=await res.json();
    if(!res.ok||data.isError){alert(data.message||'Erro ao atualizar status.');return}
    await fetchAndRenderUsers();
  }catch(err){alert('Erro de conexão.')}
}

let userPendingDelete=null;
function openDeleteUserConfirm(user){
  if(!user)return;
  userPendingDelete=user;
  document.getElementById('delete-user-confirm-text').textContent=`Tem certeza que deseja excluir ${user.name||user.email}? Essa ação não pode ser desfeita.`;
  document.getElementById('delete-user-confirm-modal').classList.add('show');
}
document.getElementById('delete-user-back-btn').addEventListener('click',()=>{userPendingDelete=null;document.getElementById('delete-user-confirm-modal').classList.remove('show')});
document.getElementById('delete-user-yes-btn').addEventListener('click',async()=>{
  if(!userPendingDelete)return;
  try{
    const res=await fetch(`/api/users/${userPendingDelete.id}`,{method:'DELETE'});
    const data=await res.json();
    if(!res.ok||data.isError){alert(data.message||'Erro ao excluir usuário.');document.getElementById('delete-user-confirm-modal').classList.remove('show');return}
    document.getElementById('delete-user-confirm-modal').classList.remove('show');
    await fetchAndRenderUsers();
  }catch(err){alert('Erro de conexão.')}
  userPendingDelete=null;
});

// ===== MANUAL DO JOGO (edição + impressão) =====
let manualEditableBackup=null;
let manualLoadedSavedVersion=false;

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

function renderManualTab(){
  const editBtn=document.getElementById('manual-edit-btn');
  if(!editBtn)return;
  const isAdmin=currentUserInfo&&currentUserInfo.isAdmin;
  editBtn.classList.toggle('hidden',!isAdmin);

  // Aplica a versão salva (se existir) só uma vez, para não sobrescrever
  // o que o admin está editando no momento.
  const container=document.getElementById('manual-editable');
  const saved=getConfig('manual_html',null);
  if(saved&&!manualLoadedSavedVersion&&!container.classList.contains('editing')){
    container.innerHTML=saved;
    manualLoadedSavedVersion=true;
    lucide.createIcons();
  }
  renderManualCriteriaLists();
}

async function ensureCurrentUserForManual(){
  if(!currentUserInfo)await loadCurrentUserInfo();
  renderManualTab();
}
ensureCurrentUserForManual();

document.getElementById('manual-edit-btn').addEventListener('click',()=>{
  const container=document.getElementById('manual-editable');
  manualEditableBackup=container.innerHTML;
  container.contentEditable='true';
  container.classList.add('editing');
  document.getElementById('manual-edit-btn').classList.add('hidden');
  document.getElementById('manual-print-btn').classList.add('hidden');
  document.getElementById('manual-save-btn').classList.remove('hidden');
  document.getElementById('manual-cancel-btn').classList.remove('hidden');
  container.focus();
});

document.getElementById('manual-cancel-btn').addEventListener('click',()=>{
  const container=document.getElementById('manual-editable');
  if(manualEditableBackup!==null)container.innerHTML=manualEditableBackup;
  container.contentEditable='false';
  container.classList.remove('editing');
  document.getElementById('manual-edit-btn').classList.remove('hidden');
  document.getElementById('manual-print-btn').classList.remove('hidden');
  document.getElementById('manual-save-btn').classList.add('hidden');
  document.getElementById('manual-cancel-btn').classList.add('hidden');
  lucide.createIcons();
});

document.getElementById('manual-save-btn').addEventListener('click',async()=>{
  const container=document.getElementById('manual-editable');
  const saveBtn=document.getElementById('manual-save-btn');
  saveBtn.disabled=true;saveBtn.textContent='Salvando...';
  const html=container.innerHTML;
  const existing=allData.find(r=>r.type==='config'&&r.config_key==='manual_html');
  let result;
  if(existing)result=await window.dataSdk.update({...existing,config_value:html});
  else result=await window.dataSdk.create({type:'config',entity_id:uid(),config_key:'manual_html',config_value:html});
  saveBtn.disabled=false;saveBtn.innerHTML='<i data-lucide="check" class="w-3.5 h-3.5"></i> Salvar';
  if(result&&result.isError){alert('Erro ao salvar o manual: '+result.message);return}
  container.contentEditable='false';
  container.classList.remove('editing');
  document.getElementById('manual-edit-btn').classList.remove('hidden');
  document.getElementById('manual-print-btn').classList.remove('hidden');
  saveBtn.classList.add('hidden');
  document.getElementById('manual-cancel-btn').classList.add('hidden');
  manualEditableBackup=null;
  lucide.createIcons();
});

document.getElementById('manual-print-btn').addEventListener('click',()=>{
  showTab('manual');
  setTimeout(()=>window.print(),80);
});

// ===== LINK PÚBLICO =====
(function(){
  const input=document.getElementById('public-link-input');
  const btn=document.getElementById('copy-public-link-btn');
  if(!input||!btn)return;
  if(currentUserInfo)updatePublicLink();
  btn.addEventListener('click',async()=>{
    try{
      await navigator.clipboard.writeText(input.value);
    }catch(e){
      input.select();document.execCommand('copy');
    }
    const msg=document.getElementById('copy-public-link-msg');
    msg.classList.remove('hidden');
    setTimeout(()=>msg.classList.add('hidden'),2000);
  });
})();

// ===== RESPONSÁVEL PELA VERIFICAÇÃO (puxa da lista de usuários) =====
let cachedUserNames=null;

async function populateAuditorSelect(){
  const sel=document.getElementById('audit-auditor');
  if(!sel)return;
  if(!cachedUserNames){
    try{
      const res=await fetch('/api/users/names');
      cachedUserNames=res.ok?await res.json():[];
    }catch(e){cachedUserNames=[]}
  }
  const cur=sel.value;
  sel.innerHTML='<option value="">Selecione...</option>'+cachedUserNames.map(u=>
    `<option value="${u.name}">${u.name}${u.department?` (${u.department})`:''}</option>`
  ).join('');
  if(cur&&cachedUserNames.some(u=>u.name===cur)){
    sel.value=cur;
  }else if(!cur&&currentUserInfo&&currentUserInfo.name&&cachedUserNames.some(u=>u.name===currentUserInfo.name)){
    sel.value=currentUserInfo.name;
  }
}

// ===== EXCLUIR VERIFICAÇÃO (admin) =====
async function reloadAllData(){
  try{
    const res=await fetch('/api/records');
    allData=await res.json();
    refreshAll();
  }catch(e){console.error('Erro ao recarregar dados:',e)}
}

let auditPendingDelete=null;
function openDeleteAuditConfirm(audit){
  auditPendingDelete=audit;
  document.getElementById('delete-audit-confirm-text').textContent=
    `Verificação #${audit.audit_number||'—'} — ${audit.department||'Área Comum'} (${audit.audit_date||'—'}). Essa ação não pode ser desfeita.`;
  document.getElementById('delete-audit-confirm-modal').classList.add('show');
}
document.getElementById('delete-audit-back-btn').addEventListener('click',()=>{
  auditPendingDelete=null;
  document.getElementById('delete-audit-confirm-modal').classList.remove('show');
});
document.getElementById('delete-audit-yes-btn').addEventListener('click',async()=>{
  if(!auditPendingDelete)return;
  const btn=document.getElementById('delete-audit-yes-btn');
  btn.disabled=true;btn.textContent='Excluindo...';
  try{
    const res=await fetch(`/api/audits/${auditPendingDelete.__backendId}`,{method:'DELETE'});
    const data=await res.json();
    if(!res.ok||data.isError){alert(data.message||'Erro ao excluir verificação.');}
    else{await reloadAllData()}
  }catch(e){alert('Erro de conexão.')}
  btn.disabled=false;btn.textContent='Excluir';
  auditPendingDelete=null;
  document.getElementById('delete-audit-confirm-modal').classList.remove('show');
});

// ===== LOG DE ALTERAÇÕES (admin) =====
async function renderActivityLogSection(){
  if(!currentUserInfo)await loadCurrentUserInfo();
  const fieldset=document.getElementById('activity-log-fieldset');
  if(!fieldset)return;
  const logForbidden=document.getElementById('activity-log-forbidden');
  if(!currentUserInfo||!currentUserInfo.isAdmin){
    fieldset.classList.add('hidden');
    if(logForbidden)logForbidden.classList.remove('hidden');
    return;
  }
  if(logForbidden)logForbidden.classList.add('hidden');
  fieldset.classList.remove('hidden');
  const tbody=document.getElementById('activity-log-table');
  const empty=document.getElementById('activity-log-empty');
  let entries=[];
  try{
    const res=await fetch('/api/activity-log');
    entries=res.ok?await res.json():[];
  }catch(e){entries=[]}
  if(!entries.length){
    tbody.innerHTML='';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');
  const actionLabels={delete:'Exclusão'};
  tbody.innerHTML=entries.map(e=>{
    const dt=e.created_at?new Date(e.created_at.replace(' ','T')):null;
    const dtLabel=dt&&!isNaN(dt.getTime())?dt.toLocaleDateString('pt-BR')+' '+dt.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):(e.created_at||'—');
    return `<tr class="border-b border-gray-50">
      <td class="p-2 text-gray-500 text-xs whitespace-nowrap">${dtLabel}</td>
      <td class="p-2 font-semibold text-gray-800">${e.user_name||e.user_email||'—'}</td>
      <td class="p-2"><span class="status-pill inactive">${actionLabels[e.action]||e.action}</span></td>
      <td class="p-2 text-gray-600">${e.description||''}</td>
    </tr>`;
  }).join('');
}


// ===== CONFIGURAÇÕES: ABAS =====
function showConfigTab(key){
  if(key==='empresas')renderCompaniesConfig();
  document.querySelectorAll('.cfg-tab').forEach(t=>t.classList.toggle('active',t.dataset.cfg===key));
  document.querySelectorAll('.cfg-panel').forEach(p=>p.classList.toggle('active',p.dataset.cfgPanel===key));
  // O botão "Salvar Configurações" só vale para Classificação e PDF.
  const row=document.getElementById('cfg-save-row');
  if(row)row.classList.toggle('hidden',!(key==='classificacao'||key==='pdf'));
}
document.querySelectorAll('.cfg-tab').forEach(t=>t.addEventListener('click',()=>showConfigTab(t.dataset.cfg)));
showConfigTab('classificacao');

// ===== CONFIGURAÇÕES: TEMPORADAS =====
// Ficam no config "seasons" (JSON) da empresa ativa. Na primeira edição,
// as temporadas da regra antiga são gravadas como ponto de partida.
let seasonEditId=null;
function brDate(iso){const p=String(iso||'').split('-');return p.length===3?`${p[2]}/${p[1]}/${p[0]}`:'—'}
function editableSeasons(){return getSeasons().map(s=>({id:s.id,name:s.name,start:s.start,end:s.end}))}
async function saveConfigValue(key,value){
  const existing=allData.find(r=>r.type==='config'&&r.config_key===key);
  if(existing)await window.dataSdk.update({...existing,config_value:value});
  else await window.dataSdk.create({type:'config',entity_id:uid(),config_key:key,config_value:value});
}
async function persistSeasons(list){
  // Temporadas criadas automaticamente passam a ser fixas ao salvar.
  const clean=list.map(s=>({id:String(s.id||uid()).replace(/^(auto|padrao)-/,'t-'),name:s.name,start:s.start,end:s.end})).sort((a,b)=>a.start.localeCompare(b.start));
  await saveConfigValue('seasons',JSON.stringify(clean));
  const msg=document.getElementById('season-msg');if(msg){msg.classList.remove('hidden');setTimeout(()=>msg.classList.add('hidden'),2000)}
}
function renderSeasonsConfig(){
  const tb=document.getElementById('seasons-table');if(!tb)return;
  const isAdmin=currentUserInfo&&currentUserInfo.isAdmin;
  const list=getSeasons();
  const label={closed:['Encerrada','background:#F1F2F4;color:#6B7280'],current:['Em andamento','background:#E6F4EC;color:#1F6B45'],next:['Próxima','background:#E6F0FB;color:#1D4F8C']};
  tb.innerHTML=list.length?list.map(s=>{
    const st=seasonStatus(s);
    let extra='';
    if(st==='closed'){const r=computeSeasonRanking(getAudits(),getDepts(),s);extra=r.length?`<div class="text-[11px]" style="color:#8A6410">🏆 Campeão: ${r[0].name}</div>`:''}
    if(st==='current'){const d=Math.round((seasonDate(s.end)-seasonDate(seasonIso(new Date())))/86400000);extra=`<div class="text-[11px] text-gray-500">${d<=0?'último dia':(d===1?'falta 1 dia':`faltam ${d} dias`)}</div>`}
    if(s.auto)extra+='<div class="text-[11px] text-amber-700">criada automaticamente</div>';
    const actions=isAdmin?`<button type="button" class="season-edit px-2 py-1 text-xs" data-id="${s.id}" title="Editar">✏️</button><button type="button" class="season-del px-2 py-1 text-xs" data-id="${s.id}" title="Excluir">🗑️</button>`:'';
    return `<tr class="border-b"><td class="p-2"><span class="font-semibold">${s.name}</span>${extra}</td><td class="p-2 whitespace-nowrap">${brDate(s.start)}</td><td class="p-2 whitespace-nowrap">${brDate(s.end)}</td><td class="p-2"><span class="season-st" style="${label[st][1]}">${label[st][0]}</span></td><td class="p-2 text-right whitespace-nowrap">${actions}</td></tr>`;
  }).join(''):'<tr><td colspan="5" class="p-4 text-center text-gray-400">Nenhuma temporada cadastrada.</td></tr>';
  tb.querySelectorAll('.season-edit').forEach(b=>b.addEventListener('click',()=>openSeasonForm(b.dataset.id)));
  tb.querySelectorAll('.season-del').forEach(b=>b.addEventListener('click',async()=>{
    const s=editableSeasons().find(x=>x.id===b.dataset.id);if(!s)return;
    const closed=seasonStatus({start:s.start,end:s.end})==='closed';
    if(!confirm(`Excluir "${s.name}"?${closed?' Ela já terminou: o selo Campeão desta temporada deixa de existir.':''}`))return;
    await persistSeasons(editableSeasons().filter(x=>x.id!==s.id));
  }));
  document.getElementById('add-season-btn').classList.toggle('hidden',!isAdmin);
  const auto=document.getElementById('season-auto'),months=document.getElementById('season-auto-months');
  auto.checked=getConfig('season_auto','true')==='true';
  months.value=String(parseInt(getConfig('season_auto_months',String(companySeasonMonths(getCurrentCompanySlug()))),10)||1);
  auto.disabled=months.disabled=!isAdmin;
}
function openSeasonForm(id){
  seasonEditId=id||null;
  const s=id?editableSeasons().find(x=>x.id===id):null;
  document.getElementById('season-form').classList.remove('hidden');
  document.getElementById('season-form-title').textContent=s?'Editar temporada':'Nova temporada';
  document.getElementById('season-form-error').classList.add('hidden');
  if(s){document.getElementById('season-name').value=s.name;document.getElementById('season-start').value=s.start;document.getElementById('season-end').value=s.end}
  else{
    const last=editableSeasons().slice(-1)[0];
    const sug=last?seasonNextAfter(last.end,parseInt(document.getElementById('season-auto-months').value,10)||1):null;
    document.getElementById('season-name').value=sug?sug.name:'';
    document.getElementById('season-start').value=sug?sug.start:'';
    document.getElementById('season-end').value=sug?sug.end:'';
  }
}
document.getElementById('add-season-btn').addEventListener('click',()=>openSeasonForm(null));
document.getElementById('season-cancel-btn').addEventListener('click',()=>document.getElementById('season-form').classList.add('hidden'));
['season-name','season-start','season-end'].forEach(id=>document.getElementById(id).addEventListener('input',()=>document.getElementById('season-form-error').classList.add('hidden')));
document.getElementById('season-save-btn').addEventListener('click',async()=>{
  const name=document.getElementById('season-name').value.trim();
  const start=document.getElementById('season-start').value,end=document.getElementById('season-end').value;
  const err=document.getElementById('season-form-error');
  const list=editableSeasons();
  let msg=!name||!start||!end?'Preencha nome, início e fim.':(end<start?'O fim precisa ser depois do início.':'');
  if(!msg){const clash=list.find(x=>x.id!==seasonEditId&&start<=x.end&&end>=x.start);if(clash)msg=`As datas se sobrepõem à "${clash.name}". Ajuste o início ou o fim.`}
  if(msg){err.textContent=msg;err.classList.remove('hidden');return}
  const old=seasonEditId?list.find(x=>x.id===seasonEditId):null;
  if(old&&seasonStatus(old)==='closed'&&(old.start!==start||old.end!==end)){
    if(!confirm('Esta temporada já terminou. Mudar as datas pode mudar o resultado dela, inclusive o campeão. Continuar?'))return;
  }
  const next=old?list.map(x=>x.id===old.id?{...x,name,start,end}:x):[...list,{id:'t-'+uid(),name,start,end}];
  const btn=document.getElementById('season-save-btn');btn.disabled=true;
  try{await persistSeasons(next);document.getElementById('season-form').classList.add('hidden')}finally{btn.disabled=false}
});
document.getElementById('season-auto').addEventListener('change',e=>saveConfigValue('season_auto',e.target.checked?'true':'false'));
document.getElementById('season-auto-months').addEventListener('change',e=>saveConfigValue('season_auto_months',e.target.value));


// ===== LOGO DO MENU =====
// A logo oficial diz "Royal Cargo Brasil", então aparece só na Royal.
// Nas outras empresas fica o nome do programa. Clicar abre o Dashboard.
function renderSidebarLogo(){
  const isRoyal=getCurrentCompanySlug()==='royal-cargo';
  const img=document.getElementById('sidebar-logo-img'),txt=document.getElementById('sidebar-logo-text');
  if(!img||!txt)return;
  img.style.display=isRoyal?'block':'none';
  txt.style.display=isRoyal?'none':'flex';
}
document.getElementById('sidebar-logo-link')?.addEventListener('click',e=>{
  e.preventDefault();showTab('dashboard');document.getElementById('sidebar')?.classList.remove('open');
});


// ===== CONFIGURAÇÕES: EMPRESAS (só superadministradoras) =====
// Excluir arquiva a empresa: ela some do sistema, mas nenhum dado é apagado.
let companyEditId=null,companiesCache=[];
function slugPreview(t){return String(t||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)}
async function renderCompaniesConfig(){
  const tab=document.getElementById('cfg-tab-empresas');if(!tab)return;
  const isSuper=currentUserInfo&&currentUserInfo.isSuperAdmin;
  tab.classList.toggle('hidden',!isSuper);
  if(!isSuper)return;
  const tb=document.getElementById('companies-table');
  try{const r=await fetch('/api/companies/manage');companiesCache=r.ok?await r.json():[]}catch(e){companiesCache=[]}
  tb.innerHTML=companiesCache.map(c=>{
    const active=c.status==='active';
    const cur=currentUserInfo.companyId===c.id;
    return `<tr class="border-b"><td class="p-2"><span class="font-semibold">${c.name}</span>${cur?' <span class="text-[11px] text-blue-600 font-semibold">· aberta agora</span>':''}</td><td class="p-2 text-xs text-gray-500">/publico/${c.slug}</td><td class="p-2 text-center">${c.users}</td><td class="p-2 text-center">${c.departments}</td><td class="p-2 text-center">${c.audits}</td><td class="p-2"><span class="season-st" style="${active?'background:#E6F4EC;color:#1F6B45':'background:#F1F2F4;color:#6B7280'}">${active?'Ativa':'Inativa'}</span></td><td class="p-2 text-right whitespace-nowrap"><button type="button" class="company-edit px-2 py-1 text-xs" data-id="${c.id}" title="Editar">✏️</button><button type="button" class="company-del px-2 py-1 text-xs" data-id="${c.id}" title="Excluir">🗑️</button></td></tr>`;
  }).join('')||'<tr><td colspan="7" class="p-4 text-center text-gray-400">Nenhuma empresa cadastrada.</td></tr>';
  tb.querySelectorAll('.company-edit').forEach(b=>b.addEventListener('click',()=>openCompanyForm(+b.dataset.id)));
  tb.querySelectorAll('.company-del').forEach(b=>b.addEventListener('click',()=>deleteCompany(+b.dataset.id)));
}
function openCompanyForm(id){
  companyEditId=id||null;
  const c=id?companiesCache.find(x=>x.id===id):null;
  document.getElementById('company-form').classList.remove('hidden');
  document.getElementById('company-form-title').textContent=c?'Editar empresa':'Nova empresa';
  document.getElementById('company-name').value=c?c.name:'';
  const slug=document.getElementById('company-slug');
  slug.value=c?c.slug:'';slug.disabled=!!c;
  document.getElementById('company-slug-hint').textContent=c?'O endereço não muda, para não quebrar o link já compartilhado.':'Gerado a partir do nome. Depois de criado, não muda.';
  document.getElementById('company-status-wrap').classList.toggle('hidden',!c);
  document.getElementById('company-status').value=c?c.status:'active';
  document.getElementById('company-form-error').classList.add('hidden');
}
async function reloadCompaniesEverywhere(){
  await loadCurrentUserInfo();
  if(typeof renderCompanySwitcher==='function')renderCompanySwitcher();
  await renderCompaniesConfig();
}
function companyMsg(t){const m=document.getElementById('company-msg');m.textContent='✓ '+t;m.classList.remove('hidden');setTimeout(()=>m.classList.add('hidden'),2500)}
async function deleteCompany(id){
  const c=companiesCache.find(x=>x.id===id);if(!c)return;
  const extra=c.audits||c.users||c.departments?`\n\nEla tem ${c.users} usuário(s), ${c.departments} setor(es) e ${c.audits} verificação(ões). Esses dados ficam guardados no banco, mas deixam de aparecer no sistema, e os usuários dela não conseguem mais entrar.`:'';
  if(!confirm(`Excluir a empresa "${c.name}"?${extra}`))return;
  const r=await fetch('/api/companies/manage/'+id,{method:'DELETE'});const d=await r.json().catch(()=>({}));
  if(!r.ok||d.isError){alert(d.message||'Não foi possível excluir.');return}
  const wasCurrent=currentUserInfo.companyId===id;
  await reloadCompaniesEverywhere();
  if(wasCurrent&&typeof reloadAllData==='function')await reloadAllData();
  companyMsg('Empresa excluída');
}
document.getElementById('add-company-btn')?.addEventListener('click',()=>openCompanyForm(null));
document.getElementById('company-cancel-btn')?.addEventListener('click',()=>document.getElementById('company-form').classList.add('hidden'));
document.getElementById('company-name')?.addEventListener('input',e=>{
  document.getElementById('company-form-error').classList.add('hidden');
  if(!companyEditId){const s=document.getElementById('company-slug');if(!s.dataset.touched)s.value=slugPreview(e.target.value)}
});
document.getElementById('company-slug')?.addEventListener('input',e=>{e.target.dataset.touched='1';document.getElementById('company-form-error').classList.add('hidden')});
document.getElementById('company-save-btn')?.addEventListener('click',async()=>{
  const name=document.getElementById('company-name').value.trim();
  const err=document.getElementById('company-form-error');
  if(!name){err.textContent='Informe o nome da empresa.';err.classList.remove('hidden');return}
  const btn=document.getElementById('company-save-btn');btn.disabled=true;
  try{
    const body=companyEditId?{name,status:document.getElementById('company-status').value}:{name,slug:document.getElementById('company-slug').value.trim()};
    const r=await fetch('/api/companies/manage'+(companyEditId?'/'+companyEditId:''),{method:companyEditId?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const d=await r.json().catch(()=>({}));
    if(!r.ok||d.isError){err.textContent=d.message||'Não foi possível salvar.';err.classList.remove('hidden');return}
    document.getElementById('company-form').classList.add('hidden');
    document.getElementById('company-slug').dataset.touched='';
    await reloadCompaniesEverywhere();
    companyMsg(companyEditId?'Empresa atualizada':'Empresa criada');
  }finally{btn.disabled=false}
});
