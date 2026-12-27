const fs=require('fs'),assert=require('assert')
const memory={},localStorage={getItem:k=>memory[k],setItem:(k,v)=>memory[k]=v}
const document={querySelector:s=>({}),addEventListener(){},hidden:false},setInterval=()=>{}
eval(['engine.js','desktop.js','freight.js','apps.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n').replace(/intro\(\)\s*$/,'')+'\n'+`
refresh=clock=toast=notify=endDay=()=>{}
function render(){for(let k of Object.keys(apps)){let html=apps[k]();assert(html.length>0);for(let m of html.matchAll(/on(?:click|input|change|keydown)="([^"]*)"/g))new Function(m[1].replaceAll('&quot;','"'))}}
for(let mode of ['SE','AE','SI','AI']){
start(mode,'테스트');let j=S.jobs[0]
function check(p){assert.equal(j.phase,p);selected.mid=S.mail[0].id;selected.compose=true;render()}
function wait(){tick(S.events[0].t-now())}
check('new');send(j,0);assert(j.wait);S=load();j=S.jobs[0];wait();Object.assign(j.entry,{qty:j.qty,kg:j.kg,cbm:j.cbm});reg()
if(!j.imp){check('rate');quote();assert.equal(j.phase,'rate');j.lines.forEach(([k,v],i)=>j.entry['sell'+i]=String(v));j.entry.terms='Prepaid';j.entry.sell3='60000';quote();assert.equal(j.sale,j.cost+20000);check('quote');send(j,0);wait();check('quote');send(j,0,j.out);wait();check('approved');book(0);wait();check('docs')}
else check('inbound')
for(let t=0;t<9;t++){selected.tab=t;render()}
if(!j.imp){j.entry.slot=dayDate(j.trip.dep)+' 08:00';j.entry.vendor='한빛운송';pickup();assert(j.pickup)}
j.entry.master='BAD';linkMaster();assert(!j.masterLink);j.entry.master=j.master;linkMaster();assert.equal(j.masterLink,j.master);selected.tab=2;render()
if(j.imp){documentJob();assert.equal(j.phase,'inbound');j.entry.house=j.house}
documentJob();assert.equal(j.houseLink,j.house);if(j.imp){check('notice');send(j,0,j.out);wait()}
check('edi');j.entry.dir=j.imp?'IN':'OUT';edi(false);edi(true);check('transit')
while(j.phase=='transit'&&S.day<10){tick(540-S.min);nextDay();tick(0)}
if(j.imp){check('release');delivery(0);wait();check('delivery');delivery(1);wait()}else{check('pre');send(j,1,j.out);wait()}
check('bill');j.entry.amount=String(j.sale);bill();check('invoice');send(j,0,j.out);wait();check('done');console.log(mode,S.day,S.mail.length)
}
start('SE','test');let j=S.jobs[0];j.phase='transit';j.trip={dep:22,arr:25};Math.random=()=>0;S.day=20;tick(1);assert.equal(j.phase,'transit');S.day++;tick(1);assert.equal(j.phase,'delay');console.log('day 21 OK')
`)
