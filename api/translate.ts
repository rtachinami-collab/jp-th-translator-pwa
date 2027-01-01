interface Req {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface Res {
  status(code: number): Res;
  setHeader(name: string, value: string): void;
  json(body: unknown): void;
  end(): void;
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const rawQ = req.query?.q;
  const rawSl = req.query?.sl;
  const rawTl = req.query?.tl;

  const q = Array.isArray(rawQ) ? rawQ[0] : rawQ;
  const sl = Array.isArray(rawSl) ? rawSl[0] : rawSl;
  const tl = Array.isArray(rawTl) ? rawTl[0] : rawTl;

  if (!q || !sl || !tl) {
    res.status(400).json({ error: 'Missing q, sl, or tl parameter' });
    return;
  }

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sl
    )}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(q)}`;

    const upstream = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      },
    });

    if (!upstream.ok) {
      res.status(upstream.status).json({ error: `Upstream error ${upstream.status}` });
      return;
    }

    const data = (await upstream.json()) as unknown[];
    const segments = Array.isArray(data?.[0]) ? (data[0] as unknown[][]) : [];
    const translatedText = segments
      .map((seg) => (typeof seg?.[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim();

    if (!translatedText) {
      res.status(502).json({ error: 'Empty translation response' });
      return;
    }

    res.status(200).json({ translatedText, provider: 'google' });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Translation proxy failed',
    });
  }
}
