const presets = {
  code: [120, 12000, 2000, 'opus', 'lite', 'sol', 'opus', 40, 45],
  content: [60, 6500, 1800, 'sonnet', 'deep', 'lite', 'sonnet', 45, 35],
  chat: [1500, 1800, 350, 'sol', 'haiku', 'deep', 'sol', 60, 30],
  video: [12, 8, 0, 'veo', 'quick', 'seedflash', 'veo', 40, 35]
}

function cost(model, count, input, output) {
  return model.second ? count * input * model.second :
    count * (input * model.input + output * model.output) / 1e6
}

function bill(prices, key, values) {
  const [daily, input, output, base, a, b, c, first, second] = values
  const video = key === 'video'
  if (!Object.hasOwn(presets, key) || values.length !== 9 ||
      ![daily, input, output, first, second].every(n => Number.isInteger(n) && n >= 0) ||
      daily > 1e6 || input > (video ? 3600 : 100000) || output > (video ? 0 : 100000) ||
      first + second > 100 || ![base,a,b,c].every(id => Object.hasOwn(prices,id) &&
        !prices[id].discontinued && prices[id].unit.startsWith('USD/') && !!prices[id].second === video)) throw RangeError('Invalid workload')
  const shares = [first, second, 100 - first - second]
  const monthly = id => cost(prices[id], daily * 30, input, output)
  const single = monthly(base)
  const parts = [a,b,c].map((id,i) => monthly(id) * shares[i] / 100)
  const mixed = parts.reduce((sum,n) => sum + n)
  const delta = Math.abs(single - mixed) < 1e-9 ? 0 : single - mixed
  return {single, mixed, parts, shares, delta, percent: single ? delta / single * 100 : 0}
}

function money(n) {
  return n.toLocaleString('en-US',{style:'currency', currency:'USD',maximumFractionDigits:n && n < .01 ? 6 : 2})
}

if (typeof module !== 'undefined') module.exports = {presets, cost, bill, money}
