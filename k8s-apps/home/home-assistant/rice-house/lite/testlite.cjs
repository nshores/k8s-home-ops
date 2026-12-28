const fs=require('fs'),assert=require('assert')
const s=fs.readFileSync(require('path').join(__dirname,'dist/rice-house-v10c-lite.js'),'utf8')
const test=new Function('items','devices','demo','sim',s.slice(s.indexOf(' const get=d'),s.indexOf(' let raf='))+'return {status,frontState,safeGate}')
let items=[{key:'lock'},{key:'gate'}],states={lock:{},gate:{},binary:{}}
let api=test.call({h:{connected:true,states},cfg:{garage_sensor:'binary'}},items,{lock:'lock',gate:'gate'},false,{})
for(let [val,expected] of Object.entries({locked:'closed',unlocked:'open',unknown:'unknown',unavailable:'unknown',jammed:'unknown'})){
states.lock.state=val;assert.equal(api.frontState(),expected)}
for(let value of ['closed','open','opening','closing','unavailable']){
 states.gate.state=value
 for(let reading of ['on','off','unavailable']){
 states.binary.state=reading;assert.equal(api.status(items[1]),value);assert.equal(api.safeGate(),reading==='on'&&value==='open'||reading==='off'&&value==='closed')
 }}
console.log('20 state and command guard checks passed')
const loader = fs.readFileSync(require('path').join(__dirname,'rice-house-auto-v10c.js'),'utf8')
for (const [userAgent, expected] of [['Android 9; KFONWI Build/PS7331',true],['Macintosh',false],['Android; Pixel',false],['Android; AFTMM Silk/3',false]]) {
  assert.equal(require('vm').runInNewContext(loader.split('await import')[0]+'detectFire()', {navigator:{userAgent},window:{}}),expected)
}

// Exercise the actual handlers with a simulated 100 Hz animation clock.
const cinemaTest = new Function('assert', `
let A=0, cinema=false, idle=false, cinemaFrame=null, lastTouch, transition, returnAt
const reduced={matches:false}, pts=new Map(), handlers={}, elements={}
const id=k=>elements[k]??={}, noop=()=>{}, syncWatch=noop, closePanel=noop
const main={addEventListener:(k,f)=>handlers[k]=f,classList:{add:noop,remove:noop},focus:noop}
let pending=false,frames=0
function draw(){pending=true}
function renderFrame(){frames++}
${s.slice(s.indexOf(' const wake=()=>'),s.indexOf(" id('tablet').setAttribute",s.indexOf(' const wake=()=>')))}
${s.slice(s.indexOf(' function paint(now)'),s.indexOf(' function moving()'))}
function frame(t){assert(pending);pending=false;paint(t)}
id('cinema').onclick()
for(let t=0;t<=120000;t+=10)frame(t)
assert.equal(frames,2401)
assert(Math.abs(A-2*Math.PI)<1e-9)
handlers.pointerdown()
frame(120010)
assert(!cinema&&!pending)
reduced.matches=true
id('cinema').onclick()
frame(120020)
assert(!pending)
`)
cinemaTest(assert)
console.log('Cinema timing, exit, idle and reduced motion passed')
