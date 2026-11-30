'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const slides = $$('.slides > section');
const readMode = new URLSearchParams(location.search).has('lectura') || matchMedia('(max-width:700px)').matches;
const fmt = (x,n=2) => Number(x).toLocaleString('es-AR',{minimumFractionDigits:n,maximumFractionDigits:n});
const signed = (x,n=2) => (x>0?'+':'') + fmt(x,n);
const pformat = p => p<.001 ? p.toExponential(2).replace('.',',') : fmt(p,3);
const escapeHTML = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let active = 0, data, chartFamily = 'EXP1', ensembleFamily = 'EXP1', ensembleMetric = 'gain';
let dialogTrigger;
const labels = {E0:'NaN nativo',E1:'Media',E2:'Mediana',E3:'Moda',E4:'Forward fill',E5:'Ridge iterativo',E6:'miceforest',ZERO:'Ceros directos',FF_IND:'FF + indicadores + cantidad de nulos',FF_MED_POST:'FF + mediana posterior',FF_LIMIT2ROWS:'FF límite 2 filas',FF_ZERO:'FF + cero',FF_MED_PRE:'FF + mediana previa'};
const baseMethods=['E0','E1','E2','E3','E4','E5','E6','ZERO'];
const ffMethods=['FF_IND','FF_MED_POST','FF_LIMIT2ROWS','FF_ZERO','FF_MED_PRE'];
const repo='https://github.com/FlorRodriguez1309/experimento-imputacion-ff-cero';
const consolidated='https://github.com/AgustinBerna/experimentos-colaborativos/tree/3dea9a76a3fdf2afeab1c5fee8fa620d4bfcce45/consolidado';
const experimentCode='https://github.com/AgustinBerna/experimentos-colaborativos/blob/236b787';
const deck='https://docs.google.com/presentation/d/1VafvO0apPP7rRcx2Trlw8Ni1e_sXKFbhVI6a6_HfJ68/edit';
const sourceSets={
 overview:[[deck,'Presentación compartida'],[consolidated,'Consolidado de resultados, versión del 18/11/2026']],
 design:[[deck,'Diseño experimental de la presentación compartida'],[consolidated,'Familias, condiciones y manifiesto de fuentes'],[repo+'/blob/main/protocol.json','Protocolo de FF + cero'],[experimentCode+'/exp_01_imputacion/README.md','Selección original en E0 y reutilización en la corrida publicada'],[experimentCode+'/exp_01_imputacion/config.json','Marzo–agosto para entrenamiento final y octubre para test']],
 methods:[[deck,'Métodos y bibliografía de la presentación compartida'],[consolidated,'Catálogo y correspondencia de métodos'],['https://lightgbm.readthedocs.io/en/stable/Advanced-Topics.html','LightGBM: tratamiento de valores faltantes'],['https://github.com/microsoft/LightGBM/blob/v4.6.0/src/treelearner/feature_histogram.hpp','LightGBM: elección de la rama para NaN en cortes numéricos']],
 ridge:[[experimentCode+'/exp_01_imputacion/03_imputar_multivariada.py','E5: muestra, escalador, BayesianRidge y aplicación a cada mes'],[experimentCode+'/exp_01_imputacion/config.json','Configuración de la corrida: 60.000 filas, hasta 10 rondas y 25 variables'],[experimentCode+'/exp_02_indicadores_missing/src/fe_imputacion.py','Columnas de entrada: exclusión de etiquetas e indicadores'],['https://github.com/scikit-learn/scikit-learn/blob/1.9.1/sklearn/impute/_iterative.py','scikit-learn 1.9.1: selección probabilística por correlación y rondas']],
 'ridge-example':[[repo+'/blob/main/analysis/generar_ejemplo_ridge.py','Código reproducible del ejemplo simulado; no son datos del experimento'],['assets/ridge-ejemplo.json','Datos simulados y valor imputado después de cada ronda'],['https://github.com/scikit-learn/scikit-learn/blob/1.9.1/sklearn/impute/_iterative.py','scikit-learn: actualización por turnos, rondas y condición de parada']],
 miceforest:[[experimentCode+'/exp_01_imputacion/03_imputar_miceforest.py','E6: todo train, cinco rondas, 100 iteraciones y cinco donantes'],[experimentCode+'/exp_01_imputacion/config.json','Configuración de miceforest utilizada en la corrida'],['https://pypi.org/project/miceforest/6.0.5/','miceforest 6.0.5: versión utilizada y código del paquete'],['https://github.com/AnotherSamWilson/miceforest','miceforest: ecuaciones encadenadas y predictive mean matching']],
 metrics:[[consolidated,'Definiciones de métricas y evaluación'],[repo+'/blob/main/experiment/04_modelar_evaluar.py','Código de evaluación']],
 ff:[[repo+'/blob/main/evidencia/mica/03_imputar_extra.py','Código publicado de las variantes FF'],[repo+'/blob/main/experiment/ff_variants.py','FF + cero y ambas definiciones de mediana']],
 stats:[[consolidated,'Wilcoxon, familias de Holm y controles'],['resultados.json','Datos completos de los gráficos'],[repo+'/blob/main/analysis/verificar_presentacion.py','Verificación reproducible de los contrastes'],['https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.wilcoxon.html','SciPy: Wilcoxon pareado, rangos y contraste bilateral'],['https://www.stat.ethz.ch/R-manual/R-devel/library/stats/html/p.adjust.html','R: ajuste de Holm y control del error por múltiples comparaciones']],
 results:[[consolidated,'Resultados publicados de las tres contribuciones'],['resultados.json','26 resúmenes y 780 evaluaciones por semilla'],['evidencia/procedencia.json','Procedencia y hashes de los CSV originales']],
 audit:[[repo+'/blob/main/evidencia/mica/03_imputar_extra.py','Implementación forward_fill(limit=2)'],['evidencia/ff-limite.json','Auditoría agregada del panel'],[repo+'/blob/main/analysis/verificar_presentacion.py','Código de reproducción de la auditoría'],['auditoria.html','Resolución de las dos dudas metodológicas']],
 limits:[[consolidated,'Limitaciones del consolidado'],[deck,'Sesgos y próximos experimentos']],
 bibliography:[['https://doi.org/10.1093/biomet/63.3.581','Rubin (1976). Inference and missing data.'],['https://www.jstatsoft.org/article/view/v045i03','van Buuren y Groothuis-Oudshoorn (2011). mice.'],['https://lightgbm.readthedocs.io/en/stable/Advanced-Topics.html','LightGBM: valores faltantes'],['https://scikit-learn.org/stable/modules/impute.html','scikit-learn: imputación'],['https://github.com/AnotherSamWilson/miceforest','miceforest'],[deck,'Bibliografía de la presentación original: también Ismiguzel (2022) y Kaya (2024)']]
};
function showDialog(title,content){dialogTrigger=document.activeElement;$('#dialog-title').textContent=title;$('#dialog-content').innerHTML=content;$('#detail-dialog').showModal();$('#close-dialog').focus();}
function sources(key){return `<div class="source-links">${(sourceSets[key]||sourceSets.results).map(([url,title])=>`<a href="${url}" target="_blank" rel="noopener">${escapeHTML(title)} ↗</a>`).join('')}</div>`;}
function go(index){index=Math.max(0,Math.min(slides.length-1,index));if(readMode){slides[index].scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});setActive(index);}else Reveal.slide(index);}
function setActive(index){active=index;const s=slides[index];$('#counter').textContent=`${String(index+1).padStart(2,'0')} / ${slides.length}`;$('#section-label').textContent=s.dataset.title;$('#progress-fill').style.width=`${(index+1)/slides.length*100}%`;document.body.classList.toggle('on-dark',!readMode&&s.classList.contains('dark'));$('#prev-button').disabled=index===0;$('#next-button').disabled=index===slides.length-1;}
$('#index-button').addEventListener('click',()=>showDialog('Índice',`<div class="index-grid">${slides.map((s,i)=>`<button data-index="${i}"><span>${String(i+1).padStart(2,'0')}</span>${s.dataset.title}</button>`).join('')}</div>`));
$('#close-dialog').addEventListener('click',()=>$('#detail-dialog').close());
$('#detail-dialog').addEventListener('close',()=>dialogTrigger?.focus());
$('#detail-dialog').addEventListener('click',e=>{if(e.target===$('#detail-dialog'))$('#detail-dialog').close();});
$('#sources-button').addEventListener('click',()=>showDialog('Fuentes',sources(slides[active].dataset.source)));
$('#speech-button').addEventListener('click',()=>{
  const slide=slides[active];
  const paragraphs=[...speeches[slide.id]];
  if(slide.id==='ganancia') paragraphs.push(chartFamily==='EXP1'
    ? 'Ahora está seleccionado EXP1. Ridge queda por encima de la referencia, pero esa mejora no es concluyente con el ajuste actual. miceforest muestra una reducción de ganancia con evidencia en el contraste.'
    : 'Ahora está seleccionado EXP2. Ridge muestra una diferencia media de unos 5,17 millones de pesos a favor, con evidencia después del ajuste de Holm.');
  if(slide.id==='ensambles') paragraphs.push('Ahora vemos '+ensembleFamily+' y '+(ensembleMetric==='gain'?'la ganancia. ':'el AUC. ')+ensembleInterpretation(ensembleFamily,ensembleMetric));
  showDialog('Speech · '+String(active+1).padStart(2,'0')+' · '+slide.dataset.title,
    '<div class="speech-copy">'+paragraphs.map(p=>'<p>'+escapeHTML(p)+'</p>').join('')+'</div>');
});

