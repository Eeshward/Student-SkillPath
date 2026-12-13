const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let students=[];
try{students=JSON.parse(localStorage.getItem('skillpath-advanced-v1')||'[]');}
catch(e){alert('Stored records could not be loaded.');}
let model=trainModel(), editing=null, selected='';
function save(){try{localStorage.setItem('skillpath-advanced-v1',JSON.stringify(students));}
  catch(e){alert('Storage unavailable; changes are only in memory.');}render();}
function bar(label,value,max=100,kind=''){
  return `<div class="barlabel"><span>${esc(label)}</span><b>${value.toFixed(1)}/${max}</b></div>`+
    `<div class="bar ${kind}"><span style="width:${Math.max(0,Math.min(100,value/max*100))}%"></span></div>`;
}
function page(id){document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!==id);
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===id));
  $('heading').textContent={dashboard:'Overview',students:'Students',analysis:'Career analysis',training:'Model evaluation',recommendations:'Student recommendations'}[id];render();}
$('loginForm').onsubmit=e=>{
  e.preventDefault();
  if($('username').value.trim()!=='admin'||$('password').value!=='Admin@123'){
    $('loginError').textContent='Invalid username or password.';return;
  }
  $('loginError').textContent='';$('password').value='';
  $('welcome').hidden=true;$('workspace').hidden=false;page('dashboard');
};
$('showPassword').onchange=()=>{$('password').type=$('showPassword').checked?'text':'password';};
$('logout').onclick=()=>{
  if($('editor').open)$('editor').close();
  $('workspace').hidden=true;$('welcome').hidden=false;
  $('loginForm').reset();$('password').type='password';
  $('loginError').textContent='';$('username').focus();
};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>page(b.dataset.page));
function render(){
  const n=students.length, avg=n?students.reduce((s,r)=>s+r.cgpa,0)/n:0;
  $('stats').innerHTML=[['Students',n],['Average CGPA',avg.toFixed(2)],['Career pathways',names.length],['Average attendance',n?(students.reduce((a,r)=>a+attendance(r),0)/n).toFixed(1)+'%':'—'],['Academic gaps',students.filter(r=>r.marks.some(m=>m<75)).length],['Low attendance',students.filter(r=>attendance(r)<75).length]]
    .map(([k,v])=>`<div class="stat">${k}<strong>${v}</strong></div>`).join('');
  $('distribution').innerHTML=names.map(r=>bar(r,students.filter(s=>recommend(s.skills)[0].name===r).length,n||1)).join('');
  $('averages').innerHTML=SKILLS.map((s,i)=>bar(s,n?students.reduce((a,r)=>a+r.skills[i],0)/n:0,5)).join('');
  $('attendanceGraph').innerHTML=students.map(r=>bar(r.name,attendance(r))).join('')||'No records';
  $('academicGraph').innerHTML=SUBJECTS.map((k,i)=>bar(k,students.filter(r=>r.marks[i]<75).length,n||1)).join('');
  $('recommendationList').innerHTML=students.map(r=>`<article><h2>${esc(r.name)}</h2><p>${esc(r.reg)} · ${esc(r.department)} · Passing ${r.passing}</p>${advice(r)}</article>`).join('')||'Add students first.';
  const q=$('search').value.toLowerCase();
  $('records').innerHTML=students.filter(s=>(s.name+' '+s.reg).toLowerCase().includes(q)).map(s=>
    `<tr><td>${esc(s.name)}</td><td>${esc(s.reg)}</td><td>${s.passing}</td><td>${attendance(s).toFixed(1)}%</td><td>${s.marks.some(m=>m<75)?"Yes":"No"}</td><td>${s.cgpa}</td><td>${recommend(s.skills)[0].name}</td><td>`+
    `<button data-action="view" data-id="${s.id}">View</button><button data-action="edit" data-id="${s.id}">Edit</button>`+
    `<button class="danger" data-action="delete" data-id="${s.id}">Delete</button></td></tr>`).join('')||'<tr><td colspan="8">No matching students.</td></tr>';
  if(!students.some(s=>s.id===selected))selected=students[0]?.id||'';
  $('studentSelect').innerHTML=students.map(s=>`<option value="${s.id}">${esc(s.name)} (${esc(s.reg)})</option>`).join('');
  $('studentSelect').value=selected;report();metrics();
}
function report(){const s=students.find(r=>r.id===selected);
  if(!s){$('report').textContent='Add a student to view analysis.';return;}
  const ranks=recommend(s.skills), top=ranks[0];
  const gaps=SKILLS.map((name,i)=>({name,gap:top.gaps[i],target:top.target[i]})).filter(g=>g.gap>0).sort((a,b)=>b.gap-a.gap);
  $('report').innerHTML=`<h2>${esc(s.name)}</h2><p>${esc(s.department)} · Passing year ${s.passing} · Attendance ${attendance(s).toFixed(1)}%</p><p>Academic gap: ${s.marks.some(m=>m<75)?"Yes":"No"}</p><p class="tag">ML prediction: ${model.predict(s.skills)}</p>`+
    `<h2>Best skill match: ${top.name} · ${top.score.toFixed(1)}%</h2>`+
    '<p class="muted">Match scores measure requirement coverage, not employment probability.</p><div class="grid"><div><h3>Career ranking</h3>'+
    ranks.map(r=>bar(r.name,r.score)).join('')+'</div><div><h3>Current / target skills</h3>'+
    SKILLS.map((k,i)=>bar(k+' current',s.skills[i],5)+bar(k+' target',top.target[i],5,'target')).join('')+'</div></div>'+
    '<h3>Academic gaps (demonstration target: 75/100)</h3>'+SUBJECTS.map((k,i)=>bar(k,s.marks[i])+`<p>Gap: ${Math.max(0,75-s.marks[i])} marks · ${s.marks[i]<40?"Below pass benchmark":"Pass benchmark met"}</p>`).join('')+
    '<h3>Learning roadmap</h3><ol>'+gaps.map(g=>`<li>Practice ${g.name}; improve by ${g.gap} level(s) to reach ${g.target}/5. Complete a small project and reassess.</li>`).join('')+'</ol>'+
    (gaps.length?'':'<p>All selected career skill targets met.</p>')+advice(s)+'<button id="printReport">Print report</button>';
  $('printReport').onclick=()=>window.print();
}
function metrics(){ $('metrics').innerHTML=`<h3>Test accuracy: ${(model.accuracy*100).toFixed(2)}%</h3><p>Macro F1: ${model.f1.toFixed(3)} · 750 training / 250 test profiles</p>`+
  '<div class="scroll"><table><caption>Confusion matrix (rows actual, columns predicted)</caption><tr><th>Career</th>'+names.map(n=>`<th>${n}</th>`).join('')+'</tr>'+model.matrix.map((r,i)=>`<tr><th>${names[i]}</th>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')+'</table></div>';}
function openEditor(s){editing=s?.id||null;const f=$('studentForm');f.reset();$('error').textContent='';$('formTitle').textContent=s?'Edit student':'New student';
  for(const k of ['name','reg','cgpa','year','department','passing','held','attended'])if(s)f.elements[k].value=s[k];
  resetImage();
  $('skillFields').innerHTML=SKILLS.map((k,i)=>`<label>${k} <output>${s?.skills[i]??2}</output><input type="range" name="skill${i}" min="0" max="5" value="${s?.skills[i]??2}"></label>`).join('');
  $('skillFields').querySelectorAll('input').forEach(x=>x.oninput=()=>x.previousElementSibling.value=x.value);
  $('subjectFields').innerHTML=SUBJECTS.map((k,i)=>`<label>${k}<input type="number" name="mark${i}" min="0" max="100" required value="${s?.marks[i]??''}"></label>`).join('');$('editor').showModal();}
$('quickAdd').onclick=()=>openEditor();$('cancel').onclick=()=>$('editor').close();
$('studentForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target), name=f.get('name').trim(),reg=f.get('reg').trim();
  if(!name||!reg||students.some(s=>s.id!==editing&&s.reg.toLowerCase()===reg.toLowerCase())){$('error').textContent='Enter a name and a unique registration number.';return;}
  if(Number(f.get('attended'))>Number(f.get('held'))){$('error').textContent='Attendance cannot exceed classes held.';return;}
  const s={department:f.get('department').trim(),passing:Number(f.get('passing')),held:Number(f.get('held')),attended:Number(f.get('attended')),id:editing||Date.now().toString(36)+Math.random().toString(36).slice(2),name,reg,cgpa:Number(f.get('cgpa')),year:f.get('year'),skills:SKILLS.map((_,i)=>Number(f.get('skill'+i))),marks:SUBJECTS.map((_,i)=>Number(f.get('mark'+i)))};
  students=students.filter(r=>r.id!==s.id);students.push(s);selected=s.id;$('editor').close();save();page('students');};
$('records').onclick=e=>{const b=e.target.closest('button');if(!b)return;const s=students.find(r=>r.id===b.dataset.id);if(!s)return;
  if(b.dataset.action==='edit')openEditor(s);if(b.dataset.action==='view'){selected=s.id;page('analysis');}
  if(b.dataset.action==='delete'&&confirm('Delete '+s.name+'?')){students=students.filter(r=>r.id!==s.id);save();}};
$('search').oninput=render;$('studentSelect').onchange=e=>{selected=e.target.value;report();};
$('train').onclick=()=>{model=trainModel();render();};
$('demo').onclick=()=>{names.forEach((r,i)=>{const reg='DEMO-'+(i+1);if(!students.some(s=>s.reg===reg))students.push({id:'demo'+i,name:'Demo student '+(i+1),reg,cgpa:8+i/10,year:'4',department:'CSE',passing:2027,held:100,attended:65+i*8,skills:ROLES[r].map(x=>Math.max(0,x-1)),marks:[35+i*12,65+i*5,80,75]});});save();};
$('export').onclick=()=>{const quote=x=>'"'+String(x).replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';
  const csv=[['Name','Registration','CGPA','Year','Department','Passing year','Classes held','Classes attended','Attendance %',...SKILLS,...SUBJECTS,'Career'],...students.map(s=>[s.name,s.reg,s.cgpa,s.year,s.department,s.passing,s.held,s.attended,attendance(s).toFixed(1),...s.skills,...s.marks,recommend(s.skills)[0].name])].map(r=>r.map(quote).join(',')).join('\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='students.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};

function attendance(s){return s.held>0?100*s.attended/s.held:0;}
function advice(s){
  const top=recommend(s.skills)[0];
  const weak=SUBJECTS.map((k,i)=>({k,m:s.marks[i]})).filter(x=>x.m<75).sort((a,b)=>a.m-b.m);
  const skill=SKILLS.map((k,i)=>({k,g:top.gaps[i],t:top.target[i]})).filter(x=>x.g>0).sort((a,b)=>b.g-a.g);
  return `<h3>Personalised plan for ${esc(s.name)}</h3><p>Career: ${top.name} (${top.score.toFixed(1)}% skill match) · ML prediction: ${model.predict(s.skills)}</p>`+
  '<h3>Skills to improve</h3>'+ (skill.length?'<ul>'+skill.map(x=>`<li>${x.k}: improve ${x.g} level(s) to ${x.t}/5; practise and reassess weekly.</li>`).join('')+'</ul>':'<p>All career targets met.</p>')+
  '<h3>Academic support</h3>'+ (weak.length?'<ul>'+weak.map(x=>`<li>${x.k}: ${x.m}/100, gap ${75-x.m}. ${x.m<40?'Priority support: meet faculty, revise fundamentals daily and take a weekly practice test.':x.m<60?'Schedule three focused practice sessions weekly and review errors.':'Revise weak topics and complete a weekly mock test.'}</li>`).join('')+'</ul>':'<p>No academic gap against the 75-mark target.</p>')+
  `<h3>Attendance support</h3><p>${attendance(s)<75?'Below the 75% demonstration target. Attend upcoming classes and discuss missed topics with faculty.':'Attendance target met. Maintain regular attendance.'}</p>`;
}
