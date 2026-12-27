// All times are measured in working minutes from the first shift.
const team=['박지현 주임','김민석 대리','경리팀','수출입팀']
function capacity(d){return d<4?2:d<8?3:d<15?5:d<21?7:d<31?8:10}
function active(){return S.jobs.filter(j=>j.phase!='done')}
function scheduleDay(){
 if(S.planned===S.day)return
 S.planned=S.day
 const at=(min,payload)=>{if(min>S.min)S.events.push({t:(S.day-1)*540+min,...payload})}
 if(!active().length||active().every(j=>j.phase=='transit')&&active().length<capacity(S.day))addJob()
 const vacant=capacity(S.day)-active().length
 for(let i=0;i<vacant;i++)at(75+Math.floor(330*i/vacant),{office:'order'})
 at(165,{office:'lunch'})
 at(300,{office:'check'})
 at(455,{office:'accounts'})
}
function migrate(){
 for(let j of S.jobs){
  j.po??='PO-'+j.ref
  if(!j.kind)j.kind=j.a?'AIR':'LCL'
  if(!j.entry)j.entry={}
  if(j.registered&&!j.customer)j.customer=customer(j)
  if(j.edi&&!j.ediLog)j.ediLog=[{time:'이전 기록',state:'접수 완료'}]
 }
 scheduleDay()
}
function customer(j){return 'C'+String(['대한식품','세림상사','이룸무역','하늘리빙'].indexOf(j.client)+1).padStart(3,'0')}
function officeEvent(e){
 if(e.office=='order'){if(active().length<capacity(S.day))addJob();return}
 if(e.office=='lunch'){
  const food=['칼국수','돈가스','김치찌개','비빔밥','쌀국수'][(S.day-1)%5]
  talk('오늘 '+food+' 먹으러 가는데 같이 가실래요?',false,1,'lunch')
 }else if(e.office=='accounts'){
  let j=active().find(x=>x.phase=='bill'||x.phase=='invoice')
  if(j)talk(j.client+' '+j.ref+' 건, 오늘 청구 진행 상황 공유 부탁드려요.',false,2,'account',j.ref)
 }else if(e.office=='check'){
  let j=active().find(x=>x.phase!='transit'&&!x.wait)
  if(j)talk(j.ref+' '+j.client+' 건 확인 중이죠? '+hint(j),false,3,'check',j.ref)
 }
}
function speak(x){return team[x.who||0]}
function chatPanel(){
 let room=selected.room||0,j=cur('chat'),msgs=S.chat.filter(x=>(x.who||0)==room)
 let last=msgs.filter(x=>x.prompt&&!x.answered).at(-1)
 let replies={lunch:['네, 같이 갈게요!','오늘은 따로 먹을게요.'],check:['네, 확인하고 있어요.','확인할 자료 좀 알려주세요.'],account:['진행 상태 공유드리겠습니다.','확인 후 다시 말씀드릴게요.']}
 return '<div class="strip">SHIFT TALK　/　사내 대화</div><div class="rooms">'+team.map((n,i)=>B(n+(S.chat.some(x=>x.unread&&x.who==i)?' ●':''),'roomOpen('+i+')',i==room?'primary':'')).join('')+'</div><div class="pad chat">'+(msgs.map(x=>'<small>'+esc(x.mine?S.name:speak(x))+'　'+x.time+'</small><div class="bubble '+(x.mine?'mine':'')+'">'+esc(x.body)+'</div>').join('')||'아직 도착한 메시지가 없어요.')+(room===0?pick('chat')+['진행 방법 질문','운임 계산 질문','서류 발송 질문'].map((t,i)=>B(t,'ask('+i+')','choice')).join(''):last?replies[last.prompt].map((t,i)=>B(t,'answerOffice('+S.chat.indexOf(last)+','+i+',this.textContent)','choice')).join(''):'')+'</div>'
}
function roomOpen(i){selected.room=i;S.chat.forEach(x=>{if((x.who||0)==i)x.unread=false});S.unread=S.chat.some(x=>x.unread);draw('chat');save();clock()}
function answerOffice(index,i,t){
 let x=S.chat[index];if(!x||x.answered)return
 x.answered=true;talk(t,true,x.who)
 const j=job(x.ref)
 let reply=x.prompt=='lunch'?(i?'네, 오후에 봐요!':'좋아요! 12시에 로비에서 봐요.'):x.prompt=='account'?(i?'네, 마감 전에 부탁드려요.':j.ref+' 건은 '+(j.phase=='done'?'입금 확인됐어요.':hint(j))):i?hint(j):'고마워요. 변경 사항 있으면 공유해 주세요.'
 S.events.push({t:now()+4,who:x.who,msg:reply});refresh()
}
function nextMilestone(j){
 if(!j.trip||j.phase!='transit'||j.wait)return Infinity
 return ((j.imp?j.trip.arr:j.trip.dep)-1)*540+(j.a?65:145)
}
function advance(){
 let d=Math.min(...S.events.map(e=>e.t),...active().map(nextMilestone),S.day*540)-now()
 if(d>=540-S.min&&!confirm('오늘 예정된 소식이 없습니다. 퇴근하고 다음 근무일로 넘어갈까요?'))return
 tick(Math.max(0,d))
}
function calendarPanel(){
 let due=S.events.filter(e=>e.ref||e.office=='order').map(e=>[e.t,e.ref||'신규 의뢰',e.ref?'회신 예정':'접수 예정'])
 for(let j of active()){
  let t=nextMilestone(j)
  if(isFinite(t))due.push([t,j.ref,j.imp?'도착':'출발'])
  if(j.free&&j.phase!='done'&&!j.returned)due.push([j.free*540-1,j.ref,'공컨테이너 반납 기한'])
 }
 return '<div class="pad"><h2>'+dayDate(S.day)+'　운송 일정</h2>진행 '+active().length+'건　/　담당 한도 '+capacity(S.day)+'건'+table(['예정 시각','REF','일정'],due.sort((a,b)=>a[0]-b[0]).map(([t,r,n])=>[stamp(t),r,n]))+table(['REF','거래처','운송','출발','도착','상태'],S.jobs.map(j=>[B(j.ref,'openRef("'+j.ref+'")'),j.client,j.kind,j.trip?dayDate(j.trip.dep):'—',j.trip?dayDate(j.trip.arr):'—',phaseLabel(j)]))+'</div>'
}
function openRef(ref,t=6){selected.erp=ref;selected.tab=t;launch('erp');draw('erp')}
function phaseLabel(j){return j.wait?'회신 대기':({new:'의뢰 접수',rate:'견적 입력',quote:'견적 송부',approved:'예약 가능',docs:'수출 서류',inbound:'수입 등록',notice:'도착 통지',edi:'적하목록',transit:'운송 중',pre:'선적 안내',release:'인도 신청',delivery:'배차',empty:'반납 확인',bill:'청구 등록',invoice:'청구 송부',done:'입금 완료',delay:'일정 변경'})[j.phase]}
