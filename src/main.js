import * as THREE from 'three';
import { BirthdayWorld } from './world.js';
import { StoryEngine } from './story.js';

const $ = (id) => document.getElementById(id);
const all = (selector) => [...document.querySelectorAll(selector)];
const modalIds = ['welcome-modal','dialogue-modal','phone-modal','audio-modal','journal-modal','puzzle-modal','cake-modal','clock-modal','birthday-modal','documents-modal','selfie-modal','ending-modal'];
const links = {
  ansel: 'https://www.facebook.com/share/1CsMTcNrRY/',
  vy: 'https://www.facebook.com/share/1A3ToQhABy/',
  spotify: 'https://open.spotify.com/playlist/2tqZa525vuf2lcHoln8e8n?si=s5LoETnEQrmf2zsBbekAxQ&utm_source=copy-link&pi=orBcJAkiQhq99&sci=spotify%3Acard-config%3A3BJVNuYN8ZNszZlkZ5Yt9e'
};
const scenes = [
  {name:'Phòng mở đầu',subtitle:'Có những điều nhỏ bé đang chờ được tìm thấy.',objective:'Mở tủ quần áo và tìm chiếc ruy-băng nhỏ.',chapter:'CHAPTER 01'},
  {name:'Phòng lưu giữ kỷ niệm',subtitle:'Một tấm ảnh cũ có thể kể nhiều hơn một câu chuyện.',objective:'Tìm và chạm vào tấm Polaroid.',chapter:'CHAPTER 02'},
  {name:'Phòng sinh hoạt',subtitle:'Những cuộc trò chuyện đôi khi bắt đầu từ một tiếng chuông.',objective:'Mở điện thoại và ghé thăm một ứng dụng.',chapter:'CHAPTER 03'},
  {name:'Phòng bí mật',subtitle:'Có một lời nhắn được giấu sau ba ngôi sao.',objective:'Tìm ghi chú và mở chiếc hộp bí mật.',chapter:'CHAPTER 04'},
  {name:'Phòng sinh nhật',subtitle:'Mọi điều bất ngờ đều dẫn đến khoảnh khắc này.',objective:'Thổi nến và mở hai tờ giấy kỷ niệm.',chapter:'CHAPTER 05'},
  {name:'Ngoài sân',subtitle:'Có một chuyến đi nhỏ đang chờ phía trước.',objective:'Hãy tận hưởng đoạn kết.',chapter:'EPILOGUE'}
];
const tasks = [
  {opened:false,ribbon:false},
  {photo:false},
  {phone:false,link:false},
  {note:false,puzzle:false},
  {candles:false,papers:false}
];
let currentScene=0,gameStarted=false,storyComplete=false,storyResult=null,activeSlot=0,slots=[null,null],placementMode=false,gridHelper=null,toastTimer=0,elapsed=0,lastFrame=performance.now(),physicsWorld=null,RAPIER=null,roomFixedBody=null,storyEngine=null,realDate=new Date(),clockPicked=false,endingShown=false,micStream=null,micTimer=0;
const birthdayAudio=$('birthday-audio');

function showModal(id){modalIds.forEach(mid=>$(mid)?.classList.toggle('show',mid===id));}
function closeModal(id){$(id)?.classList.remove('show');}
function anyModal(){return modalIds.some(id=>$(id)?.classList.contains('show')) && !['welcome-modal'].includes(modalIds.find(id=>$(id)?.classList.contains('show'))||'');}
function toast(message){if(!message)return;const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300);}
function setObjective(text){$('objective-text').textContent=text;}
function updateDate(){realDate=new Date();$('real-date').textContent=new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'short',year:'numeric'}).format(realDate);$('real-weekday').textContent=new Intl.DateTimeFormat('vi-VN',{weekday:'long'}).format(realDate);$('world-clock').textContent=new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',hour12:false}).format(realDate);$('phone-time').textContent=new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',hour12:false}).format(realDate);$('phone-date').textContent=new Intl.DateTimeFormat('vi-VN',{weekday:'long',day:'2-digit',month:'long'}).format(realDate).toLocaleUpperCase('vi-VN');}
updateDate();setInterval(updateDate,10000);

const world=new BirthdayWorld($('scene-host'),handleWorldEvent,toast);

