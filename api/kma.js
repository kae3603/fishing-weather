// 기상청 API허브 해양 관측(부이 등) 중계 (Vercel 서버리스 함수)
// 인증키는 Vercel 환경변수 KMA_KEY 에만 저장합니다.
export const config = { maxDuration: 30 };
const ALLOW = ['sea_obs.php', 'kma_buoy.php', 'kma_buoy2.php', 'stn_inf.php'];
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (!process.env.KMA_KEY) return res.status(500).json({ error: 'KMA_KEY not set' });
  const ep = String(req.query.ep || 'sea_obs.php');
  if (!ALLOW.includes(ep)) return res.status(400).json({ error: 'endpoint not allowed' });
  const q = new URLSearchParams();
  for (const k of ['tm', 'tm1', 'tm2', 'stn', 'help', 'disp', 'inf']) if (req.query[k] != null) q.set(k, String(req.query[k]));
  q.set('authKey', process.env.KMA_KEY);
  try {
    const r = await fetch('https://apihub.kma.go.kr/api/typ01/url/' + ep + '?' + q.toString());
    const buf = Buffer.from(await r.arrayBuffer());
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { text = new TextDecoder('euc-kr').decode(buf); }
    res.setHeader('Cache-Control', ep === 'stn_inf.php' ? 's-maxage=86400' : 's-maxage=600, stale-while-revalidate=1800');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(r.status).send(text);
  } catch (e) {
    return res.status(502).json({ error: 'upstream failed' });
  }
}
