const {spawn} = require('node:child_process')
const readline = require('node:readline')

function weekly(result, now = Date.now()) {
  const bucket = result.rateLimitsByLimitId ? result.rateLimitsByLimitId.codex : result.rateLimits
  if (bucket?.limitId !== 'codex') throw Error('Unknown allowance')
  const matches = [bucket.primary, bucket.secondary].filter(w => w?.windowDurationMins === 10080)
  if (matches.length !== 1) throw Error('No unique weekly limit')
  const {usedPercent, resetsAt} = matches[0]
  if (!Number.isFinite(usedPercent) || usedPercent < 0 || usedPercent > 100)
    throw Error('Invalid percentage')
  if (!Number.isSafeInteger(resetsAt) || resetsAt * 1000 <= now || resetsAt * 1000 > now + 604801000)
    throw Error('Check reset time')
  return {remaining: 100 - usedPercent, reset: resetsAt * 1000, checked: now}
}

function read() {
  const child = spawn(process.env.METER_CODEX || 'codex', ['app-server'], {stdio:['pipe','pipe','ignore']})
  const timer = setTimeout(() => finish({error:'Request timed out'}), 20000)
  let done = false
  let shared = false
  function finish(value) {
    if (done) return
    done = true
    clearTimeout(timer)
    console.log(JSON.stringify(value))
    child.stdin.end()
    child.kill()
    setTimeout(() => child.kill('SIGKILL'), 1200).unref()
  }
  child.on('error', () => finish({error:'Codex unavailable'}))
  child.stdin.on('error', () => finish({error:'Connection closed'}))
  child.on('close', () => finish({error:'Codex stopped'}))
  const send = message => child.stdin.write(JSON.stringify(message)+'\n')
  readline.createInterface({input:child.stdout}).on('line', line => {
    if (done) return
    let m
    try { m = JSON.parse(line) } catch { return }
    if (m.method || ![1,2,3].includes(m.id)) return
    if (m.error) return finish({error:m.id === 1 ? 'Startup failed' : 'Usage request failed'})
    if (m.id === 1) {
      send({method:'initialized'})
      send({method:'account/read',params:{refreshToken:false},id:2})
    } else if (m.id === 2) {
      const account = m.result?.account
      if (account?.type !== 'chatgpt') return finish({error:'Check ChatGPT sign-in'})
      shared = account.planType === 'pro'
      send({method:'account/rateLimits/read',id:3})
    } else {
      try { finish({...weekly(m.result || {}), shared}) }
      catch (e) { finish({error:e.message}) }
    }
  })
  send({method:'initialize',id:1,params:{clientInfo:{name:'weekly_meter',version:'1.0.0'}}})
}
module.exports = weekly
if (require.main === module) read()