async function initPhysics(){
  try{
    const mod=await import('@dimforge/rapier3d-compat');RAPIER=mod.default||mod;await RAPIER.init();
    physicsWorld=new RAPIER.World({x:0,y:-9.81,z:0});physicsWorld.timestep=1/60;createRoomColliders();
    $('objective-text').textContent=scenes[currentScene].objective;
    toast('Vật lý thời gian thực đã sẵn sàng.');
  }catch(error){console.error('Rapier initialization failed:',error);toast('Không tải được mô-đun vật lý. Hãy kiểm tra kết nối Internet.');}
}
function createRoomColliders(){
  if(!physicsWorld||!RAPIER)return;
  if(roomFixedBody){try{physicsWorld.removeRigidBody(roomFixedBody)}catch{}}
  roomFixedBody=physicsWorld.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const add=(shape,x,y,z,friction=.85)=>physicsWorld.createCollider(shape.setTranslation(x,y,z).setFriction(friction),roomFixedBody);
  if(currentScene===5){add(RAPIER.ColliderDesc.cuboid(25,.12,25),0,-.12,0);return;}
  add(RAPIER.ColliderDesc.cuboid(7,.12,7),0,-.12,0);
  for(const [x,z,hx,hz] of [[0,-7,7,.12],[0,7,7,.12],[-7,0,.12,7],[7,0,.12,7]])add(RAPIER.ColliderDesc.cuboid(hx,2.2,hz),x,2.2,z);
  // Approximate static collision hulls for the large furniture pieces in this room.
  if(currentScene===0){
    add(RAPIER.ColliderDesc.cuboid(1.62,.52,2.15),3.5,.52,-4.35);
    add(RAPIER.ColliderDesc.cuboid(1.02,1.45,.58),-4.5,1.45,-3.65);
    add(RAPIER.ColliderDesc.cuboid(1.3,.68,.62),4.35,.68,.5);
    add(RAPIER.ColliderDesc.cuboid(.88,1.3,.32),-4.8,1.3,2.15);
  }
  if(currentScene===1){add(RAPIER.ColliderDesc.cuboid(1.72,.7,.65),-.9,.7,-3.1);add(RAPIER.ColliderDesc.cuboid(.88,1.3,.32),-4.8,1.3,2.15);}
  if(currentScene===2){add(RAPIER.ColliderDesc.cuboid(1.72,.7,.65),-2.2,.7,-2.9);add(RAPIER.ColliderDesc.cylinder(.5,1.05),1.2,.4,1.6);add(RAPIER.ColliderDesc.cuboid(1.3,.68,.62),4.35,.68,.5);add(RAPIER.ColliderDesc.cuboid(.88,1.3,.32),-4.8,1.3,2.15);}
  if(currentScene===3){add(RAPIER.ColliderDesc.cuboid(1.3,.68,.62),4.35,.68,.5);add(RAPIER.ColliderDesc.cuboid(.88,1.3,.32),-4.8,1.3,2.15);add(RAPIER.ColliderDesc.cuboid(1.2,.7,.6),-1.2,.7,-2.6);}
  if(currentScene===4)add(RAPIER.ColliderDesc.cylinder(.5,1.5),0,.55,-2.65);
}
function clearRoomPhysics(){if(!physicsWorld)return;for(const prop of world.props){if(prop.userData.rb){try{physicsWorld.removeRigidBody(prop.userData.rb)}catch{}prop.userData.rb=null;}}}
initPhysics();

