const fs=require('fs'),assert=require('assert')
const s=fs.readFileSync(require('path').join(__dirname,'dist/rice-house-v10-lite.js'),'utf8')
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
const loader = fs.readFileSync(require('path').join(__dirname,'rice-house-auto-v10.js'),'utf8')
for (const [userAgent, expected] of [['Android 9; KFONWI Build/PS7331',true],['Macintosh',false],['Android; Pixel',false],['Android; AFTMM Silk/3',false]]) {
  assert.equal(require('vm').runInNewContext(loader.split('await import')[0]+'detectFire()', {navigator:{userAgent},window:{}}),expected)
}
