// 前端包含纯 JS 的 Enigma 实现，优先调用后端，后端不可用则回退到本地实现

// --- Enigma 实现（JS 版，基于项目的 Python 代码）
const ROTOR_WIRINGS = {
  I:   {w:'EKMFLGDQVZNTOWYHXUSPAIBRCJ', notch:'Q'},
  II:  {w:'AJDKSIRUXBLHWTMCQGZNPYFVOE', notch:'E'},
  III: {w:'BDFHJLCPRTXVZNYEIWGAKMUSQO', notch:'V'},
  IV:  {w:'ESOVPZJAYQUIRHXLNFTGKDCMWB', notch:'J'},
  V:   {w:'VZBRGITYUPSDNHLXAWMJQOFECK', notch:'Z'},
  VI:  {w:'JPGVOUMFYQBENHZRDKASXLICTW', notch:'ZM'},
  VII: {w:'NZJHGRCXMYSWBOUFAIVLPEKQDT', notch:'ZM'},
  VIII:{w:'FKQHTLXOCBJSPDZRAMEWNIUYGV', notch:'ZM'},
}
const REFLECTOR_WIRINGS = { B:'YRUHQSLDPXNGOKMIEBFZCWVJAT', C:'FVPJIAOYEDRZXWGCTKUQSBNMHL' }

const charToIndex = c => c.charCodeAt(0) - 65
const indexToChar = i => String.fromCharCode((i%26)+65)

class Rotor {
  constructor(wiring, notch, ring=0, position='A'){
    this.wiring = wiring
    this.notch = notch
    this.ring = (ring||0) % 26
    this.position = position
  }
  step(){ this.position = indexToChar((charToIndex(this.position)+1)%26) }
  atNotch(){ return this.notch.includes(this.position) }
  encodeForward(c){
    const i = (charToIndex(c) + charToIndex(this.position) - this.ring + 26) %26
    const wired = this.wiring[i]
    const o = indexToChar((charToIndex(wired) - charToIndex(this.position) + this.ring +26)%26)
    return o
  }
  encodeBackward(c){
    const i = (charToIndex(c) + charToIndex(this.position) - this.ring +26)%26
    const wiredIndex = this.wiring.indexOf(indexToChar(i))
    const o = indexToChar((wiredIndex - charToIndex(this.position) + this.ring +26)%26)
    return o
  }
}

class Reflector { constructor(w){ this.w=w } reflect(c){ return this.w[charToIndex(c)] } }

class Plugboard { constructor(pairs=[]){ this.map = {}; for(let i=0;i<26;i++) this.map[indexToChar(i)]=indexToChar(i); pairs.forEach(p=>{ if(p.length===2){ this.map[p[0]]=p[1]; this.map[p[1]]=p[0] }}) }
  swap(c){ return this.map[c]||c }
}

function makeMachine(rotorNames, rings, positions, reflectorName, plugPairs){
  const rotors = []
  for(let i=0;i<rotorNames.length;i++){
    const name = rotorNames[i]
    const info = ROTOR_WIRINGS[name]
    const ring = (rings && rings[i]) ? charToIndex(rings[i]) : 0
    const pos = (positions && positions[i]) ? positions[i] : 'A'
    rotors.push(new Rotor(info.w, info.notch, ring, pos))
  }
  const refl = new Reflector(REFLECTOR_WIRINGS[reflectorName] || REFLECTOR_WIRINGS['B'])
  const plug = new Plugboard(plugPairs)
  return {rotors, refl, plug}
}

function stepRotors(rotors){
  const n = rotors.length
  if(n===0) return
  const at = rotors.map(r=>r.atNotch())
  const toStep = new Array(n).fill(false)
  toStep[n-1]=true
  for(let i=n-1;i>0;i--){ if(at[i]){ toStep[i]=true; toStep[i-1]=true } }
  for(let i=0;i<n;i++) if(toStep[i]) rotors[i].step()
}

function encryptChar(c, rotors, reflector, plugboard){
  if(!/[A-Za-z]/.test(c)) return c
  let ch = c.toUpperCase()
  stepRotors(rotors)
  ch = plugboard.swap(ch)
  for(let i=rotors.length-1;i>=0;i--) ch = rotors[i].encodeForward(ch)
  ch = reflector.reflect(ch)
  for(let i=0;i<rotors.length;i++) ch = rotors[i].encodeBackward(ch)
  ch = plugboard.swap(ch)
  return ch
}

function processText(text, rotors, reflector, plugboard){
  return text.split('').map(ch=>encryptChar(ch, rotors, reflector, plugboard)).join('')
}

function generateRandomKey(num_rotors=3, plugpairs=3){
  const pool = Object.keys(ROTOR_WIRINGS)
  const rotors = []
  for(let i=0;i<num_rotors;i++) rotors.push(pool[Math.floor(Math.random()*pool.length)])
  const randLetter = ()=> indexToChar(Math.floor(Math.random()*26))
  const rings = Array.from({length:num_rotors}, randLetter).join('')
  const positions = Array.from({length:num_rotors}, randLetter).join('')
  const reflector = Object.keys(REFLECTOR_WIRINGS)[0]
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
  for(let i=letters.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [letters[i],letters[j]]=[letters[j],letters[i]] }
  const plugboard=[]
  for(let i=0;i<Math.min(plugpairs,13);i++){ plugboard.push(letters[i*2]+letters[i*2+1]) }
  return {rotors, rings, positions, reflector, plugboard}
}

// 旧的全局默认密钥保留为回退（不常用）
const DEFAULT_KEY = {"rotors":["II","I","VIII"],"rings":"JHT","positions":"PIF","reflector":"C","plugboard":["QI","CS","XL","FH"]}