function renderSceneUI(){const scene=scenes[currentScene];$('scene-kicker').textContent=scene.chapter;$('scene-name').textContent=scene.name;$('scene-subtitle').textContent=scene.subtitle;setObjective(scene.objective);$('objective-panel').style.display=currentScene===5?'none':'flex';$('bottom-hud').style.display=currentScene===5?'none':'grid';$('reticle').style.display=currentScene===5?'none':'block';$('interact-panel').hidden=true;}
function sceneComplete(index){if(index===0)return tasks[0].opened&&tasks[0].ribbon;if(index===1)return tasks[1].photo;if(index===2)return tasks[2].phone&&tasks[2].link;if(index===3)return tasks[3].note&&tasks[3].puzzle;if(index===4)return tasks[4].candles&&tasks[4].papers;return false;}
function refreshObjective(){if(currentScene===0){setObjective(tasks[0].opened?(tasks[0].ribbon?'Đã tìm thấy ruy-băng. Hãy đến cánh cửa.':'Tủ đã mở. Nhìn vào chiếc ruy-băng bên trong.'):'Mở tủ quần áo và tìm chiếc ruy-băng nhỏ.');}
  if(currentScene===1)setObjective(tasks[1].photo?'Đã tìm thấy kỷ niệm. Cánh cửa đã sẵn sàng.':'Tìm và chạm vào tấm Polaroid.');
  if(currentScene===2)setObjective(tasks[2].link?'Điện thoại đã được sử dụng. Cánh cửa đã sẵn sàng.':tasks[2].phone?'Chọn một ứng dụng trong điện thoại.':'Mở điện thoại và ghé thăm một ứng dụng.');
  if(currentScene===3)setObjective(tasks[3].puzzle?'Chiếc hộp đã mở. Cánh cửa tiếp theo đang chờ.':tasks[3].note?'Đã có ghi chú. Hãy giải câu đố ba ngôi sao.':'Tìm mảnh giấy có ký hiệu.');
  if(currentScene===4)setObjective(tasks[4].candles&&tasks[4].papers?'Mọi điều đã sẵn sàng. Cánh cửa cuối đang mở.':tasks[4].candles?'Mở hai tờ giấy kỷ niệm.':tasks[4].papers?'Ước một điều và thổi tắt nến.':'Thắp nến, ước một điều rồi thổi nến.');
}
function nextScene(){if(currentScene>=4)return;const next=currentScene+1;clearRoomPhysics();currentScene=next;world.buildRoom(next);createRoomColliders();renderSceneUI();refreshObjective();toast(`Cánh cửa mở ra. ${scenes[next].name} đang chờ bạn.`);}
function enterEnding(){clearRoomPhysics();slots.forEach(root=>{if(root)world.camera.remove(root);});slots=[null,null];refreshSlots();currentScene=5;world.buildRoom(5);createRoomColliders();renderSceneUI();world.cutscene.started=true;world.cutscene.phase=0;world.cutscene.time=0;endingShown=false;}
function startStory(){storyEngine=new StoryEngine(window.storyGraph,{render:renderStory,complete:completeStory});storyEngine.start();showModal('dialogue-modal');}
function renderStory({stage,node,choices,selection}){
  $('dialogue-stage').textContent=stage===1?'TIN NHẮN MỚI':stage===2?'CÂU CHUYỆN RẼ NHÁNH':'LỜI HỒI ĐÁP CUỐI';
  $('dialogue-title').textContent=stage===1?'Một ngày bắt đầu bằng tiếng chuông':stage===2?'Bạn muốn câu chuyện đi tiếp thế nào?':'Một lựa chọn cuối cùng';
  const thread=$('chat-thread');thread.innerHTML='';
  const first=document.createElement('div');first.className='chat-bubble';first.innerHTML='<small>Hệ thống · 08:00</small>Ngày hôm nay có gì đó khác thường. Điện thoại vừa sáng lên…';thread.appendChild(first);
  if(selection.length){selection.forEach((sid,i)=>{const n=window.storyGraph.nodes[sid];const b=document.createElement('div');b.className='chat-bubble you';b.innerHTML=`<small>Bạn · Lựa chọn ${i+1}</small>${escapeHTML(n?.message||'Một lựa chọn đã được lưu.')}`;thread.appendChild(b);});}
  if(node&&stage>1){const reply=document.createElement('div');reply.className='chat-bubble';reply.innerHTML=`<small>${escapeHTML(node.title)}</small>${escapeHTML(node.message)}`;thread.appendChild(reply);}
  $('choice-prompt').textContent=stage===1?'Bạn muốn bắt đầu từ câu chuyện nào?':stage===2?'Chọn cách trả lời hoặc phản ứng tiếp theo.':'Chọn lời hồi đáp cuối cùng.';
  $('choice-counter').textContent=`0${stage} / 03 · ${choices.length} lựa chọn`;
  const grid=$('choice-grid');grid.innerHTML='';choices.forEach((choice,i)=>{const b=document.createElement('button');b.className='choice-button';b.innerHTML=`<span class="choice-index">${String(i+1).padStart(2,'0')}</span>${escapeHTML(choice.label)}`;b.addEventListener('click',()=>storyEngine.choose(choice.id));grid.appendChild(b);});
  $('dialogue-continue').hidden=true;
}
function completeStory(result){storyResult=result;storyComplete=true;$('dialogue-stage').textContent='CÂU CHUYỆN ĐÃ ĐƯỢC LƯU';$('dialogue-title').textContent='Một nhánh nhỏ của riêng bạn';$('choice-prompt').textContent='Hành trình sắp bắt đầu.';$('choice-counter').textContent='1.110 nút cốt truyện';$('choice-grid').innerHTML='<div class="chat-bubble">Mỗi câu trả lời đã mở ra một nhánh riêng. Giờ hãy bước vào căn phòng đầu tiên và tự mình khám phá.</div>';$('dialogue-continue').hidden=false;}
function escapeHTML(value){return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}

