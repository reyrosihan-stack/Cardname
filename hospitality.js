/* ===================================================================
   UPDATE HOSPITALITY: Reports -> Custom Dashboard (sama seperti versi Logistics)
   CARA PASANG: tempel seluruh blok ini di file hospitality, tepat SEBELUM baris:
       buildIntegMap(); renderMenu(); renderContent();
   (letaknya di BAGIAN 9 — INISIALISASI). Blok ini menimpa R.sales.dashboard dan R.sales.reports.
=================================================================== */
const DWKPI={
 pipe:['Total Pipeline',()=>fmtRp(STATE.opps.filter(o=>!['Won','Lost'].includes(o.stage)).reduce((a,o)=>a+o.nilai,0))],
 won:['Deal Won',()=>fmtRp(STATE.opps.filter(o=>o.stage==='Won').reduce((a,o)=>a+o.nilai,0))],
 forecast:['Forecast tertimbang',()=>fmtRp(STATE.opps.filter(o=>!['Won','Lost'].includes(o.stage)).reduce((a,o)=>a+o.nilai*o.prob/100,0))],
 winrate:['Win rate',()=>{const w=STATE.opps.filter(o=>o.stage==='Won').length,l=STATE.opps.filter(o=>o.stage==='Lost').length;return w+l?Math.round(w/(w+l)*100)+'%':'-';}],
 cases:['Case open',()=>STATE.convos.filter(c=>c.status!=='Resolved').length],
 sla:['SLA compliance',()=>STATE.wfm.sla.toFixed(1)+'%'],
 csat:['CSAT',()=>STATE.wfm.csat.toFixed(2)+' / 5'],
 occ:['Occupancy agen',()=>STATE.wfm.occ.toFixed(0)+'%'],
 nps:['NPS',()=>npsCalc().nps],
 rating:['Rating rata-rata review',()=>(STATE.reviews.reduce((a,r)=>a+r.rating,0)/STATE.reviews.length).toFixed(1)+' / 5'],
 members:['Member aktif',()=>STATE.members.filter(m=>m.status==='Aktif').length],
 attrrev:['Revenue ter-atribusi',()=>'Rp '+D.attrib.revenue.reduce((a,b)=>a+b,0)+' jt']
};
const STG=['New','Qualified','Proposal','Negotiation','Won'];
const cntBy=(arr,f)=>{const m={};arr.forEach(x=>{const k=f(x);m[k]=(m[k]||0)+1;});return [Object.keys(m),Object.values(m)];};
const DWCH={
 funnel:['Funnel per stage','bar',()=>[STG,STG.map(s=>STATE.opps.filter(o=>o.stage===s).length)]],
 topopp:['Top opportunity (Rp jt)','bar',()=>{const t=STATE.opps.slice().sort((a,b)=>b.nilai-a.nilai).slice(0,5);return [t.map(o=>o.akun.slice(0,16)),t.map(o=>o.nilai/1e6)];}],
 margin:['Margin % per departemen','bar',()=>{const m={};D.cogsItems.forEach(i=>{m[i.dept]=m[i.dept]||{h:0,c:0};m[i.dept].h+=i.harga;m[i.dept].c+=i.cogs;});const k=Object.keys(m);return [k,k.map(x=>Math.round((m[x].h-m[x].c)/m[x].h*100))];}],
 chan:['Case per channel','doughnut',()=>cntBy(STATE.convos,c=>c.ch)],
 agent:['CSAT per agen','bar',()=>[STATE.agents.map(a=>a.nama),STATE.agents.map(a=>a.csat)]],
 camp:['Open rate campaign (%)','bar',()=>{const c=STATE.campaigns.filter(x=>x.open>0);return [c.map(x=>x.nama.slice(0,18)),c.map(x=>x.open)];}],
 attr:['Revenue per kanal (Rp jt)','bar',()=>[D.attrib.channels,D.attrib.revenue]],
 plat:['Rating per platform','bar',()=>{const m={},n={};STATE.reviews.forEach(r=>{m[r.platform]=(m[r.platform]||0)+r.rating;n[r.platform]=(n[r.platform]||0)+1;});const k=Object.keys(m);return [k,k.map(x=>+(m[x]/n[x]).toFixed(1))];}],
 tier:['Member per tier','doughnut',()=>cntBy(STATE.members,m=>m.tier)]
};
const DWALL=()=>Object.keys(DWKPI).concat(Object.keys(DWCH));
function dwSel(){ if(!STATE.dw) STATE.dw=['pipe','won','winrate','forecast','funnel','topopp']; if(!STATE.dwt) STATE.dwt={}; return STATE.dw; }
function dwHtml(){
  const s=dwSel(), k=s.filter(i=>DWKPI[i]), c=s.filter(i=>DWCH[i]);
  if(!s.length) return '<div class="card"><p class="small" style="margin:0">Belum ada widget dipilih. Buka menu Reports untuk memilih data yang ingin ditampilkan.</p></div>';
  c.forEach(i=>after(()=>{ const w=DWCH[i], t=STATE.dwt[i]||w[1], d=w[2]();
    drawChart('dw_'+i,t,{labels:d[0],datasets:[{label:w[0],data:d[1],backgroundColor:t==='line'?'#C9933A':PAL,borderColor:'#C9933A'}]}); }));
  return (k.length?`<div class="kpis">${k.map(i=>kpi(DWKPI[i][0],DWKPI[i][1](),'')).join('')}</div>`:'')+(c.length?`<div class="grid g2 mb">${c.map(i=>cbox('dw_'+i,DWCH[i][0])).join('')}</div>`:'');
}
function dwToggle(i,on){ const s=dwSel(); STATE.dw=DWALL().filter(k=>k===i?on:s.includes(k)); renderContent(true); }
function dwType(i,t){ dwSel(); STATE.dwt[i]=t; renderContent(true); }
function dwReset(){ delete STATE.dw; STATE.dwt={}; renderContent(true); toast('Dashboard dikembalikan ke pengaturan awal.','success'); }

