const job=ref=>S.jobs.find(j=>j.ref==ref)||S.jobs[0],cur=k=>job(selected[k])
function pick(k){return '<select onchange="selected[&quot;'+k+'&quot;]=this.value;draw(&quot;'+k+'&quot;)">'+S.jobs.map(j=>'<option value="'+j.ref+'" '+(j==cur(k)?'selected':'')+'>'+j.ref+' · '+j.client+'</option>').join('')+'</select>'}
function table(head,rows){return '<table><tr>'+head.map(s=>'<th>'+s+'</th>').join('')+'</tr>'+rows.map(a=>'<tr>'+a.map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</table>'}
function attach(f){return f?B('↓ '+esc(f.name),'download('+selected.mid+')'):''}
function download(id){keep(S.mail.find(m=>m.id==id).attachment);draw('files');toast('내 문서에 저장했습니다.','launch("files")')}
function readMail(id){selected.mid=id;let m=S.mail.find(m=>m.id==id);m.read=true;selected.reply=null;selected.file='';selected.compose=false;save();clock();draw('mail')}
function compose(id){readMail(id);selected.compose=true;draw('mail')}
function mailbox(){
let list=S.mail.filter(m=>m.sent==!!selected.sent),m=list.find(x=>x.id==selected.mid),j=m&&job(m.ref),q=m&&choices(j)
let side='<div class="row">'+['받은메일','보낸메일'].map((t,i)=>B(t,'selected.sent='+i+';selected.mid=null;draw("mail")',i==+!!selected.sent?'primary':'')).join('')+'</div><input style="width:100%;margin:10px 0" placeholder="검색 · 업체 또는 REF" oninput="this.parentElement.querySelectorAll(&quot;.list&quot;).forEach(x=>x.hidden=!x.textContent.toLowerCase().includes(this.value.toLowerCase()))">'+list.map(x=>B((x.read?'':'🔵 ')+x.person+'<br>'+x.sub+'<br><small>'+x.ref+' · '+x.time+'</small>','readMail('+x.id+')','list '+(m==x?'sel':''))).join('')
let body='<h2>SHIFT Mail</h2>왼쪽에서 메일을 선택하세요.'
if(m){
body='<small>'+m.ref+'　'+m.time+'</small><h2>'+m.sub+'</h2><b>'+(m.sent?'받는 사람':'보낸 사람')+'　'+m.person+'</b><hr><p>'+esc(m.body)+'</p>'+attach(m.attachment)+'<hr>'
if(q&&!selected.compose)body+=B(q.to==m.person?'답장':'새 메일 · '+q.to,'compose('+m.id+')','primary')
else if(q){body+='<b>받는 사람　'+q.to+'　/　'+q.title+'</b>'+q.c.map((t,i)=>B(t,'selected.reply='+i+';draw("mail")','choice '+(selected.reply===i?'sel':''))).join('')+'<select id="attach" onchange="selected.file=this.value"><option value="">첨부파일 선택 · 내 문서</option>'+S.files.map(f=>'<option '+(selected.file==f.name?'selected':'')+'>'+esc(f.name)+'</option>').join('')+'</select> '+B('보내기','dispatch()','primary')+' '+B('취소','readMail('+m.id+')')}
else body+='<p class="muted">'+hint(j)+'</p>'
}
return '<div class="split"><aside class="side">'+side+'</aside><div class="main">'+body+'</div></div>'
}
function dispatch(){let m=S.mail.find(x=>x.id==selected.mid),j=job(m.ref)
if(selected.reply==null)return toast('회신 문장을 선택하세요.')
if(j.phase=='new')j.fast=selected.reply===1
send(j,selected.reply,S.files.find(x=>x.name==selected.file));selected.compose=false;selected.file='';selected.reply=null;refresh();toast('전송 완료 · 보낸메일함에 저장했습니다.')}
function ask(i){let j=cur('chat');talk(j.ref+' · '+['이 건은 어떻게 진행할까요?','운임 계산 방법이 궁금합니다.','서류는 어떻게 보내나요?'][i],true);S.events.push({msg:j.ref+' · '+[hint(j),j.a?'이 건은 실중량과 CBM × 1,000 ÷ 6을 비교해서 큰 값을 kg 단위로 올림해요.':'이 건은 총중량(톤)과 CBM 중 큰 값이 RT예요.','ERP에서 발행하면 내 문서에 저장돼요. 같은 REF의 메일에서 파일을 첨부하세요.'][i],t:now()+3});refresh()}
function grid(j){return table(['코드','단가','수량','통화','원화 매입'],j.lines.map(([k,p,q,c])=>[k,num(p),q,c,num(Math.round(p*q*(c=='USD'?1400:1)))]))+'<b>매입 합계　₩ '+num(j.cost)+'</b>　USD/KRW 1,400'}
function input(j,k,l){return '<label>'+l+' <input autocomplete="off" value="'+esc(j.entry[k])+'" oninput="job(&quot;'+j.ref+'&quot;).entry[&quot;'+k+'&quot;]=this.value;save()"></label>'}
function reg(){let j=cur('erp');if(!['rate','inbound'].includes(j.phase)||j.wait)return toast(hint(j))
if(['qty','kg','cbm'].some(k=>+j.entry[k]!=j[k]))return toast('수량·중량·부피를 첨부 서류와 대조하세요.')
j.registered=true;selected.tab=j.imp?2:1;refresh();toast('화물 등록 완료')}
function issue(j,p,title,body){j.out=file(j,title,body);keep(j.out);move(j,p);refresh();toast(title+' 저장 완료 · '+hint(j))}
function edi(go){let j=cur('erp');if(j.phase!='edi'||j.wait)return toast(hint(j));if(j.entry.master?.trim()!=j.master||j.entry.dir!=(j.imp?'IN':'OUT'))return toast('Master 번호와 IN / OUT 구분을 확인하세요.')
if(go&&!j.ready)return toast('먼저 자료를 생성하세요.');j.ready=true;if(go){j.edi=true;move(j,'transit');checkTrip(j)}refresh();toast(go?'전송 성공 · '+hint(j):'자료 생성 완료')}
function bill(){let j=cur('erp');if(j.phase!='bill'||j.wait)return toast(hint(j));if(Number(j.entry.amount?.replaceAll(',',''))!=j.sale)return toast('청구액이 확정 매출과 다릅니다.');issue(j,'invoice','Invoice',j.client+'\nTotal   KRW '+num(j.sale))}
function portal(){let j=cur('web'),t=selected.site||0,sites=[j.carrier,'수입화물 조회','배차센터','환율 조회'],p=j.phase
return '<div class="strip">'+sites.map((s,i)=>B(s,'selected.site='+i+';draw("web")')).join('')+'</div><div class="pad"><small>◉　https://'+['carrier','cargo','truck','exchange'][t]+'.shift.local　/　모의 사이트</small><hr><h2>'+sites[t]+'</h2>'+pick('web')+'　'+j.route+'<hr>'+[
j.trip?'<div class="paper">'+details(j)+'</div>':table(['편명','출발','도착','예약'],trips(j).map((s,i)=>[s.name,dayDate(s.dep),dayDate(s.arr),B('BOOK','book('+i+')','primary')])),
j.imp?'<p>'+j.house+'　'+(j.cleared?'인도 승인':p=='release'?'통관 완료':'도착 예정')+'</p>'+(p=='release'&&!j.wait?B('화물 인도 요청','delivery(0)','primary'):''):'수입 화물 전용입니다.',
p=='delivery'&&!j.wait?B('배송 차량 예약 · '+j.client,'delivery(1)','primary'):j.truck?'배차 완료':'인도 승인된 화물이 없습니다.',
table(['통화','적용일','기준환율'],[['USD',dayDate(S.day),'1,400 KRW']])][t]+'<hr><small>'+hint(j)+'</small></div>'}
function book(i){let j=cur('web');if(j.imp||j.wait||j.phase!='approved')return toast('화주의 부킹 승인이 필요합니다.');j.trip=trips(j)[i];later(j,'docs',18);refresh();toast('예약 접수 · 이메일로 확정서가 도착합니다.')}
function delivery(i){let j=cur('web');if(j.wait||j.phase!=(i?'delivery':'release'))return;j[i?'truck':'cleared']=true;later(j,i?'bill':'delivery',i?60:15);refresh();toast('요청을 접수했습니다.')}
function preview(i){let f=S.files[i];dialog('<h3>SHIFT　/　'+esc(f.name)+'</h3><div class="paper">'+esc(f.body)+'</div><small>SIMULATION ONLY · 연습용 문서</small><hr>'+B('인쇄 · PDF 저장','window.print()'))}
function calc(v){let a=$('#screen');if(v=='C')a.value='';else if(v=='←')a.value=a.value.slice(0,-1);else if(v=='='){try{if(!/^[0-9+*/.() -]+$/.test(a.value)||a.value.includes('**'))throw Error();let n=Function('return ('+a.value+')')();if(!Number.isFinite(n))throw Error();a.value=+n.toFixed(8)}catch{toast('수식을 확인하세요.')}}else a.value+=v}
const apps={
mail:mailbox,erp,web:portal,
chat:()=>'<div class="strip">● 박지현 주임　|　사수</div><div class="pad chat">'+S.chat.map(x=>'<small>'+x.time+'</small><div class="bubble '+(x.mine?'mine':'')+'">'+esc(x.body)+'</div>').join('')+pick('chat')+['진행 방법 질문','운임 계산 질문','서류 발송 질문'].map((t,i)=>B(t,'ask('+i+')','choice')).join('')+'</div>',
files:()=>'<div class="pad"><h2>내 문서　/　다운로드</h2>'+(S.files.map((f,i)=>B('▤　'+esc(f.name),'preview('+i+')','list')).join('')||'메일의 첨부파일을 내려받으면 여기에 표시됩니다.')+'</div>',
sheet:()=>'<div class="pad">'+pick('sheet')+grid(cur('sheet'))+'<hr>OF 해상운임 · AF 항공운임 · TH 터미널 취급비 · CF 혼재 작업비 · DF1 서류비 · DO1 인도지시서 발급비 · SEC 보안료</div>',
calendar:()=>'<div class="pad"><h2>운송 일정　/　'+dayDate(S.day)+'</h2>'+table(['REF','거래처','출발','도착','업무'],S.jobs.map(j=>[j.ref,j.client,j.trip?dayDate(j.trip.dep):'—',j.trip?dayDate(j.trip.arr):'—',j.phase=='done'?'완료':'진행 중']))+'</div>',
memo:()=>'<textarea style="width:100%;height:99%;background:#fff9d8" placeholder="자동 저장되는 업무 메모" oninput="S.notes=this.value;save()">'+esc(S.notes)+'</textarea>',
calc:()=>'<div class="pad"><input id="screen" style="width:100%;font-size:24px;text-align:right" onkeydown="if(event.key===&quot;Enter&quot;)calc(&quot;=&quot;)"><hr><div class="tiles">'+Array.from('C()←789/456*123-0.=+').map(v=>B(v,'calc("'+v+'")')).join('')+'</div><hr>화물 계산 · '+pick('calc')+'<p>'+cur('calc').weight+' '+cur('calc').unit+' / '+cur('calc').cbm+' CBM</p></div>',
help:()=>'<div class="pad"><h2>신입사원 업무 매뉴얼</h2>'+pick('help')+'<div class="paper">'+hint(cur('help'))+'</div><h3>01　업무 시작</h3><p>바탕화면 아이콘을 두 번 클릭하세요. 메일을 열어 첨부를 내 문서에 저장하고, 문장을 골라 보내세요. ▶| 버튼은 다음 회신까지 시간을 넘깁니다. SHIFT 메뉴에서 저장하거나 퇴근할 수 있어요.</p><h3>02　화물 처리</h3><p>수출은 Packing List, 수입은 Pre-alert를 참고하세요. ERP에서 수량·중량·부피를 등록하면 다음 탭이 열립니다. 견적은 매입 합계에 원하는 이익을 더해 항목별 판매 단가로 입력하세요. 결제 조건을 선택하고, 부킹 확정 후 픽업을 등록하세요. Master 번호를 조회하면 House 자료가 연결됩니다. 여러 건을 맡으면 창마다 REF 번호를 확인하세요.</p><h3>03　전송과 정산</h3><p>메일은 해당 건의 받은 편지에서 시작합니다. 발행한 서류는 내 문서에서 첨부하세요. EDI는 수출 OUT, 수입 IN으로 자료를 생성한 뒤 전송합니다. 운송 후 ERP 청구관리에서 확정된 금액을 입력하세요.</p><p>첫 버전은 간소화된 연습용 시나리오입니다. 실제 통관·세무 절차와 차이가 있습니다.</p></div>'
}
document.addEventListener('keydown',e=>{if(!playing||$('#modal').open)return;let w=Array.from(document.querySelectorAll('.win:not([hidden])')).sort((a,b)=>b.style.zIndex-a.style.zIndex)[0];if(w?.id=='erp'){if(['F3','F6'].includes(e.key)){e.preventDefault();e.key=='F3'?reg():bill()}if(e.key=='Enter'){let fields=Array.from(w.querySelectorAll('input'));fields[fields.indexOf(e.target)+1]?.focus()}}})
intro()