$('#prev-button').addEventListener('click',()=>go(active-1));$('#next-button').addEventListener('click',()=>go(active+1));
$('#fullscreen-button').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{showDialog('Pantalla completa','<p>Podés usar la opción de pantalla completa del navegador.</p>');}});
if(readMode){document.body.classList.add('read-mode');$('#reading-link').textContent='Presentar';$('#reading-link').href=location.pathname;const io=new IntersectionObserver(entries=>{const index=slides.findIndex(s=>s.getBoundingClientRect().bottom>120);if(index>=0)setActive(index);},{rootMargin:'-60px 0px -25% 0px',threshold:[0,.15,.4]});slides.forEach(s=>io.observe(s));if(matchMedia('(max-width:700px)').matches)$('#reading-link').style.display='none';}
else{Reveal.initialize({width:1440,height:900,margin:.13,center:false,hash:true,controls:false,progress:false,transition:'none',transitionSpeed:'fast',overview:false,keyboardCondition:()=>!$('#detail-dialog').open&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName),disableLayout:false}).then(()=>setActive(Reveal.getIndices().h));Reveal.on('slidechanged',e=>setActive(e.indexh));}
function markButtons(attr,val){$$(`[${attr}]`).forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute(attr)===val)));}
function demo(step){const orig=[null,80,null,null,120,null];const filled=[null,80,80,80,120,120];const values=step===0?orig:step===1?filled:filled.map(x=>x??0);const months=['Mar','Abr','May','Jun','Jul','Ago'];$('#ff-demo').innerHTML=values.map((v,i)=>`<div class="ff-cell ${orig[i]===null&&v!==null?(i===0?'zero':'imputed'):''}"><small>${months[i]}</small><b>${v??'—'}</b><span>${orig[i]!==null?'Observado':v===null?'Faltante':i===0?'Cero residual':'Valor arrastrado'}</span></div>`).join('');$('#ff-explanation').textContent=['Una variable de un mismo cliente a lo largo del tiempo.','Forward fill recupera el último valor conocido. El faltante inicial permanece.','FF + cero completa con cero los faltantes que todavía quedan.'][step];markButtons('data-demo',String(step));}
demo(0);
const summary=(family,method)=>data.summary.find(r=>r.family===family&&r.method===method);
const test=(family,method,reference,metric)=>data.tests.find(r=>r.family===family&&r.method===method&&r.reference===reference&&r.metric===metric&&r.test_family===(reference==='E4'?'ff_vs_E4':'vs_E0'));
function chartSVG(rows,{domain,ticks,format,caption,zero=0,pvalues=false,valueTitle='',plotHeight=380}){
 if(matchMedia('(max-width:700px)').matches)return `<div class="mobile-results" aria-label="${escapeHTML(caption)}">${rows.map(r=>`<button data-detail="${escapeHTML(JSON.stringify(r))}"><span>${labels[r.method]}</span><b>${format(r.value)}</b>${pvalues?`<small>p Holm ${pformat(r.p)}</small>`:''}</button>`).join('')}</div>`;
 const w=1200,h=plotHeight,left=310,right=pvalues?970:1030,top=43,bottom=h-45,rowH=(bottom-top)/rows.length;
 const x=v=>left+(v-domain[0])/(domain[1]-domain[0])*(right-left);
 let out=`<svg viewBox="0 0 ${w} ${h}" role="group" aria-label="${escapeHTML(caption)}"><title>${escapeHTML(caption)}</title>`;
 ticks.forEach(t=>{out+=`<line class="grid" x1="${x(t)}" x2="${x(t)}" y1="${top-13}" y2="${bottom}"/><text class="axis" x="${x(t)}" y="${bottom+28}" text-anchor="middle">${format(t)}</text>`;});
 if(zero>=domain[0]&&zero<=domain[1])out+=`<line class="baseline" x1="${x(zero)}" x2="${x(zero)}" y1="${top-13}" y2="${bottom}"/>`;
 if(pvalues)out+=`<text class="axis" x="1188" y="18" text-anchor="end">p Holm</text>`;
 if(valueTitle)out+=`<text class="axis" x="left" y="18">${escapeHTML(valueTitle)}</text>`;
 rows.forEach((r,i)=>{const y=top+rowH*(i+.5);const label=labels[r.method];const detail=escapeHTML(JSON.stringify(r));const value=format(r.value);out+=`<g tabindex="0" role="button" aria-label="${escapeHTML(label)}, ${value}${pvalues?', p Holm '+pformat(r.p):''}. Ver detalle" data-detail="${detail}"><title>${escapeHTML(label)}: ${value}${pvalues?' · p Holm '+pformat(r.p):''}</title><text x="0" y="${r.method==='FF_IND'?y-7:y+6}">${r.method==='FF_IND'?'<tspan x="0">FF + indicadores</tspan><tspan x="0" dy="24">+ cantidad de nulos</tspan>':escapeHTML(label)}</text>`;
 if(zero>=domain[0]&&zero<=domain[1])out+=`<line class="stem" x1="${x(zero)}" x2="${x(r.value)}" y1="${y}" y2="${y}"/>`;
 out+=`<circle class="${pvalues&&r.p>=.05?'dot-muted':'dot'}" cx="${x(r.value)}" cy="${y}" r="6"/><text class="value" x="${r.value<zero?x(r.value)-14:Math.min(1090,x(r.value)+14)}" text-anchor="${r.value<zero?'end':'start'}" y="${y+6}">${value}</text>`;
 if(pvalues)out+=`<text class="p-value ${r.p<.05?'significant':''}" x="1188" y="${y+6}" text-anchor="end">${pformat(r.p)}</text>`;out+='</g>';});return out+'</svg>';
}
function renderGain(){
 const fam=chartFamily;
 const rows=baseMethods.filter(m=>m!=='E0').map(m=>{const t=test(fam,m,'E0','gain_at_n_fijo');return{family:fam,method:m,value:t.delta_mean/1e6,p:t.p_holm,kind:'gain-delta',reference:'E0'};});
 $('#gain-chart').innerHTML=chartSVG(rows,{domain:[-7,7],ticks:[-6,-3,0,3,6],format:v=>signed(v),caption:`${fam}: diferencia de ganancia media frente a NaN nativo en millones de pesos`,pvalues:true});
 $('#gain-interpretation').textContent=fam==='EXP1'
   ? 'En EXP1, ninguna alternativa mejora significativamente la ganancia frente a NaN. miceforest sí muestra una caída significativa.'
   : 'En EXP2, Ridge es la única alternativa con una mejora significativa de ganancia frente a NaN. Las demás no muestran diferencias concluyentes.';
 $('#gain-takeaway').textContent=fam==='EXP1'?'EXP1: Ridge +1,76 M$ (p=0,421). miceforest −5,21 M$ (p≈0,000236).':'EXP2: Ridge +5,17 M$ frente a NaN (p Holm≈0,000117).';
 markButtons('data-family-chart',fam);
}
function ensembleInterpretation(fam,metric){
 const ridge=summary(fam,'E5'),nan=summary(fam,'E0'),zero=summary(fam,'ZERO');
 if(metric==='gain') return `Ridge obtiene la mayor ganancia observada: $${fmt(ridge.gain_ensemble/1e6)} millones, $${fmt((ridge.gain_ensemble-nan.gain_ensemble)/1e6)} millones más que NaN, con ${fmt(data.families[fam].n,0)} contactos. `+(fam==='EXP1'
   ? 'Mediana y Forward fill comparten el segundo lugar.'
   : 'miceforest queda por debajo de NaN.');
 return fam==='EXP1'
   ? `Ridge tiene el AUC más alto (${fmt(ridge.auc_ensemble,6)}), apenas por encima de ceros directos (${fmt(zero.auc_ensemble,6)}). En este experimento, Ridge también encabeza la ganancia.`
   : `Ceros directos lidera el AUC (${fmt(zero.auc_ensemble,6)}), apenas por encima de Ridge (${fmt(ridge.auc_ensemble,6)}). Ridge obtiene mayor ganancia: mayor AUC no implica mayor ganancia.`;
}
function renderEnsemble(){
 const fam=ensembleFamily,isGain=ensembleMetric==='gain';
 const rows=baseMethods.map(m=>{const s=summary(fam,m);return{family:fam,method:m,value:isGain?s.gain_ensemble/1e6:s.auc_ensemble,kind:isGain?'ensemble-gain':'ensemble-auc'};}).sort((a,b)=>b.value-a.value);
 $('#ensemble-chart').innerHTML=chartSVG(rows,{domain:isGain?[284,300]:[.9358,.9387],ticks:isGain?[285,290,295,300]:[.936,.937,.938],zero:-Infinity,format:v=>fmt(v,isGain?2:6),caption:`${fam}: ${isGain?'ganancia (M$)':'AUC'} del ensamble de 30 semillas`});
 $('#ensemble-takeaway').innerHTML=`<b>${fam} · ${isGain?'Ganancia':'AUC'}:</b> ${escapeHTML(ensembleInterpretation(fam,ensembleMetric))}`;
 markButtons('data-ensemble-family',fam);markButtons('data-ensemble-metric',ensembleMetric);
}
function renderFF(){
 const rows=ffMethods.map(m=>{const t=test('EXP1',m,'E4','gain_at_n_fijo');return{family:'EXP1',method:m,value:t.delta_mean/1e6,p:t.p_holm,kind:'gain-delta',reference:'E4'};});
 $('#ff-reference').innerHTML=`<b>Referencia: Forward fill solo.</b> Ganancia media: <b>$${fmt(summary('EXP1','E4').gain_mean/1e6)} millones.</b><br>La línea 0 representa esa referencia; los puntos muestran cuánto cambia la ganancia.`;
 $('#ff-chart').innerHTML=chartSVG(rows,{domain:[-1.25,1.5],ticks:[-1,-.5,0,.5,1,1.5],format:v=>signed(v),caption:'EXP1: diferencia de ganancia media de cinco variantes frente a Forward fill solo',pvalues:true,plotHeight:340});
 const medianDelta=test('EXP1','FF_MED_POST','E4','gain_at_n_fijo').delta_mean/1e6;
 $('#ff-takeaway').innerHTML=`<b>Interpretación:</b> FF + mediana posterior muestra la mayor mejora media (+$${fmt(medianDelta)} millones), pero <b>ninguna variante mejora significativamente la ganancia</b> frente a Forward fill solo.`;
}
function renderSeeds(){const methods=['E0','E4','FF_ZERO','FF_MED_POST'];const left=275,right=1120,top=60,bottom=300,x=v=>left+(v-280)/24*(right-left);let svg='<svg viewBox="0 0 1200 380" role="img" aria-label="Ganancia de 30 semillas por método en EXP1, escala 280 a 304 millones de pesos"><title>Variabilidad de ganancia de 30 semillas</title>';
 [280,286,292,298,304].forEach(v=>svg+=`<line class="grid" x1="${x(v)}" x2="${x(v)}" y1="20" y2="${bottom+10}"/><text class="axis" x="${x(v)}" y="${bottom+45}" text-anchor="middle">${v}</text>`);
 methods.forEach((m,i)=>{const y=top+i*70;svg+=`<text x="0" y="${y+5}">${labels[m]}</text>`;const rows=data.seeds.filter(r=>r.family==='EXP1'&&r.method===m).sort((a,b)=>a.seed-b.seed);rows.forEach((r,k)=>{const val=r.gain_at_n_fijo/1e6;svg+=`<circle cx="${x(val)}" cy="${y+((k%7)-3)*4}" r="4.3" fill="#81917c" fill-opacity=".7"><title>Semilla ${r.seed}: ${fmt(val)} M$</title></circle>`;});svg+=`<circle cx="${x(summary('EXP1',m).gain_mean/1e6)}" cy="${y}" r="7.5" fill="#d54a2e" stroke="${getComputedStyle(document.body).getPropertyValue('--paper')}" stroke-width="2"><title>Media: ${fmt(summary('EXP1',m).gain_mean/1e6)} M$</title></circle>`;});$('#seed-chart').innerHTML=svg+'</svg>';}
