const SKILLS = ['Python','SQL','Statistics','Excel','Visualization','ML',
  'HTML/CSS','JavaScript','DSA','Testing','Git','Communication'];
const SUBJECTS = ['Programming','Mathematics','DBMS','Web technology'];
const ROLES = {
  'Data Analyst':[3,4,4,4,4,1,0,0,1,0,2,3],
  'ML Engineer':[4,3,4,1,2,5,0,0,3,2,3,3],
  'Frontend Developer':[1,1,0,0,1,0,5,5,2,2,3,3],
  'Software Developer':[4,3,1,0,0,1,2,2,5,3,4,3],
  'QA Engineer':[3,3,1,1,0,0,2,2,2,5,3,4]
};
const names = Object.keys(ROLES);
const clamp = x => Math.max(0,Math.min(5,x));
function distance(a,b){return a.reduce((s,x,i)=>s+(x-b[i])**2,0);}
function trainModel(seed=42){
  let state=seed;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const data=names.map(role=>Array.from({length:200},()=>
    ROLES[role].map(x=>clamp(x+(random()+random()+random()-1.5)*3))));
  const centroids=data.map(rows=>SKILLS.map((_,i)=>
    rows.slice(0,150).reduce((s,r)=>s+r[i],0)/150));
  const predict=x=>names[centroids.map(c=>distance(x,c))
    .reduce((best,d,i,a)=>d<a[best]?i:best,0)];
  const matrix=names.map(()=>names.map(()=>0));
  data.forEach((rows,i)=>rows.slice(150).forEach(x=>matrix[i][names.indexOf(predict(x))]++));
  const accuracy=matrix.reduce((s,r,i)=>s+r[i],0)/250;
  const f1=names.reduce((s,_,i)=>{
    const tp=matrix[i][i], total=matrix.reduce((a,r)=>a+r[i],0);
    return s+2*tp/(50+total);
  },0)/names.length;
  return {predict,matrix,accuracy,f1};
}
function recommend(x){return names.map(name=>{
  const target=ROLES[name];
  const gaps=target.map((t,i)=>Math.max(0,t-x[i]));
  const score=100*(1-gaps.reduce((a,b)=>a+b,0)/target.reduce((a,b)=>a+b,0));
  return {name,target,gaps,score};
}).sort((a,b)=>b.score-a.score);}
if(typeof module!=='undefined') module.exports={trainModel,recommend,ROLES};
