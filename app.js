const el = id => document.getElementById(id)
const zh = document.documentElement.lang === 'zh-CN'
const t = (en,cn) => zh ? cn : en
const prices = JSON.parse(el('rates').textContent)
const localFile = location.protocol === 'file:'
const form = el('work')
const fields = ['daily','input','output','base','a','b','c','first','second'].map(el)
let current, snapshot

function load(key, values = presets[key]) {
  bill(prices,key,values)
  current = key
  document.querySelectorAll('[data-preset]').forEach(button =>
    button.setAttribute('aria-pressed', button.dataset.preset === key))
  form.dataset.mode = key
  const group = el(key === 'video' ? 'movies' : 'texts')
  fields.forEach((field,i) => {
    if (field.tagName === 'SELECT') field.replaceChildren(group.content.cloneNode(true))
    field.value = values[i]
  })
  el('input').max = key === 'video' ? 3600 : 100000
  el('output').disabled = key === 'video'
  render()
}

function render() {
  el('copy').hidden = true
  el('shareLabel').textContent = localFile ? t('Copy settings · local file','复制设置 · 本地文件') : t('Copy bill link','复制账单链接')
  const values = fields.map(f => f.tagName === 'SELECT' ? f.value : f.valueAsNumber)
  let result
  try { result = bill(prices,current,values) } catch {
    el('error').hidden = false
    el('result').hidden = true
    el('share').disabled = true
    el('remaining').textContent = '—'
    el('language').hash = ''
    return
  }
  snapshot = 'bill=' + [current, ...values].join(',')
  el('language').hash = snapshot
  el('error').hidden = true
  el('result').hidden = false
  el('share').disabled = false
  const {single,mixed,parts,shares,delta,percent} = result
  el('remaining').textContent = shares[2] + '%'
  el('single').textContent = money(single)
  el('mixed').textContent = money(mixed)
  el('total').textContent = money(mixed)
  el('difference').textContent = (delta < 0 ? t('Extra ','多花 ') : t('Save ','节省 ')) +
    money(Math.abs(delta)) + '  ·  ' + Math.abs(percent).toFixed(1) + '%'
  el('difference').classList.toggle('extra',delta < 0)
  const width = n => n / (Math.max(single,mixed) || 1) * 100 + '%'
  el('bar').style.width = width(single)
  parts.forEach((n,i) => {
    el('part'+i).style.width = width(n)
    el('name'+i).textContent = fields[i+4].selectedOptions[0].text
    el('pct'+i).textContent = shares[i]+'%'
    el('cost'+i).textContent = money(n)
  })
}

if (location.hash.startsWith('#bill=')) {
  const [key,...args] = location.hash.slice(6).split(',')
  try {
    load(key,args.map((v,i) => i >= 3 && i <= 6 ? v : /^\d+$/.test(v) ? Number(v) : NaN))
  } catch {
    load('code')
    el('badLink').hidden = false
  }
} else load('code')

function edit() {
  if (location.hash) history.replaceState(null,'',location.href.split('#')[0])
  el('badLink').hidden = true
}
form.oninput = () => { edit(); render() }
document.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => { edit(); load(b.dataset.preset) })
el('reset').onclick = () => { edit(); load(current) }
el('share').onclick = async () => {
  const url = new URL(location.href)
  url.search = ''
  url.hash = snapshot
  const link = localFile ? url.hash : url.href
  try {
    await navigator.clipboard.writeText(link)
    el('shareLabel').textContent = localFile ? t('Settings copied','设置已复制') : t('Link copied','链接已复制')
  } catch {
    el('copy').hidden = false
    el('copy').value = link
    el('copy').select()
    el('shareLabel').textContent = t('Copy the selected text','请复制选中的内容')
  }
}