$('start-button').addEventListener('click',async()=>{if(!window.storyGraph){try{const res=await fetch('./data/story.json');window.storyGraph=await res.json();}catch(e){toast('Không tải được dữ liệu câu chuyện.');return;}}closeModal('welcome-modal');startStory();});
$('dialogue-continue').addEventListener('click',()=>{closeModal('dialogue-modal');if(!gameStarted){gameStarted=true;currentScene=0;elapsed=0;lastFrame=performance.now();renderSceneUI();refreshObjective();toast('Câu chuyện bắt đầu. Hãy nhìn quanh căn phòng.');}else{toast('Câu chuyện đã được lưu. Hãy tiếp tục khám phá.');}});

function refreshSlots(){all('.hand-slot').forEach(b=>b.classList.toggle('active',Number(b.dataset.slot)===activeSlot));for(let i=0;i<2;i++){const root=slots[i];$(`slot-name-${i}`).textContent=root?(root.userData.originalTitle||root.userData.interactTitle||'Vật phẩm'):(i===0?'Tay trái':'Tay phải');bumpSlotIcon(i,!!root);}}
function bumpSlotIcon(i,has){const el=all('.hand-slot')[i]?.querySelector('.slot-icon');if(el)el.textContent=has?'✦':'＋';}
function holdItem(root){if(!root)return false;if(slots[activeSlot]){toast('Ô tay này đang có vật phẩm. Chọn ô còn trống trước.');return false;}if(root.userData.rb&&physicsWorld){try{physicsWorld.removeRigidBody(root.userData.rb)}catch{}root.userData.rb=null;}world.props=world.props.filter(p=>p!==root);root.userData.originalId=root.userData.originalId||root.userData.interactId;root.userData.originalTitle=root.userData.originalTitle||root.userData.interactTitle;world.addItemToHand(root);root.position.x=activeSlot===0?-.24:.24;slots[activeSlot]=root;refreshSlots();toast(`Đã cầm: ${root.userData.originalTitle||'vật phẩm'}`);return true;}
function dropItem(slot=activeSlot){const root=slots[slot];if(!root)return;world.dropFromHand(root,slot);slots[slot]=null;refreshSlots();toast('Đã thả vật phẩm. Vật lý sẽ đưa nó về mặt sàn.');}
all('.hand-slot').forEach(b=>b.addEventListener('click',()=>{activeSlot=Number(b.dataset.slot);refreshSlots();}));
$('grab-button').addEventListener('click',()=>{if(slots[activeSlot])dropItem();else{const target=world.getTarget();if(target?.userData.pickable)handleWorldEvent(target.userData.interactId,target);else toast('Hãy nhìn vào một vật phẩm có thể cầm.');}});
$('mobile-grab').addEventListener('click',()=>$('grab-button').click());$('mobile-drop').addEventListener('click',()=>dropItem());