function resultsTable(family,methods,withTests=false){const heads=['Método','AUC ens.','Ganancia ens. (M$)','BAJA+2','Media (M$)',...(withTests?['p ganancia vs E0','p ganancia vs E4']:[])];return `<p>${family} · N=${fmt(data.families[family].n,0)} · 30 semillas. AUC del ensamble y ganancia del ensamble son evaluaciones del ranking promedio.</p><div class="table-wrap"><table><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${methods.map(m=>{const s=summary(family,m);let cells=[labels[m],fmt(s.auc_ensemble,6),fmt(s.gain_ensemble/1e6),s.baja2_ensemble,fmt(s.gain_mean/1e6)];if(withTests)cells.push(m==='E0'?'—':pformat(test(family,m,'E0','gain_at_n_fijo').p_holm),m==='E0'||m==='E4'?'—':pformat(test(family,m,'E4','gain_at_n_fijo').p_holm));return'<tr>'+cells.map((c,i)=>i===0?`<th scope="row">${c}</th>`:`<td>${c}</td>`).join('')+'</tr>';}).join('')}</tbody></table></div>`;}
function showDetail(row){const s=summary(row.family,row.method);showDialog(labels[row.method],`<p>${row.family} · ${data.families[row.family].trees} árboles · N=${fmt(s.n,0)}</p>${row.kind==='gain-delta'?`<p>Diferencia media de ganancia frente a ${labels[row.reference]}: <b>${signed(row.value,3)} M$</b>.<br>Wilcoxon pareado por semilla, p Holm=<b>${fmt(row.p,6)}</b>.</p>`:''}${resultsTable(row.family,[row.method])}<p>El contraste por semilla no es un test de diferencias entre ensambles.</p>`);}
document.addEventListener('click',e=>{const b=e.target.closest('button,[data-detail]');if(!b)return;if(b.dataset.go)go(slides.findIndex(s=>s.id===b.dataset.go));if(b.dataset.index){$('#detail-dialog').close();go(Number(b.dataset.index));}if(b.dataset.demo)demo(Number(b.dataset.demo));if(b.dataset.familyChart){chartFamily=b.dataset.familyChart;renderGain();}if(b.dataset.ensembleFamily){ensembleFamily=b.dataset.ensembleFamily;renderEnsemble();}if(b.dataset.ensembleMetric){ensembleMetric=b.dataset.ensembleMetric;renderEnsemble();}if(b.dataset.detail)showDetail(JSON.parse(b.dataset.detail));if(b.dataset.table&&data)showDialog('Resultados completos',b.dataset.table==='ff'?resultsTable('EXP1',['E0','E4',...ffMethods],true):resultsTable('EXP1',baseMethods)+resultsTable('EXP2',baseMethods));if(b.dataset.dialog==='bibliography')showDialog('Bibliografía',sources('bibliography'));if(b.dataset.dialog==='historical'&&data)showDialog('Histórico marzo–junio',`<p>Ventana diferente. Los scripts declaran 280 árboles y N=4.323, pero falta una identidad completa de la corrida. No se mezcla con EXP1 o EXP2.</p>${resultsTable('HIST_MJ',['E0','E4','FF_IND','FF_MED_POST','FF_LIMIT2ROWS'])}`);});
document.addEventListener('keydown',e=>{if(e.target.closest('[data-detail]')&&['Enter',' '].includes(e.key)){e.preventDefault();showDetail(JSON.parse(e.target.closest('[data-detail]').dataset.detail));}});
// Keep results in the document so charts also work when index.html is opened via file://.
try {
 const embeddedResults=$('#presentation-data');
 if(!embeddedResults)throw Error('Faltan los resultados incluidos en la presentación');
 data=JSON.parse(embeddedResults.textContent);
 renderGain();renderEnsemble();renderFF();renderSeeds();
 document.body.dataset.loaded='true';
} catch(e) {
 $$('.chart').forEach(el=>el.innerHTML='<p class="error-note">No se pudieron leer los resultados incluidos en esta versión. Abrí la presentación publicada o el dashboard desde Fuentes.</p>');
 console.error(e);
}
