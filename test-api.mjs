const res = await fetch('http://localhost:3001/api/v1/outline/generate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    summaryData: {
      theme: 'AI技术发展',
      audience: '技术团队',
      duration: '10分钟',
      keyPoints: ['AI历史', '当前趋势'],
    },
    style: '专业商务',
  }),
})
const data = await res.json()
console.log('Status:', res.status)
console.log(JSON.stringify(data, null, 2).substring(0, 2000))
