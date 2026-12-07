const KEY='huixin-growth-v1';
const initial={nickname:'',traits:[],example:'',emotion:'',emotionWhy:'',challenge:'',before:'',after:'',goal:'',firststep:'',autumn:{},winter:{},review:{},checkins:{},stickers:[],updated:''};
let state;let persistence=true;try{state={...initial,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{state=structuredClone(initial);persistence=false;}
const $=(q,el=document)=>el.querySelector(q), $$=(q,el=document)=>[...el.querySelectorAll(q)];
const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=v=>escapeHTML(v);const today=()=>new Date().toLocaleDateString('zh-CN');const has=s=>Boolean(String(s??'').trim());
const spots=[{id:'library',name:'图书馆前 · 英才广场',type:'兴趣',symbol:'▤',question:'图书馆前，哪一处冬日光影让你停下脚步？',hint:'拍摄一个吸引自己的校园细节，留下一句兴趣发现。'},{id:'lake',name:'三角湖附近安全步道',type:'感受',symbol:'≈',question:'此刻有什么感受？我需要怎样的休息？',hint:'在安全的步道上停留，拍一张景物照。请勿靠近临水边缘。'},{id:'walk',name:'校园步道或开放空间',type:'行动',symbol:'↗',question:'最近，我愿意迈出怎样的一小步？',hint:'拍下代表行动的画面，写下一个具体尝试。'},{id:'house',name:'蕙心小屋',type:'发现',symbol:'⌂',question:'这次探索，让我重新认识了什么？',hint:'拍摄活动成果或开放区域，留下一句新的认识。'}];
const traitOptions=['有耐心','好奇','细心','善于倾听','有创造力','独立','乐于合作','有责任心','喜欢观察','愿意尝试','安静','热情'];
const moods=[['☺','开心'],['☁','平静'],['◔','紧张'],['☂','难过'],['≋','烦躁'],['◡','期待']];
const challengeOptions=['小球过河','夹弹珠','叠杯子'];
const symbols = ['✳','☺','☀','⚑','❧','❋','✦','♡'];
const stickerColors = ['#7a9a63','#bb796f','#c79f40','#829ca6'];
const stickerSheet = { src: 'assets/online-goods.webp', width: 1536, height: 1024, tile: 156 };
const ipStickerGroups = [
  { name: '戏小言', x: 880, phrases: ['开心', '好奇'] },
  { name: '光小眠', x: 1034, phrases: ['微笑', '难过'] },
  { name: '奔小穗', x: 1196, phrases: ['加油', '惊讶'] },
  { name: '局小察', x: 1347, phrases: ['思考', '点赞'] }
];
const ipStickers = ipStickerGroups.flatMap(({name, x, phrases}) =>
  phrases.map((phrase, row) => ({name: name + ' · ' + phrase, x, y: [249, 418][row]}))
);
let selectedSticker = null;

function expressionMarkup(expression) {
  const { width, height, tile } = stickerSheet;
  const x = expression.x / (width - tile) * 100;
  const y = expression.y / (height - tile) * 100;
  return `<span class="ip-expression" aria-hidden="true" style="background-size:${width/tile*100}% ${height/tile*100}%;background-position:${x}% ${y}%"></span>`;
}

$('#ip-sticker-palette').innerHTML = ipStickerGroups.map(({name, phrases}, group) =>
  `<div class="ip-sticker-group"><strong>${name}</strong><div class="ip-sticker-pair">
  ${phrases.map((_, variant) => {
    const index = group * 2 + variant;
    const expression = ipStickers[index];
    return `<button type="button" data-sticker="${symbols.length+index}" aria-label="贴上${expression.name}" title="${expression.name}">${expressionMarkup(expression)}</button>`;
  }).join('')}</div></div>`
).join('');

const modal=$('#modal'),body=$('#modal-body');let pendingPhoto=null,activeModule='';let currentPoster={spot:'library',image:null,zoom:1,x:50,y:50,theme:'pink'};
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('show'),2800);}
function persist(){state.updated=today();try{localStorage.setItem(KEY,JSON.stringify(state));}catch{persistence=false;toast('当前浏览器无法保存，请及时导出记录');}render();}
const completed=()=>[state.traits.length>0&&has(state.example),has(state.emotion)&&has(state.emotionWhy),has(state.challenge)&&has(state.after),has(state.goal)&&has(state.firststep)];
const dbReady=new Promise((resolve,reject)=>{try{const req=indexedDB.open('huixin-photos',1);req.onupgradeneeded=()=>req.result.createObjectStore('photos');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);}catch(e){reject(e);}});dbReady.catch(()=>{});
async function photoPut(key,value){const db=await dbReady;return new Promise((res,rej)=>{const tx=db.transaction('photos','readwrite');tx.objectStore('photos').put(value,key);tx.oncomplete=res;tx.onerror=()=>rej(tx.error);});}
async function photoGet(key){try{const db=await dbReady;return await new Promise((res,rej)=>{const req=db.transaction('photos').objectStore('photos').get(key);req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error);});}catch{return null;}}
async function photoClear(){try{const db=await dbReady;await new Promise((res,rej)=>{const tx=db.transaction('photos','readwrite');tx.objectStore('photos').clear();tx.oncomplete=res;tx.onerror=rej;});}catch{}}
function readPhoto(file){return new Promise((res,rej)=>{if(!file||!file.type.startsWith('image/'))return rej(new Error('请选择图片文件'));if(file.size>15*1024*1024)return rej(new Error('图片请小于15MB'));const fr=new FileReader();fr.onerror=()=>rej(new Error('图片读取失败，请重试'));fr.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');const scale=Math.min(1,1600/Math.max(img.width,img.height));c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.86));};img.onerror=()=>rej(new Error('无法打开此图片，请使用JPG或PNG'));img.src=fr.result;};fr.readAsDataURL(file);});}
function render(){const c=completed();$('#stamps').innerHTML=c.map((v,i)=>`<span class="stamp ${v?'filled':''}" title="${['特点','情绪','挑战','未来'][i]}站${v?'已记录':'待记录'}">${v?'✓':i+1}</span>`).join('');$('#stamp-count').textContent=`已记录 ${c.filter(Boolean).length} / 4 站`;['traits','emotion','challenge','future'].forEach((id,i)=>$(`.station[data-open="${id}"]`).classList.toggle('done',c[i]));$('#map-name').textContent=state.nickname?`${state.nickname}的成长地图`:'属于我的成长地图';$('#set-name').textContent=state.nickname?'修改昵称':'写下昵称';$('#map-spring').textContent=state.traits.length?state.traits.join(' · '):'我有哪些特点？';$('#map-summer').textContent=state.after||state.challenge||'我迈出了哪一步？';$('#map-autumn').textContent=state.autumn.discovery||'经历带来什么发现？';$('#map-winter').textContent=state.winter.need||'我需要怎样的支持？';$('#map-date').textContent=state.updated||'从今天开始';const unlocked=[...c,has(state.autumn.discovery||state.garden?.harvest),has(state.winter.need),Object.keys(state.checkins).length>0,Object.keys(state.checkins).length>=2];$('#sticker-palette').innerHTML=symbols.map((v,i)=>`<button data-sticker="${i}" ${unlocked[i]?'':'disabled'} aria-label="${unlocked[i]?'添加':'尚未解锁'}${['春日花朵','笑脸','阳光','小旗','秋叶','冬日雪花','校园星光','校园爱心'][i]}拼块" title="${unlocked[i]?'点击添加，拖动摆放':'完成相应探索后解锁'}">${v}</button>`).join('');$('#sticker-help').textContent=unlocked.some(Boolean)?'点击添加，拖动摆放。选中后可以移除。':'完成一站记录，即可收集一枚拼块';renderStickers();$('#spot-list').innerHTML=spots.map((s,i)=>`<button class="spot ${state.checkins[s.id]?'done':''}" data-spot="${s.id}"><span class="spot-number">${state.checkins[s.id]?'✓':String(i+1).padStart(2,'0')}</span><span><strong>${s.name}</strong><small>${s.type} · ${state.checkins[s.id]?'已留下发现，点击回看':'观察一下，再拍一张'}</small></span><span>↗</span></button>`).join('');if(state.review.now){$('#review-quote').hidden=false;$('#review-quote').textContent=`“现在，我发现${state.review.now}”`;}else $('#review-quote').hidden=true;}
function renderStickers() {
  $('#stickers').innerHTML = state.stickers.map((sticker, i) => {
    const expression = ipStickers[sticker.symbol - symbols.length];
    const content = expression ? expressionMarkup(expression) : symbols[sticker.symbol] || '';
    const name = expression?.name || '装饰拼块' + (i + 1);
    const color = stickerColors[sticker.symbol % stickerColors.length];
    return `<span class="draggable ${expression ? 'ip-sticker' : ''} ${selectedSticker === i ? 'selected' : ''}"
      data-drag="${i}" role="button" tabindex="0" aria-label="${name}，按方向键移动，Delete 键移除"
      style="left:${sticker.x}%;top:${sticker.y}%;color:${color};transform:rotate(${sticker.rotation || 0}deg)">${content}</span>`;
  }).join('');
  $('#remove-sticker').hidden = selectedSticker === null;
}
function showModal(kicker,html){$('#modal-kicker').textContent=kicker;body.innerHTML=html;if(!modal.open)modal.showModal();body.scrollTop=0;modal.scrollTop=0;const f=$('textarea,input[type=text],select',body);if(f)setTimeout(()=>f.focus({preventScroll:true}),100);}
function closeModal(){modal.close();pendingPhoto=null;selectedSticker=null;renderStickers();}
const field=(label,name,value='',placeholder='',type='textarea')=>`<label class="field"><span>${label}</span>${type==='input'?`<input type="text" name="${name}" value="${safe(value)}" maxlength="160" placeholder="${safe(placeholder)}">`:`<textarea name="${name}" maxlength="500" placeholder="${safe(placeholder)}">${safe(value)}</textarea>`}</label>`;
const note=t=>`<p class="modal-sub">${t}</p>`;const submit=t=>`<button type="submit" class="primary modal-action">${t} <span>✓</span></button><p class="privacy-line">只写你愿意保存的内容。记录保存在当前设备，可随时修改或删除。</p>`;
function photoInput(label='也可以上传线下卡片照片'){return `<label class="photo-input">${label}<input type="file" name="photo" accept="image/*"></label><img class="photo-preview" id="card-photo-preview" alt="所选卡片照片" hidden>`;}
function chips(items,selected=[],type='multi'){return `<div class="chips trait-grid" data-choice="${type}">${items.map(v=>`<button type="button" class="chip" data-value="${safe(v)}" aria-pressed="${selected.includes(v)}"><span class="trait-front">${safe(v)}<small>翻开这一面 ↗</small></span><span class="trait-back">✓ ${safe(v)}<small>选中了这份特质<br>写下一件小事作注脚</small></span></button>`).join('')}</div>`;}
async function openModule(id){activeModule=id;pendingPhoto=null;
if(id==='traits'){showModal('春日发现 / 特点站',`<h2 class="modal-title">发现我的不同面</h2>${note('回想你在特点站挑选并拼贴的词条，再用一件具体小事描述自己。')}<form id="traits-form"><label class="field"><span>哪些词像现在的你？</span></label>${chips(traitOptions,state.traits)}${field('补充一个自己的特点','customTrait',state.traits.filter(x=>!traitOptions.includes(x)).join('、'),'如：善于整理','input')}${field('哪件事让你觉得，这个词很像自己？','example',state.example,'例如：我有耐心，因为我反复修改作品，直到完成。')}${photoInput()}${submit('保存我的特点卡')}</form>`);}
if(id==='emotion'){showModal('夏日情绪 / 情绪站',`<h2 class="modal-title">此刻，我的感受是</h2>${note('回想你抽到的校园情境，记下当时的感受。也可以从今天的一件小事开始。')}<form id="emotion-form"><div class="chips" data-choice="single">${moods.map(([symbol,name])=>`<button class="chip mood-chip" type="button" data-value="${name}" aria-pressed="${state.emotion===name}"><span class="mood-symbol">${symbol}</span>${name}</button>`).join('')}</div>${field('也可以用自己的词描述','customMood',moods.some(x=>x[1]===state.emotion)?'':state.emotion,'如：有一点复杂','input')}${field('发生了什么？为什么有这样的感受？','why',state.emotionWhy,'只需写下你愿意记录的一小段。')}${photoInput()}${submit('保存我的情绪卡')}</form>`);}
if(id==='challenge'){showModal('夏日尝试 / 挑战站',`<h2 class="modal-title">试过以后，我发现</h2>${note('从小球过河、夹弹珠或叠杯子中选一项，记录尝试前后的想法。也可以补充自己的其他尝试。')}<form id="challenge-form"><div class="draw-box"><span class="draw-badge">TRY SOMETHING NEW</span><p id="draw-result">还没想好？给自己一个小小的随机灵感。</p><button type="button" class="outline-button" id="draw-challenge">✦ 抽取一张挑战卡</button><small>可以换卡；真实尝试后再记录收获。</small></div><label class="field"><span>这一次，我尝试了</span><select name="challenge"><option value="">请选择一项</option>${challengeOptions.map(x=>`<option ${x===state.challenge?'selected':''}>${x}</option>`).join('')}<option value="other" ${state.challenge&&!challengeOptions.includes(state.challenge)?'selected':''}>我的其他尝试</option></select></label>${field('补充自己的尝试（选填）','customChallenge',challengeOptions.includes(state.challenge)?'':state.challenge,'如：在小组讨论中提出一个想法','input')}${field('尝试前，我有怎样的担心？','before',state.before,'我原来担心……')}${field('实际发生了什么？我发现自己……','after',state.after,'尝试以后，我发现……')}${photoInput()}${submit('保存我的尝试卡')}</form>`);}
if(id==='future'){showModal('夏日尝试 / 未来站',`<h2 class="modal-title">想去的方向，慢慢清晰</h2>${note('未来站是现场活动的最后一站。回看你写下的心愿，选一个小目标，记录愿意迈出的第一步。')}${state.traits.length?`<div class="previous-note">我的特点：${safe(state.traits.join('、'))}<br>我的尝试：${safe(state.after||'还可以继续补充')}</div>`:''}<form id="future-form">${field('近期，我想做到什么？','goal',state.goal,'选择自己愿意做、对自己有意义的事。')}${field('第一步，我准备何时、在哪里做什么？','firststep',state.firststep,'如：下次小组讨论前，先写下一个想法。')}${photoInput()}${submit('保存我的目标卡')}</form>`);}
if(id==='autumn'){const a=state.autumn;showModal('秋日拾光 / 深入回顾',`<h2 class="modal-title">原来，我还有这一面</h2>${note('回看同一条经历，比较预期与实际，让线下发现更具体。')}${state.example||state.after?`<div class="previous-note">线下特点：${safe(state.example||'尚未记录')}<br>尝试发现：${safe(state.after||'尚未记录')}</div>`:'<div class="previous-note">还没有线下记录？你也可以先写一条自己的真实经历，之后再回到四站补充。</div>'}<form id="autumn-form"><label class="field"><span>我想回看的江大生活情境</span><select name="context">${['学习与创作','小组合作','独处与休息','其他生活经历'].map(x=>`<option ${a.context===x?'selected':''}>${x}</option>`).join('')}</select></label>${field('我原来以为……','expected',a.expected,'关于自己，我曾有这样的判断……')}${field('实际发生的是……','actual',a.actual,'具体发生了什么？与原来的想法有何不同？')}${field('现在，我对自己有什么新认识？','discovery',a.discovery,'同一个特点，在不同情境中会怎样表现？')}${field('什么方法对我有帮助？','method',a.method,'如：先准备提纲，再开始表达。')}${field('接下来，我愿意试的一小步（选填）','action',a.action,'把适合自己的方法，放进一次生活小行动。','input')}<label class="action-check"><input type="checkbox" name="actionDone" ${a.actionDone?'checked':''}>我已经试过这一步</label>${submit('保存我的收获叶片')}</form>`);}
if(id==='winter'){const w=state.winter;showModal('冬日听己 / 理解需要',`<h2 class="modal-title">给自己的温柔回应</h2>${note('从感受往里走一点，理解自己的期待和需要。随时可以停下，也可以之后再写。')}${state.emotionWhy||state.goal?`<div class="previous-note">线下感受：${safe(state.emotion)} ${safe(state.emotionWhy)}<br>我的目标：${safe(state.goal||'尚未记录')}</div>`:''}<form id="winter-form">${field('发生了什么？','event',w.event,'选择一件在意的小事。')}${field('当时，我怎么想？','thought',w.thought,'我心里冒出了什么想法？')}${field('我真正重视的是什么？','care',w.care,'是被理解、认真完成，还是其他期待？')}${field('现在的我，需要什么？','need',w.need,'如：一点准备时间、休息，或一次认真倾听。')}${field('我愿意怎样回应自己？','response',w.response,'可以休息、表达、准备、求助，也可以先停一停。')}<label class="field"><span>回看目标，我想</span><select name="goalStatus">${['暂不选择','继续','拆小一步','调整','暂时放下'].map(x=>`<option ${w.goalStatus===x?'selected':''}>${x}</option>`).join('')}</select></label>${field('下一步（选填）','next',w.next,'我准备这样调整……','input')}${submit('保存给自己的关怀卡')}</form>`);}
if(id==='review'){const r=state.review;showModal('阶段回顾 / 我的成长地图',`<h2 class="modal-title">这一次，我重新认识了自己</h2>${note('成长不必很大，写下一点具体的变化就好。')}<form id="review-form">${field('我原来觉得……','before',r.before,'曾经，我这样理解自己。')}${field('现在，我发现……','now',r.now,'经历里出现了哪些新的认识？')}${field('接下来，我想……','next',r.next,'我愿意继续尝试什么？')}${submit('留在我的地图上')}</form>`);}
if(['traits','emotion','challenge','future'].includes(id)){const previous=await photoGet('card-'+id);if(previous&&activeModule===id&&modal.open&&$('#card-photo-preview')){$('#card-photo-preview').src=previous;$('#card-photo-preview').hidden=false;}}
}
function guide(){activeModule='guide';showModal('活动介绍 / 参与指南',`<h2 class="modal-title">从英才广场出发</h2>${note('江汉大学·蕙心小屋邀请在校学生自愿参与。活动日期与开放时段以正式通知为准。')}<table class="guide-table"><tr><th>线下</th><td>5月25日 14:00—17:00<br>16:00停止新入场，每人约45—50分钟</td></tr><tr><th>地点</th><td>江汉大学北区 · 图书馆前英才广场</td></tr><tr><th>线上</th><td>5月25日至31日<br>秋冬为探索情境，无需等待真实季节</td></tr></table><ol class="guide-list"><li>在入口旁的蕙心小屋签到、领取成长护照，再到特点站。小屋也可供休息。</li><li>情绪站、挑战站均体验，可调换先后。</li><li>最后到未来站写下心愿，在该站完成体验。</li><li>活动结束后，可在 H5 继续秋日回顾与冬日探索。</li><li>校园拍照分享自愿参加，错峰前往。</li></ol><p class="form-note">可跳题、更换挑战、休息或退出。遇雨转已确认室内场地，不适宜天气暂停户外漫游。</p><button class="primary modal-action" id="guide-start">去春夏四站 <span>↗</span></button>`);}
async function openSpot(id){activeModule='spot-'+id;pendingPhoto=null;const s=spots.find(x=>x.id===id),prev=state.checkins[id];showModal('江大校园漫游 / '+s.type,`<h2 class="modal-title">${s.name}</h2>${note(s.question)}<p class="form-note">${s.hint} 点位为策划候选，请以现场开放信息为准。</p><form id="spot-form" data-spot-id="${id}"><div class="winter-photo-actions"><label class="photo-input">拍摄校园风景<input type="file" data-winter-photo accept="image/*" capture="environment"></label><label class="photo-input">从相册选照片<input type="file" data-winter-photo accept="image/*"></label></div><div class="spot-photo-frame"><img src="assets/jh-un-frame.webp" alt="校园打卡框"><img class="photo-preview" id="card-photo-preview" alt="所选校园风景照片" hidden></div>${field('在这里，我发现……','caption',prev?.caption||'','把观察与自己的感受连起来。')}<p class="form-note">照片仅保存在当前设备。无需定位，不强制露脸，合影先取得同意。</p><button type="submit" class="primary modal-action">保存打卡与发现 <span>✓</span></button>${prev?'<button type="button" class="outline-button" id="spot-poster" style="margin-top:14px">用这张照片合成海报 ↗</button>':''}</form>`);const img=await photoGet('spot-'+id);if(img&&activeModule==='spot-'+id&&$('#card-photo-preview')){$('#card-photo-preview').src=img;$('#card-photo-preview').hidden=false;}$('#spot-poster')?.addEventListener('click',()=>openPoster(id));}
function getValues(form){const out={};for(const [k,v]of new FormData(form).entries())if(typeof v==='string')out[k]=v.trim();return out;}
body.addEventListener('click',e=>{const chip=e.target.closest('.chip');if(chip){const group=chip.closest('[data-choice]');const pressed=chip.getAttribute('aria-pressed')==='true';if(group.dataset.choice==='single')$$('.chip',group).forEach(x=>x.setAttribute('aria-pressed','false'));chip.setAttribute('aria-pressed',String(!pressed));}});
body.addEventListener('change',async e=>{if(e.target.matches('input[name=photo],input[data-winter-photo]')){try{pendingPhoto=await readPhoto(e.target.files[0]);$('#card-photo-preview').src=pendingPhoto;$('#card-photo-preview').hidden=false;}catch(err){toast(err.message);e.target.value='';}}});
body.addEventListener('submit',async e=>{e.preventDefault();const form=e.target;const v=getValues(form);let key='',message='已保存，下次可以继续';if(form.id==='traits-form'){const chosen=$$('.chip[aria-pressed=true]',form).map(x=>x.dataset.value);const custom=v.customTrait.split(/[、,，]/).map(x=>x.trim()).filter(Boolean);if(chosen.length+custom.length===0||!v.example)return toast('选一个特点，并补充一件具体小事');state.traits=[...new Set([...chosen,...custom])].slice(0,8);state.example=v.example;key='traits';message='特点卡已保存，收下一枚春日拼块';}
if(form.id==='emotion-form'){const emotion=v.customMood||$('.chip[aria-pressed=true]',form)?.dataset.value;if(!emotion||!v.why)return toast('选择一种感受，并补充发生的小事');state.emotion=emotion;state.emotionWhy=v.why;key='emotion';message='情绪卡已保存，每种感受都值得被听见';}
if(form.id==='challenge-form'){const challenge=v.customChallenge||(v.challenge==='other'?'':v.challenge);if(!challenge||!v.after)return toast('写下尝试的任务和尝试后的发现');Object.assign(state,{challenge,before:v.before,after:v.after});key='challenge';message='尝试卡已保存，一小步也值得记住';}
if(form.id==='future-form'){if(!v.goal||!v.firststep)return toast('写下近期目标和一个具体的第一步');Object.assign(state,{goal:v.goal,firststep:v.firststep});key='future';message='目标卡已保存，你可以随时调整方向';}
if(form.id==='autumn-form'){if(!v.discovery)return toast('留下一句对自己的新认识吧');state.autumn={...v,actionDone:$('[name=actionDone]',form).checked};message='收获叶片已放入秋季地图';}
if(form.id==='winter-form'){if(!v.need||!v.response)return toast('写下此刻的需要和给自己的回应');state.winter=v;message='关怀卡已放入冬季地图';}
if(form.id==='review-form'){if(!v.now)return toast('留下一句现在的新发现吧');state.review=v;message='阶段回顾已留在地图上';}
if(form.id==='spot-form'){const id=form.dataset.spotId;if(!v.caption)return toast('留下一句自己的发现吧');let photo=pendingPhoto||await photoGet('spot-'+id);if(!photo)return toast('先选一张照片，再留下发现');try{await photoPut('spot-'+id,photo);}catch{return toast('当前浏览器无法保存图片，请换一个浏览器重试');}state.checkins[id]={caption:v.caption,date:today()};persist();toast('冬日打卡已保存，可以制作明信片');return openPoster(id);}
if(form.id==='name-form'){state.nickname=v.nickname;persist();closeModal();return toast('地图已写上你的名字');}
if(key&&pendingPhoto){try{await photoPut('card-'+key,pendingPhoto);}catch{toast('文字已保存，图片未能保存到当前浏览器');}}persist();closeModal();toast(message);});
document.addEventListener('click',e=>{const a=e.target.closest('[data-open]');if(a)openModule(a.dataset.open);const sp=e.target.closest('[data-spot]');if(sp)openSpot(sp.dataset.spot);const st=e.target.closest('[data-sticker]');if(st&&!st.disabled){if(state.stickers.length>=16)return toast('地图最多摆放 16 枚贴纸，可以先移除一枚。');state.stickers.push({symbol:Number(st.dataset.sticker),x:Math.round(10+Math.random()*65),y:Math.round(5+Math.random()*65),rotation:Math.round(Math.random()*24-12)});persist();if(st.closest('#ip-sticker-palette'))toast('表情已贴到地图');}if(e.target.id==='guide-start'){closeModal();$('#stations').scrollIntoView({behavior:'smooth'});}});
$('#begin').onclick=()=>$('#stations').scrollIntoView({behavior:'smooth'});$('#show-guide').onclick=guide;$('#close-modal').onclick=closeModal;modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});modal.addEventListener('cancel',()=>{pendingPhoto=null;});$('#set-name').onclick=()=>showModal('我的地图 / 昵称',`<h2 class="modal-title">这张地图，属于你</h2><form id="name-form">${field('想怎么称呼自己？','nickname',state.nickname,'可以使用昵称，无需真实姓名','input')}${submit('写在地图上')}</form>`);
let drag=null;$('#stickers').addEventListener('pointerdown',e=>{const t=e.target.closest('[data-drag]');if(!t)return;e.preventDefault();selectedSticker=Number(t.dataset.drag);const p=t.parentElement.getBoundingClientRect();drag={i:selectedSticker,startX:e.clientX,startY:e.clientY,x:state.stickers[selectedSticker].x,y:state.stickers[selectedSticker].y,w:p.width,h:p.height};t.setPointerCapture(e.pointerId);$$('.draggable.selected').forEach(el=>el.classList.remove('selected'));t.classList.add('selected');t.focus({preventScroll:true});$('#remove-sticker').hidden=false;});$('#stickers').addEventListener('pointermove',e=>{if(!drag)return;const s=state.stickers[drag.i];s.x=Math.max(0,Math.min(88,drag.x+(e.clientX-drag.startX)/drag.w*100));s.y=Math.max(0,Math.min(88,drag.y+(e.clientY-drag.startY)/drag.h*100));const el=$(`[data-drag="${drag.i}"]`);el.style.left=s.x+'%';el.style.top=s.y+'%';});$('#stickers').addEventListener('pointerup',()=>{if(drag){drag=null;persist();}});$('#stickers').addEventListener('pointercancel',()=>{drag=null;persist();});$('#stickers').addEventListener('keydown',e=>{const el=e.target.closest('[data-drag]');if(!el)return;selectedSticker=Number(el.dataset.drag);const s=state.stickers[selectedSticker];if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeSticker();}else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')s.x=Math.max(0,s.x-2);if(e.key==='ArrowRight')s.x=Math.min(88,s.x+2);if(e.key==='ArrowUp')s.y=Math.max(0,s.y-2);if(e.key==='ArrowDown')s.y=Math.min(88,s.y+2);persist();$(`[data-drag="${selectedSticker}"]`)?.focus();}});function removeSticker(){if(selectedSticker===null)return;state.stickers.splice(selectedSticker,1);selectedSticker=null;persist();}$('#remove-sticker').onclick=removeSticker;
function wrapText(ctx,t,x,y,maxWidth,lineHeight,maxLines=6){let line='',n=0;for(const ch of String(t||'')){if(ch==='\n'||ctx.measureText(line+ch).width>maxWidth){ctx.fillText(line,x,y+n*lineHeight);line=ch==='\n'?'':ch;n++;if(n>=maxLines){ctx.fillText('…',x+maxWidth-20,y+(maxLines-1)*lineHeight);return y+maxLines*lineHeight;}}else line+=ch;}if(n<maxLines)ctx.fillText(line,x,y+n*lineHeight);return y+(n+1)*lineHeight;}
function roundRect(ctx,x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();}
async function canvasBlob(canvas){return new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(new Error('图片导出失败')),'image/png'));}
function downloadBlob(blob,name){const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),10000);}
$('#export-map').onclick=async()=>{const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=1300;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff8e7';ctx.fillRect(0,0,1000,1300);ctx.fillStyle='#24565a';ctx.font='28px sans-serif';ctx.fillText('蕙心探己 · 成长地图计划',70,90);ctx.font='bold 49px serif';wrapText(ctx,state.nickname?`${state.nickname}的四季成长地图`:'我的四季成长地图',70,180,860,63,2);ctx.font='24px sans-serif';ctx.fillText('发现多面的我，绘出自己的路。',70,280);const tiles=[['春日发现',state.traits.length?state.traits.join('、')+'\n'+state.example:'我的特点，正在被慢慢发现。','#dce8c7'],['夏日尝试',state.after||'我愿意迈出的一小步。','#f8e0a6'],['秋日拾光',state.autumn.discovery||'我的新认识，正在生长。','#f1cfb2'],['冬日听己',state.winter.need||'我的需要，值得被听见。','#dce9ec']];tiles.forEach(([title,t,color],i)=>{const x=i%2?520:60,y=i<2?340:670;roundRect(ctx,x,y,420,290,35,color);ctx.fillStyle='#24565a';ctx.font='bold 30px serif';ctx.fillText(title,x+25,y+50);ctx.font='23px sans-serif';wrapText(ctx,t,x+25,y+100,370,37,5);});await drawMapStickers(ctx,{x:60,y:320,width:900,height:700,size:56});ctx.fillStyle='#24565a';ctx.font='24px serif';wrapText(ctx,state.review.now?`现在，我发现：${state.review.now}`:'不必长成一样的模样。',70,1040,860,38,3);ctx.font='21px sans-serif';ctx.fillText('江汉大学 · 蕙心小屋',70,1210);ctx.font='18px sans-serif';ctx.fillText(today(),800,1210);try{downloadBlob(await canvasBlob(canvas),'我的四季成长地图.png');toast('地图已生成，请查看下载或保存图片');}catch(e){toast(e.message);}};
async function loadImage(src){return new Promise((res,rej)=>{const img=new Image();img.onload=()=>res(img);img.onerror=()=>rej(new Error('无法载入照片'));img.src=src;});}
async function drawMapStickers(ctx, area) {
  const placed = state.stickers.slice();
  if (!placed.length) return;
  const sheet = placed.some(sticker => ipStickers[sticker.symbol - symbols.length])
    ? await loadImage(stickerSheet.src).catch(() => null)
    : null;
  const half = area.size / 2;
  for (const sticker of placed) {
    const expression = ipStickers[sticker.symbol - symbols.length];
    ctx.save();
    ctx.translate(area.x + sticker.x / 100 * area.width + half, area.y + sticker.y / 100 * area.height + half);
    ctx.rotate((sticker.rotation || 0) * Math.PI / 180);
    if (expression && sheet) {
      ctx.beginPath();
      ctx.roundRect(-half, -half, area.size, area.size, area.size * .22);
      ctx.clip();
      ctx.drawImage(sheet, expression.x, expression.y, stickerSheet.tile, stickerSheet.tile,
        -half, -half, area.size, area.size);
    } else if (symbols[sticker.symbol]) {
      ctx.font = area.size * .9 + 'px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = stickerColors[sticker.symbol % stickerColors.length];
      ctx.fillText(symbols[sticker.symbol], 0, 0);
    }
    ctx.restore();
  }
}

async function openPoster(spotId){activeModule='poster';const available=spots.filter(s=>state.checkins[s.id]);const chosen=spotId||available[0]?.id||'library';currentPoster={spot:chosen,image:null,zoom:1,x:50,y:50,theme:'blue',frame:null};const poster=currentPoster;showModal('冬日校园 / 明信片',`<h2 class="modal-title">把江大的冬天寄给自己</h2>${note('选择自己的照片与一句发现，预览后再保存。私人情绪和目标不会自动进入海报。')}<label class="field"><span>打卡点位</span><select id="poster-spot">${spots.map(s=>`<option value="${s.id}" ${s.id===chosen?'selected':''}>${s.name}${state.checkins[s.id]?' · 已记录':''}</option>`).join('')}</select></label><label class="photo-input">${available.length?'使用已保存的打卡照片，或重新选择':'选择一张照片，开始合成'}<input type="file" id="poster-upload" accept="image/*"></label><label class="photo-input">现在拍一张<input type="file" id="poster-camera" accept="image/*" capture="environment"></label><label class="field"><span>明信片里的一句发现</span><input id="poster-caption" type="text" maxlength="80" value="${safe(state.checkins[chosen]?.caption||'')}" placeholder="例如：慢下来以后，我更能听见自己。"></label>${state.garden?.harvest?'<button class="outline-button" type="button" id="poster-harvest">用我的秋日收获做配文</button>':''}<label class="field"><span>明信片留言区配色</span><select id="poster-theme"><option value="pink">米粉 · 温柔时刻</option><option value="blue" selected>浅蓝 · 冬日校园</option><option value="mint">薄荷 · 新的发现</option></select></label><div class="range-row"><label for="poster-zoom">照片缩放</label><input id="poster-zoom" type="range" min="1" max="2.5" value="1" step=".05"></div><div class="range-row"><label for="poster-x">左右位置</label><input id="poster-x" type="range" min="0" max="100" value="50"></div><div class="range-row"><label for="poster-y">上下位置</label><input id="poster-y" type="range" min="0" max="100" value="50"></div><div class="canvas-wrap"><canvas id="poster-canvas" width="1102" height="1650" aria-label="带校园打卡框的明信片预览"></canvas></div><span id="poster-status" class="poster-ready">请选择照片后保存</span><div class="download-actions"><button class="primary" id="save-poster" disabled>保存明信片 ↓</button><button class="outline-button" id="share-poster" disabled>系统分享 ↗</button></div><p class="privacy-line">选择照片不等于上传或正式核验。海报在当前设备生成，保存后可自主分享至微信。</p>`);
const setPhoto=async(src)=>{const image=src?await loadImage(src):null;if(currentPoster===poster){poster.image=image;drawPoster();}};$('#poster-spot').onchange=async e=>{currentPoster.spot=e.target.value;$('#poster-caption').value=state.checkins[currentPoster.spot]?.caption||'';await setPhoto(await photoGet('spot-'+currentPoster.spot));};$('#poster-camera').onchange=$('#poster-upload').onchange=async e=>{try{await setPhoto(await readPhoto(e.target.files[0]));toast('照片已放入海报，可调整位置');}catch(err){toast(err.message);}};$('#poster-caption').oninput=drawPoster;const harvestButton=$('#poster-harvest');if(harvestButton)harvestButton.onclick=()=>{$('#poster-caption').value=state.garden.harvest.slice(0,80);drawPoster();};$('#poster-theme').onchange=e=>{currentPoster.theme=e.target.value;drawPoster();};for(const k of ['zoom','x','y'])$('#poster-'+k).oninput=e=>{currentPoster[k]=Number(e.target.value);drawPoster();};$('#save-poster').onclick=async()=>{try{downloadBlob(await canvasBlob($('#poster-canvas')),'江大冬日·校园明信片.png');toast('海报已生成，请查看下载或保存图片');}catch(e){toast(e.message);}};$('#share-poster').onclick=async()=>{try{const file=new File([await canvasBlob($('#poster-canvas'))],'江大冬日·校园明信片.png',{type:'image/png'});if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'蕙心探己·我的校园发现'});}else{downloadBlob(file,file.name);toast('当前浏览器不支持系统分享，已改为保存海报');}}catch(e){if(e.name!=='AbortError')toast('分享未完成，可以先保存海报');}};const priorPhoto=photoGet('spot-'+chosen);try{poster.frame=await loadImage('assets/jh-un-frame.webp');}catch{toast('校园打卡框加载失败，请重新打开预览');}if(currentPoster===poster&&!poster.image&&poster.spot===chosen)await setPhoto(await priorPhoto);else drawPoster();}
function drawPoster() {
  const canvas = $('#poster-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const {width, height} = canvas;
  const {frame, image, zoom, x, y, theme, spot} = currentPoster;
  const tint = {pink:'#fbe7ec',blue:'#e7f5fa',mint:'#e7f4e9'}[theme];
  ctx.fillStyle = '#fefefe';
  ctx.fillRect(0,0,width,height);
  if (frame) ctx.drawImage(frame,0,0,width,1428);
  const windowX = 307, windowY = 373, windowWidth = 483, windowHeight = 691;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(windowX,windowY,windowWidth,windowHeight,68);
  ctx.clip();
  ctx.fillStyle = '#e7f5fa';
  ctx.fillRect(windowX,windowY,windowWidth,windowHeight);
  if (image) {
    const scale = Math.max(windowWidth/image.width,windowHeight/image.height)*zoom;
    const imageWidth = image.width*scale, imageHeight = image.height*scale;
    ctx.drawImage(image,windowX+(windowWidth-imageWidth)*x/100,windowY+(windowHeight-imageHeight)*y/100,imageWidth,imageHeight);
  } else {
    ctx.fillStyle = '#24565a';
    ctx.font = '30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('把一张校园照片放进来',548,727);
  }
  ctx.restore();
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.roundRect(27,1431,1048,194,25);
  ctx.fill();
  ctx.fillStyle = '#24565a';
  ctx.font = '24px sans-serif';
  ctx.fillText(spots.find(s=>s.id===spot).name,64,1478);
  ctx.textAlign = 'right';
  ctx.fillText(today(),1030,1478);
  ctx.textAlign = 'left';
  ctx.font = 'bold 32px serif';
  wrapText(ctx,$('#poster-caption').value||'在熟悉的校园里，遇见新的自己。',64,1530,966,42,3);
  const ready = Boolean(frame && image);
  $('#save-poster').disabled = !ready;
  $('#share-poster').disabled = !ready;
  $('#poster-status').textContent = !frame ? '正在读取校园打卡框' : ready ? '照片已入框，可调整位置或保存' : '选择一张照片，预览装框效果';
}
$('#open-poster').onclick=()=>openPoster();
function privacy(){activeModule='privacy';showModal('关于记录 / 自主与隐私',`<h2 class="modal-title">这里的记录，属于你</h2><ul class="guide-list"><li>文字保存在当前浏览器，照片保存在当前设备的浏览器数据库，不上传服务器。</li><li>清理浏览器数据、更换设备或使用无痕模式，可能无法找回记录。建议先保存地图或导出文字。</li><li>可跳过问题、关闭页面，之后继续。照片不要求露脸。</li><li>只有你主动保存或调用系统分享时，才会导出图片。私人经历不会自动放入校园海报。</li><li>本页为毕设体验版，不提供正式预约、定位核验或心理诊断。正式活动安排以校方通知为准。</li></ul><button class="outline-button" id="export-records">导出我的文字记录 ↓</button><button class="text-button danger" id="ask-delete" style="margin-top:25px">清除当前设备上的活动记录</button><p class="form-note">${persistence?'当前浏览器支持本地文字保存。':'当前浏览器不支持保存，请及时导出。'}</p>`);$('#export-records').onclick=()=>{downloadBlob(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),'我的成长记录.json');toast('文字记录已导出，不含照片');};$('#ask-delete').onclick=()=>{showModal('确认清除 / 当前设备',`<h2 class="modal-title">确定清除所有记录吗？</h2>${note('这会清除当前浏览器里的文字、照片与拼块。已导出到手机的文件不受影响。你也可以先返回导出记录。')}<button class="outline-button" id="cancel-delete">返回，暂不清除</button><button class="primary modal-action" id="confirm-delete">确认清除当前设备记录</button>`);$('#cancel-delete').onclick=privacy;$('#confirm-delete').onclick=async()=>{state=structuredClone(initial);try{localStorage.removeItem(KEY);}catch{}await photoClear();render();closeModal();toast('当前设备的活动记录已清除');};};}
$('#settings').onclick=privacy;$('#privacy').onclick=privacy;
const observer=new IntersectionObserver(entries=>{for(const ent of entries)if(ent.isIntersecting){const id=ent.target.id;$$('.bottom-nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+id));}},{rootMargin:'-5% 0px -65% 0px',threshold:0});['home','stations','deeper','growth','campus'].forEach(id=>observer.observe($('#'+id)));
render();
