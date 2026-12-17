const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const weekly = require('./usage.cjs')
const context = {ObjC:{import(){}}}
vm.runInNewContext(fs.readFileSync('meter.js','utf8'), context)
const status = context.statusOf
const now = 1700000000000
const window = {windowDurationMins:10080,usedPercent:26,resetsAt:now/1000+3600}
const five = {...window,windowDurationMins:300}
const bucket = (primary, secondary) => ({limitId:'codex', primary, secondary})
const read = (a,b) => weekly({rateLimits:bucket(a,b)},now)
const sample = read(five,window)
assert.deepEqual(sample,{remaining:74,reset:now+3600000,checked:now})
assert.deepEqual(read(window),sample)
assert.deepEqual(weekly({rateLimitsByLimitId:{codex:bucket(window),other:bucket(five)}},now),sample)
assert.throws(()=>weekly({rateLimitsByLimitId:{other:bucket(window)},rateLimits:bucket(window)},now))
assert.throws(()=>read(five))
assert.throws(()=>read(window,window))
for (const usedPercent of [null, NaN, -1, 102, '12']) assert.throws(()=>read({...window,usedPercent}))
for (const resetsAt of [null, now/1000, now, undefined]) assert.throws(()=>read({...window,resetsAt}))
assert.equal(read({...window,usedPercent:100}).remaining,0)
assert.equal(read({...window,usedPercent:0}).remaining,100)
assert.equal(status(null,null,now),'Checking…')
assert.equal(status(null,'Failed',now),'Failed')
assert.equal(status(sample,null,now),'')
assert.match(status(sample,'Failed',now),/^Stale/)
assert.equal(status(sample,null,now+180000),'Stale')
assert.equal(status(sample,null,now-1),'Stale')
assert.equal(status(sample,'Failed',sample.reset),'Reset passed')
console.log('Weekly window, validation, freshness, error and reset tests passed.')

// Run the panel policy against simulated screens without opening a window.
const source = fs.readFileSync('meter.js', 'utf8')
const policy = source.slice(source.indexOf('    let wantsPanel'), source.indexOf('    function stop()'))
const panel = {
  visible: true, occlusionState: 2, raises: 0,
  frame: {origin:{x:50,y:100}, size:{width:254,height:116}},
  orderOut() { this.visible = false },
  get orderFrontRegardless() { this.raised = true; this.raises++; this.visible = true },
  setFrameOrigin(p) { this.frame.origin = p }
}
const screens = {
  count: 2,
  objectAtIndex(i) {
    return {visibleFrame:{origin:{x:i*1200,y:0},size:{width:1200,height:800}}}
  }
}
const $ = {NSWindowOcclusionStateVisible:2, NSMakePoint:(x,y)=>({x,y}), NSScreen:{screens}}
const {restoreIfNeeded:restore, toggle} = vm.runInNewContext(policy+'\n;({restoreIfNeeded,toggle})', {panel,$})
restore(false)
assert.equal(panel.raises,0)
panel.occlusionState = 0
restore(false)
restore(false)
assert.equal(panel.raises,1)
panel.visible = false
restore(false)
assert.equal(panel.visible,true)
panel.frame.origin.x = 1500
restore(false)
assert.equal(panel.frame.origin.x,1500)
toggle()
screens.count = 1
restore(false)
restore(true)
assert.equal(panel.visible,false)
toggle()
assert.equal(panel.visible,true)
assert.equal(panel.frame.origin.x,926)
assert.match(source,/NSWindowCollectionBehaviorCanJoinAllSpaces \| \$\.NSWindowCollectionBehaviorFullScreenAuxiliary/)
console.log('Visibility recovery, cooldown, explicit hide/show and display removal tests passed.')
