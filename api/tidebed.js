// 국립해양조사원 TideBED 예측 조위 중계 (Vercel 서버리스 함수)
// 인증키는 Vercel 환경변수 DATA_KEY 에만 저장합니다.
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (!process.env.DATA_KEY) return res.status(500).json({ error: 'DATA_KEY not set' });
  const q = new URLSearchParams();
  for (const k of ['lat', 'lot', 'reqDate', 'min', 'numOfRows', 'pageNo']) if (req.query[k]) q.set(k, String(req.query[k]));
  if (!q.get('lat') || !q.get('lot')) return res.status(400).json({ error: 'lat, lot required' });
  q.set('type', 'json');
  q.set('serviceKey', process.env.DATA_KEY);
  try {
    const r = await fetch('https://apis.data.go.kr/1192136/tidebed/GetTidebedApiService?' + q.toString());
    const text = await r.text();
    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(r.status).send(text);
  } catch (e) {
    return res.status(502).json({ error: 'upstream failed' });
  }
}