function handleWorldEvent(id,rootOrValue){
  if(id==='wardrobe-open'){tasks[0].opened=!!rootOrValue;refreshObjective();return;}
  if(id==='ribbon'){if(!tasks[0].opened){toast('Hãy mở tủ trước.');return;}if(holdItem(rootOrValue)){tasks[0].ribbon=true;refreshObjective();}return;}
  if(id==='photo-memory'){if(holdItem(rootOrValue)){tasks[1].photo=true;refreshObjective();}return;}
  if(id==='photo'){toast('Một tấm ảnh nhắc về những ngày bình thường mà vui.');if(currentScene===1){tasks[1].photo=true;refreshObjective();}return;}
  if(id==='notebook'){holdItem(rootOrValue);toast('Cuốn sổ có vài dòng ghi chú nho nhỏ.');return;}
  if(id==='gift-1'){holdItem(rootOrValue);toast('Bạn tìm thấy một gói quà nhỏ.');return;}
  if(id==='star-note'){if(holdItem(rootOrValue)){tasks[3].note=true;refreshObjective();showModal('puzzle-modal');}return;}
  if(id==='puzzle-box'){if(tasks[3].note)showModal('puzzle-modal');else toast('Có vẻ cần tìm một mảnh ghi chú trước.');return;}
  if(id==='phone'){tasks[2].phone=true;refreshObjective();showModal('phone-modal');return;}
  if(id==='clock'){clockPicked=true;if(world.clockHands)world.clockHands.group.position.z=-6.52;$('clock-adjust-value').textContent=getClockAdjustedText();showModal('clock-modal');return;}
  if(id==='birthday-cake'){showModal('cake-modal');return;}
  if(id==='guest-book'){showModal('birthday-modal');return;}
  if(id==='paper-note'){tasks[4].papers=true;refreshObjective();showModal('documents-modal');return;}
  if(id==='exit-door'){
    if(currentScene<5&&!sceneComplete(currentScene)){toast('Cánh cửa chưa mở. Hãy hoàn thành điều cần khám phá trong phòng này.');return;}
    if(currentScene<4){if(world.door){world.door.open=true;world.door.group.rotation.y=-.42;}setTimeout(nextScene,420);}else if(currentScene===4){if(world.door){world.door.open=true;world.door.group.rotation.y=-.42;}setTimeout(enterEnding,700);}return;
  }
  if(id==='ending-lines'){showEnding();return;}
}