R.sales.dashboard=function(){
  return ptitle('Dashboard Sales',D.hotel.nama,`<button class="btn btn-ghost btn-sm" onclick="goTo('sales','reports')">⚙ Atur tampilan di Reports</button>`)+dwHtml()+
  `<div class="cbox"><h4>Aktivitas Terbaru</h4><ul style="padding-left:18px;margin:0;color:var(--muted)"><li>Dinda mengirim quotation v3 ke PT Telko Jaya Nusantara, 2 jam lalu</li><li>Sinta memenangkan PT Garuda Cipta Abadi (Rp 410 jt), kemarin</li><li>Rama menjadwalkan site visit Ballroom A dengan Kemenko X, kemarin</li>${STATE.mice.confirmed?'<li><b>MICE dikonfirmasi dan BEO terkirim ke Service, baru saja</b></li>':''}</ul></div>`;
};
R.sales.reports=function(){
  const s=dwSel();
  const row=(i,l,ch)=>`<div class="flex" style="margin:4px 0;gap:6px"><label class="cb" style="margin:0;flex:1"><input type="checkbox" ${s.includes(i)?'checked':''} onchange="dwToggle('${i}',this.checked)"> ${l}</label>${ch?`<select class="inp" style="width:106px;padding:3px 6px" onchange="dwType('${i}',this.value)">${['bar','line','doughnut'].map(t=>`<option ${t===(STATE.dwt[i]||DWCH[i][1])?'selected':''}>${t}</option>`).join('')}</select>`:''}</div>`;
  return ptitle('Reports','Pilih data yang ingin tampil di Dashboard Sales',`<button class="btn btn-ghost btn-sm" onclick="toast('Laporan diekspor ke Excel (simulasi).','success')">⬇ Ekspor Excel</button>`)+
  `<div style="display:grid;grid-template-columns:minmax(260px,320px) 1fr;gap:16px;align-items:start"><div class="card"><h4 style="color:var(--navy)">Atur Dashboard</h4><p class="small">Centang metrik dan grafik yang ingin ditampilkan. Grafik bisa diganti bar, line, atau doughnut.</p><b>Metrik</b>${Object.keys(DWKPI).map(i=>row(i,DWKPI[i][0],0)).join('')}<b style="display:block;margin-top:10px">Grafik</b>${Object.keys(DWCH).map(i=>row(i,DWCH[i][0],1)).join('')}<div class="flex" style="margin-top:12px"><button class="btn btn-primary btn-sm" onclick="goTo('sales','dashboard')">Lihat Dashboard</button><button class="btn btn-ghost btn-sm" onclick="dwReset()">Reset</button></div></div><div><h4 style="color:var(--navy)">Pratinjau langsung (sama dengan Dashboard)</h4>${dwHtml()}</div></div>`;
};
