// 기상청 육상 예보 중계 (단기예보 / 중기예보)
// src=dg : 공공데이터포털(DATA_KEY), src=hub : 기상청 API허브(KMA_KEY)
export const config = { maxDuration: 20 };
const OPS = {
  ncst: ['VilageFcstInfoService_2.0', 'getUltraSrtNcst'],
  ufcst: ['VilageFcstInfoService_2.0', 'getUltraSrtFcst'],
  vfcst: ['VilageFcstInfoService_2.0', 'getVilageFcst'],
  midland: ['MidFcstInfoService', 'getMidLandFcst'],
  midta: ['MidFcstInfoService', 'getMidTa'],
};
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const op = OPS[String(req.query.op || '')];
  if (!op) return res.status(400).json({ error: 'op must be one of ' + Object.keys(OPS).join(',') });
  const src = req.query.src === 'hub' ? 'hub' : 'dg';
  const key = src === 'hub' ? process.env.KMA_KEY : process.env.DATA_KEY;
  if (!key) return res.status(500).json({ error: 'key not set' });
  const q = new URLSearchParams();
  for (const k of ['base_date', 'base_time', 'nx', 'ny', 'numOfRows', 'pageNo', 'regId', 'tmFc']) if (req.query[k] != null) q.set(k, String(req.query[k]));
  q.set('dataType', 'JSON');
  if (!q.get('numOfRows')) q.set('numOfRows', '1000');
  let base;
  if (src === 'hub') { q.set('authKey', key); base = 'https://apihub.kma.go.kr/api/typ02/openApi/' + op[0] + '/' + op[1]; }
  else { q.set('serviceKey', key); base = 'https://apis.data.go.kr/1360000/' + op[0] + '/' + op[1]; }
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 11000);
  try {
    const r = await fetch(base + '?' + q.toString(), { signal: ac.signal });
    const text = await r.text();
    clearTimeout(timer);
    const ok = r.ok && /"resultCode"\s*:\s*"00"/.test(text);
    res.setHeader('Cache-Control', ok ? 's-maxage=600, stale-while-revalidate=1800' : 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(r.status).send(text);
  } catch (e) {
    clearTimeout(timer);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(504).json({ error: e.name === 'AbortError' ? 'upstream timeout' : 'upstream failed' });
  }
}
