// OCR is optional; manual entry works without internet.
let imageURL='', scanVersion=0;
function resetImage(){scanVersion++;if(imageURL)URL.revokeObjectURL(imageURL);imageURL='';$('markImage').value='';$('preview').hidden=true;$('preview').removeAttribute('src');$('scanText').value='';$('scanStatus').textContent='';}
function parseMarks(text){return SUBJECTS.map(subject=>{
  const escaped=subject.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const re=new RegExp('^\\s*'+escaped+'\\s*[:|–-]?\\s*(\\d{1,3})(?:\\s*/\\s*100)?\\s*$','im');
  const match=text.match(re);return match&&Number(match[1])<=100?Number(match[1]):null;
});}
document.addEventListener('DOMContentLoaded',()=>{
  $('markImage').onchange=()=>{scanVersion++;if(imageURL)URL.revokeObjectURL(imageURL);const f=$('markImage').files[0];$('preview').hidden=true;if(!f)return;if(f.size>10*1024*1024){$('scanStatus').textContent='Choose an image below 10 MB.';$('markImage').value='';return;}imageURL=URL.createObjectURL(f);$('preview').src=imageURL;$('preview').hidden=false;};
  $('scan').onclick=async()=>{const f=$('markImage').files[0];if(!f){$('scanStatus').textContent='Choose an image first.';return;}const version=++scanVersion;$('scan').disabled=true;try{
    $('scanStatus').textContent='Loading OCR engine (internet required on first use)…';
    if(!window.Tesseract)await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';script.onload=resolve;script.onerror=reject;document.head.append(script);});
    const result=await Tesseract.recognize(f,'eng',{logger:m=>{if(version===scanVersion)$('scanStatus').textContent=m.status+' '+Math.round((m.progress||0)*100)+'%';}});
    if(version===scanVersion){$('scanText').value=result.data.text;$('scanStatus').textContent='Review extracted text, then click Apply recognised marks.';}
  }catch(e){if(version===scanVersion)$('scanStatus').textContent='OCR unavailable. Enter marks manually or paste text.';}finally{$('scan').disabled=false;}};
  $('applyText').onclick=()=>{const marks=parseMarks($('scanText').value);let count=0;marks.forEach((m,i)=>{if(m!==null){$('studentForm').elements['mark'+i].value=m;count++;}});$('scanStatus').textContent=`${count} of ${SUBJECTS.length} subjects recognised. Verify all marks and fill missing fields before saving.`;};
});