function getClockAdjustedText(){const d=new Date(realDate.getTime()+world.clockOffset*3600000);return new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',hour12:false}).format(d);}
$('clock-minus').addEventListener('click',()=>{world.clockOffset-=1;$('clock-adjust-value').textContent=getClockAdjustedText();});$('clock-plus').addEventListener('click',()=>{world.clockOffset+=1;$('clock-adjust-value').textContent=getClockAdjustedText();});$('clock-finish').addEventListener('click',()=>{clockPicked=false;if(world.clockHands)world.clockHands.group.position.z=-6.91;closeModal('clock-modal');toast('Đồng hồ đã được treo lại. Kim tiếp tục chạy theo giờ đã chỉnh.');});

$('interact-button').addEventListener('click',()=>{const target=world.getTarget();if(target?.userData.handler)target.userData.handler();});$('mobile-interact').addEventListener('click',()=>$('interact-button').click());
$('phone-button').addEventListener('click',()=>showModal('phone-modal'));$('sound-button').addEventListener('click',()=>showModal('audio-modal'));
$('journal-button').addEventListener('click',()=>{renderJournal();showModal('journal-modal');});
all('[data-close]').forEach(b=>b.addEventListener('click',()=>closeModal(b.dataset.close)));
all('.modal-screen').forEach(m=>m.addEventListener('click',e=>{if(e.target===m&&m.id!=='welcome-modal'&&m.id!=='dialogue-modal'&&m.id!=='ending-modal')closeModal(m.id);}));

function openExternal(url){const w=window.open(url,'_blank','noopener,noreferrer');if(!w)toast('Trình duyệt đã chặn cửa sổ mới. Hãy cho phép mở liên kết.');tasks[2].link=true;refreshObjective();}
$('app-ansel').addEventListener('click',()=>openExternal(links.ansel));$('app-vy').addEventListener('click',()=>openExternal(links.vy));$('app-spotify').addEventListener('click',()=>openExternal(links.spotify));
function playSong(){showModal('audio-modal');birthdayAudio.play().catch(()=>toast('Hãy nhấn nút phát trên trình phát âm thanh.'));}
$('app-song').addEventListener('click',playSong);$('phone-play-song').addEventListener('click',playSong);$('app-messages').addEventListener('click',()=>{closeModal('phone-modal');if(!window.storyGraph)return;startStory();});$('app-notes').addEventListener('click',()=>{closeModal('phone-modal');renderJournal();showModal('journal-modal');});

all('[data-star]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.star==='2'){tasks[3].puzzle=true;const lid=world.puzzleBox?.lid;if(lid){lid.position.y=.8;lid.rotation.x=-.8;}closeModal('puzzle-modal');refreshObjective();toast('Chiếc hộp mở ra. Bạn đã tìm được mảnh ghép cuối cùng.');}else{$('puzzle-feedback').textContent='Chưa đúng rồi. Ghi chú gợi ý ngôi sao ở giữa.';}}));
function blowCandles(){if(!world.candlesLit){toast('Nến đã được thổi tắt rồi.');return;}world.extinguishCandles();tasks[4].candles=true;closeModal('cake-modal');refreshObjective();toast('Ước nguyện đã được gửi đi. Chúc mừng sinh nhật Vy!');}
$('manual-blow').addEventListener('click',blowCandles);$('relight-candles').addEventListener('click',()=>{world.relightCandles();tasks[4].candles=false;refreshObjective();toast('Nến đã được thắp lại.');});
$('mic-blow').addEventListener('click',async()=>{
  const status=$('mic-status');
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('Thiết bị hoặc trình duyệt không hỗ trợ microphone.');
    micStream=await navigator.mediaDevices.getUserMedia({audio:true});const audioCtx=new (window.AudioContext||window.webkitAudioContext)();const source=audioCtx.createMediaStreamSource(micStream);const analyser=audioCtx.createAnalyser();analyser.fftSize=512;source.connect(analyser);const data=new Uint8Array(analyser.frequencyBinCount);status.textContent='Đang lắng nghe… hãy thổi vào microphone.';let hits=0;const started=Date.now();clearInterval(micTimer);micTimer=setInterval(()=>{analyser.getByteTimeDomainData(data);let sum=0;for(const v of data){const n=(v-128)/128;sum+=n*n;}const rms=Math.sqrt(sum/data.length);hits=rms>.09?hits+1:Math.max(0,hits-1);if(hits>=4||Date.now()-started>9000){clearInterval(micTimer);micStream.getTracks().forEach(t=>t.stop());audioCtx.close();if(hits>=4)blowCandles();else status.textContent='Chưa nhận ra tiếng thổi. Bạn có thể dùng nút Thổi nến.';}},120);
  }catch(err){status.textContent=err.message||'Không thể truy cập microphone.';toast('Không dùng được microphone. Có thể thổi nến bằng nút thay thế.');}
});

$('open-documents').addEventListener('click',()=>{closeModal('birthday-modal');tasks[4].papers=true;refreshObjective();showModal('documents-modal');});
$('add-avatar').addEventListener('click',async()=>{const name=$('avatar-name').value.trim()||`Bạn ${world.avatarGroups.length+1}`;const file=$('avatar-face').files[0];let img=null;if(file){try{img=await createImageBitmap(file);}catch{toast('Không đọc được ảnh này.');return;}}const x=Number($('avatar-x').value),z=Number($('avatar-z').value);world.addAvatar(name,img,x,z);const chip=document.createElement('span');chip.className='avatar-chip';chip.textContent=name;$('avatar-list').appendChild(chip);const n=world.avatarGroups.length;$('avatar-x').value=String(-1.5+((n-1)%5)*.75);$('avatar-z').value=String(-1+Math.floor((n-1)/5)*.7);$('avatar-name').value='';$('avatar-face').value='';toast(`Đã thêm nhân vật ${name}.`);});
$('selfie-button').addEventListener('click',()=>{world.render();const src=world.renderer.domElement.toDataURL('image/png');$('selfie-preview').src=src;closeModal('birthday-modal');showModal('selfie-modal');});
$('download-selfie').addEventListener('click',()=>{const a=document.createElement('a');a.href=$('selfie-preview').src;a.download='A-Birthday-Story-Group-Selfie.png';a.click();});
$('restart-button').addEventListener('click',()=>location.reload());

function renderJournal(){const entries=[['01','Một câu chuyện đã được chọn',storyComplete?'Đã hoàn thành ba tầng lựa chọn.':'Chưa hoàn thành'],['02','Phòng mở đầu',tasks[0].ribbon?'Đã tìm thấy ruy-băng.':'Đang chờ khám phá'],['03','Phòng kỷ niệm',tasks[1].photo?'Đã tìm thấy Polaroid.':'Đang chờ khám phá'],['04','Điện thoại',tasks[2].link?'Đã mở một liên kết.':'Đang chờ sử dụng'],['05','Phòng bí mật',tasks[3].puzzle?'Đã mở hộp bí mật.':'Đang chờ giải đố'],['06','Sinh nhật',tasks[4].candles?'Đã thổi nến.':'Nến vẫn đang sáng'],['07','Nhân vật ảo',`${world.avatarGroups.length} nhân vật trong căn phòng.`]];$('journal-content').innerHTML=entries.map(e=>`<div class="journal-entry"><b>${e[0]}</b><div><strong>${escapeHTML(e[1])}</strong><small>${escapeHTML(e[2])}</small></div></div>`).join('');}
function showEnding(){if(endingShown)return;endingShown=true;world.cutscene.started=false;const lines=[['Phúc An','Cháu chở Cuczang đi ăn nha Bác.'],['Khánh Vy','Cái Ông này, nói gì bậy bạ vậy.'],['Phúc An','Ý là đi ăn uống á, vỗ béo ấy.'],['…','Đi chơi nhớ về sớm nha hai Đứa.'],['Phúc An & Khánh Vy','Dạ~~~']];const host=$('ending-lines');host.innerHTML='';showModal('ending-modal');lines.forEach((line,i)=>setTimeout(()=>{const d=document.createElement('div');d.className='ending-line';d.innerHTML=`<small>${escapeHTML(line[0])}</small>${escapeHTML(line[1])}`;host.appendChild(d);},700+i*1300));}

// Placement mode: an actual half-metre floor grid, snapped to the room floor.
$('place-button').addEventListener('click',()=>{placementMode=!placementMode;$('place-button').classList.toggle('active',placementMode);if(placementMode){if(!gridHelper){gridHelper=new THREE.GridHelper(14,28,0xc58da0,0xffffff);gridHelper.position.y=.035;world.scene.add(gridHelper);}gridHelper.visible=true;toast('Chế độ đặt đồ: chọn một ô sàn để đặt vật phẩm đang cầm.');}else if(gridHelper)gridHelper.visible=false;});
world.renderer.domElement.addEventListener('click',e=>{if(!placementMode||!slots[activeSlot]||currentScene===5)return;const rect=world.renderer.domElement.getBoundingClientRect();const point=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);world.raycaster.setFromCamera(point,world.camera);const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);const hit=new THREE.Vector3();if(world.raycaster.ray.intersectPlane(plane,hit)){const root=slots[activeSlot];world.dropFromHand(root,activeSlot);root.position.set(THREE.MathUtils.clamp(Math.round(hit.x*2)/2,-5.5,5.5),.24,THREE.MathUtils.clamp(Math.round(hit.z*2)/2,-5.5,5.5));slots[activeSlot]=null;refreshSlots();toast('Đã đặt vật phẩm vào vị trí đã chọn.');} });

