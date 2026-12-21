// Standalone desktop Figma development plugin. No network or external dependencies.
const links=[[602,622],[618,757],[621,936],[625,583],[627,713],[732,622],[753,757],[756,936],[783,801],[800,936],[804,757],[806,892],[918,801],[935,936],[940,560],[962,801],[978,560],[983,560],[984,1267]];
const frames=[583,622,713,757,801,892,936];
const id=n=>'1:'+n;
const check=(v,s)=>{if(!v)throw Error(s)};
const created=[],undo=[],nodes={},plans=[];
async function clear(root){
 for(const n of [root].concat('findAll' in root?root.findAll():[])){
  if(n.reactions && n.reactions.length)await n.setReactionsAsync([]);
 }
}
async function run(){
 const p=figma.currentPage;
 check(p.id==='1:502' && p.name==='B · Preset','원본 B · Preset 페이지를 열어 주세요.');
 check(!p.getPluginData('motionFix1'),'이미 적용된 페이지입니다.');
 for(const k of frames.concat([980,981,982,983,984],links.map(l=>l[0]))){
  const n=await figma.getNodeByIdAsync(id(k)); nodes[k]=n;
  check(n && (n.parent===p || (n.parent.parent===p && frames.includes(Number(n.parent.id.slice(2))))),'레이어 확인 필요 '+id(k));
 }
 for(const k of frames){
  const f=nodes[k];check(f.type==='FRAME' && f.width===412 && f.height===917 && f.layoutMode==='NONE','프레임 구성 변경 '+f.name);
 }
 for(const [k,d] of links){
  const n=nodes[k],r=n.reactions;
  check(r.length===1 && r[0].trigger.type==='ON_CLICK' && r[0].actions.length===1 && r[0].actions[0].destinationId===id(d),'연결 확인 필요 '+n.name+' '+id(k));
  plans.push({n,k,r,d});
 }
 const dest={};
 // Separate confirmation backgrounds preserve the three distinct source states.
 const baseY=Math.max(...p.children.map(n=>n.y+n.height))+150;
 for(const [j,k] of [621,756,800].entries()){
  const f=nodes[k].parent.clone();created.push(f);f.x=nodes[936].x+j*520;f.y=baseY;
  f.name='B09 · Confirm / '+nodes[k].parent.name.slice(0,3);
  await clear(f);
  for(const m of [980,981,982,983,984]){
   const src=nodes[m],v=src.clone();f.appendChild(v);v.x=src.x;v.y=src.y;
   if(m===980)v.resize(412,917);
   if(m>=983)await v.setReactionsAsync([{trigger:{type:'ON_CLICK'},actions:[{type:'NODE',navigation:'NAVIGATE',destinationId:id(m===983?560:1267),transition:null}]}]);
  }
  dest[k]=f.id;
 }
 // Keep existing keyboard and labels. Show the settings screen behind each sheet.
 for(const [a,b] of [[622,583],[801,757]]){
  const f=nodes[a],bg=nodes[b].clone();created.push(bg);await clear(bg);
  f.insertChild(0,bg);bg.x=0;bg.y=0;bg.name='Settings backdrop';
  const dim=figma.createRectangle();created.push(dim);f.insertChild(1,dim);dim.resize(412,917);dim.x=0;dim.y=0;
  dim.name='Scrim';dim.fills=[{type:'SOLID',color:{r:0,g:0,b:0},opacity:0.32}];
  const old=f.fills;undo.push(()=>{f.fills=old});f.fills=nodes[b].fills;
 }
 const dim=nodes[980],w=dim.width,h=dim.height;undo.push(()=>dim.resize(w,h));dim.resize(412,917);
 for(const {n,k,r,d} of plans){
  const back=k===625||k===804,remove=[940,962,978].includes(k);
  const action=back?{type:'BACK'}:{type:'NODE',navigation:'NAVIGATE',destinationId:dest[k]||id(d),transition:null};
  undo.push(()=>n.setReactionsAsync(r));
  await n.setReactionsAsync(remove?[]:[{trigger:r[0].trigger,actions:[action]}]);
  const now=n.reactions;
  check(remove?!now.length:back?now[0].actions[0].type==='BACK':now[0].actions[0].destinationId===action.destinationId && !now[0].actions[0].transition,'검증 실패 '+n.id);
 }
 p.setPluginData('motionFix1','1');
}
run().then(()=>figma.closePlugin('Preset 수정 완료 · B03부터 재생해 주세요.')).catch(async e=>{
 let failed=false;
 for(const fn of undo.reverse())try{await fn()}catch(err){failed=true}
 for(const n of created.reverse())try{if(!n.removed)n.remove()}catch(err){failed=true}
 figma.closePlugin((failed?'일부 복구 실패 · 실행 취소 필요 · ':'적용 중단 · ')+e.message)
});