// --- 前端逻辑：优先调用后端，后端不可用时回退到本地实现 ---
async function tryBackendEncrypt(payload){
  try{
    const res = await fetch('/api/encrypt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
    if(!res.ok) throw new Error('no backend')
    return await res.json()
  }catch(e){ return null }
}

document.addEventListener('DOMContentLoaded', ()=>{
  const $=id=>document.getElementById(id)
  const textEl = $('text'), resEl = $('result'), keyEl = $('keyjson')

  // 从表单当前值构造密钥对象（用于当密钥框为空时作为默认）
  function buildKeyFromForm(){
    const rotors = ($('rotors').value||'').split(',').map(s=>s.trim()).filter(Boolean)
    const rings = ($('rings').value||'')
    const positions = ($('positions').value||'')
    const reflector = ($('reflector').value||'B')
    const plugboard = ($('plug').value||'').split(' ').filter(Boolean)
    return {rotors, rings, positions, reflector, plugboard}
  }

  // 当 keyjson 为空或无法解析时，使用表单生成的密钥作为默认
  function getKeyOrDefaultLocal(keyText){
    if(!keyText || keyText.trim()===''){ resEl.value='密钥为空，已使用表单默认密钥'; return buildKeyFromForm() }
    try{ return JSON.parse(keyText) }catch(e){ resEl.value='密钥解析失败，已使用表单默认密钥'; return buildKeyFromForm() }
  }

  // 页面加载时用表单当前值填充 keyjson，保持同步
  keyEl.value = JSON.stringify(buildKeyFromForm(), null, 2)
  // 当表单字段变化时同步更新 keyjson（让密钥默认随表单改变）
  ;['rotors','rings','positions','reflector','plug'].forEach(id=>{
    const el = $(id)
    if(!el) return
    el.addEventListener('input', ()=>{ keyEl.value = JSON.stringify(buildKeyFromForm(), null, 2) })
  })

  $('btn_encrypt').addEventListener('click', async ()=>{
    const payload = buildPayload()
    const backend = await tryBackendEncrypt(payload)
    if(backend && backend.ciphertext){ resEl.value = backend.ciphertext; keyEl.value = JSON.stringify(backend.key); return }
    // 本地实现
    const rotors = payload.rotors.split(',').map(s=>s.trim()).filter(Boolean)
    const plugpairs = (payload.plugboard||[])
    const machine = makeMachine(rotors, payload.rings, payload.positions, payload.reflector, plugpairs.map(p=>[p[0],p[1]]))
    const ct = processText(payload.text, machine.rotors, machine.refl, machine.plug)
    resEl.value = ct
    keyEl.value = JSON.stringify({rotors:rotors, rings:payload.rings, positions:payload.positions, reflector:payload.reflector, plugboard:payload.plugboard})
  })

  $('btn_decrypt').addEventListener('click', async ()=>{
    const key = getKeyOrDefaultLocal(keyEl.value)
    const text = textEl.value
    // 尝试后端
    try{
      const res = await fetch('/api/decrypt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text, key})})
      if(res.ok){ const j=await res.json(); resEl.value=j.plaintext; return }
    }catch(e){}
    // 本地解密（同加密）
    const rotors = (key.rotors||[])
    const plugpairs = (key.plugboard||[])
    const machine = makeMachine(rotors, key.rings||'', key.positions||'', key.reflector||'B', plugpairs.map(p=>[p[0],p[1]]))
    const pt = processText(text, machine.rotors, machine.refl, machine.plug)
    resEl.value = pt
  })

  $('btn_gen').addEventListener('click', ()=>{
    const k = generateRandomKey(3,3)
    // 同步更新表单字段以匹配随机密钥
    if(k.rotors && k.rotors.length) $('rotors').value = k.rotors.join(',')
    if(k.rings) $('rings').value = k.rings
    if(k.positions) $('positions').value = k.positions
    if(k.reflector) $('reflector').value = k.reflector
    if(k.plugboard) $('plug').value = (k.plugboard||[]).join(' ')
    keyEl.value = JSON.stringify(k, null, 2)
    resEl.value = '已生成随机密钥，并同步表单'
  })

  async function copyResult(){
    const text = resEl.value || ''
    const copyButton = $('btn_copy')
    if(!text){
      copyButton.textContent = '没有可复制内容'
      setTimeout(()=>{ copyButton.textContent = '复制结果' }, 1500)
      return
    }

    let copied = false
    if(navigator.clipboard && window.isSecureContext){
      try{
        await navigator.clipboard.writeText(text)
        copied = true
      }catch(e){}
    }

    // Android WebView may not expose navigator.clipboard, so use the legacy DOM fallback.
    if(!copied){
      const fallback = document.createElement('textarea')
      fallback.value = text
      fallback.setAttribute('readonly', '')
      fallback.style.position = 'fixed'
      fallback.style.opacity = '0'
      document.body.appendChild(fallback)
      fallback.focus()
      fallback.select()
      fallback.setSelectionRange(0, fallback.value.length)
      try{ copied = document.execCommand('copy') }catch(e){}
      document.body.removeChild(fallback)
    }

    copyButton.textContent = copied ? '已复制' : '复制失败，请长按结果'
    setTimeout(()=>{ copyButton.textContent = '复制结果' }, 1500)
  }

  $('btn_copy').addEventListener('click', copyResult)

  function buildPayload(){
    return {text:textEl.value, rotors:$('rotors').value, rings:$('rings').value, positions:$('positions').value, reflector:$('reflector').value, plugboard: ($('plug').value||'').split(' ').filter(Boolean)}
  }

  if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{})
})