// Pointer hover: the action button exists only while a real interactable is under the reticle.
function updateInteractionUI(){if(!gameStarted||anyModal()||currentScene===5){$('interact-panel').hidden=true;$('look-label').hidden=true;return;}const target=world.getTarget();if(target){$('interact-panel').hidden=false;$('interact-name').textContent=target.userData.interactTitle||'Đồ vật';$('interact-type').textContent=target.userData.type||'CÓ THỂ TƯƠNG TÁC';$('look-label').hidden=true;}else{$('interact-panel').hidden=true;$('look-label').hidden=true;}}

addEventListener('keydown',e=>{
  if(e.key==='Escape'){const opened=modalIds.find(id=>$(id)?.classList.contains('show'));if(opened&&opened!=='welcome-modal'&&opened!=='ending-modal')closeModal(opened);}
  if(!gameStarted||anyModal())return;
  if(e.key.toLowerCase()==='e'){const t=world.getTarget();if(t?.userData.handler)t.userData.handler();}
  if(e.key.toLowerCase()==='g')$('grab-button').click();
  if(e.key==='1'||e.key==='2'){activeSlot=Number(e.key)-1;refreshSlots();}
  if(e.key.toLowerCase()==='q'&&slots[activeSlot])slots[activeSlot].rotation.y-=.18;
  if(e.key.toLowerCase()==='r'&&slots[activeSlot])slots[activeSlot].rotation.y+=.18;
});

function frame(now){const dt=Math.min((now-lastFrame)/1000,.05);lastFrame=now;elapsed+=dt;
  if(physicsWorld){physicsWorld.timestep=Math.min(dt,1/30)||1/60;physicsWorld.step();world.updateProps(RAPIER,physicsWorld,dt);}
  world.update(dt,elapsed,new Date());
  updateInteractionUI();
  world.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
refreshSlots();renderSceneUI();

// Small keyboard/touch affordance: no walking controls are installed by design.
window.addEventListener('beforeunload',()=>{if(micStream)micStream.getTracks().forEach(t=>t.stop());if(physicsWorld)physicsWorld.free?.();world.dispose();});
