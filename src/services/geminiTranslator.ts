import type { Language, ThaiPoliteness } from '../types';

export interface TranslationResult {
  originalText: string;
  translatedText: string;
  thaiKatakana: string;
  isEmpty?: boolean;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    message?: string;
    code?: number;
  };
}

function getPolitenessInstruction(politeness: ThaiPoliteness): string {
  switch (politeness) {
    case 'male':
      return 'タイ語の語尾には自然な男性の丁寧語「ครับ（カップ）」を適宜使ってください。';
    case 'female':
      return 'タイ語の語尾には自然な女性の丁寧語「ค่ะ / คะ（カー / カ）」を適宜使ってください。';
    case 'neutral':
    default:
      return 'タイ語は相手に失礼のない自然で親しみやすい会話調（必要に応じてครับ/ค่ะを使用）にしてください。';
  }
}

function buildPrompt(sourceLang: Language, politeness: ThaiPoliteness): string {
  const direction =
    sourceLang === 'ja'
      ? '話者は「日本語」で話しています。日本語を正確に文字起こしし、自然な会話調の「タイ語」に翻訳してください。'
      : '話者は「タイ語」で話しています。タイ語を正確に文字起こしし、自然な会話調の「日本語」に翻訳してください。';

  return `あなたはポケトークのような高精度リアルタイム通訳AIです。
${direction}
${getPolitenessInstruction(politeness)}

以下のJSON形式のみで出力してください（マークダウン記法や説明文は一切不要です）：
{
  "originalText": "文字起こしした原文（無音や聞き取れない場合は空文字）",
  "translatedText": "自然でネイティブな会話調の翻訳文（無音の場合は空文字）",
  "thaiKatakana": "タイ語部分（原文または訳文のタイ語）の、日本人がそのまま声に出して通じるカタカナ発音ガイド。長音は「ー」、単語の区切りは半角スペースで読みやすく表記（例: コープクン マーク カップ）",
  "isEmpty": false
}

ルール:
- 音声が無音、雑音のみ、または発話が認識できない場合は isEmpty を true にしてください。
- 翻訳は直訳を避け、現地の日常会話や旅行でそのまま使える自然な言い回しにしてください。
- thaiKatakana は必ずタイ語の文に対応するカタカナ発音を記載してください。`;
}

function parseJsonResponse(rawText: string): TranslationResult {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsed = JSON.parse(cleaned) as Partial<TranslationResult>;
  return {
    originalText: (parsed.originalText ?? '').trim(),
    translatedText: (parsed.translatedText ?? '').trim(),
    thaiKatakana: (parsed.thaiKatakana ?? '').trim(),
    isEmpty: Boolean(parsed.isEmpty) || !parsed.originalText?.trim(),
  };
}

export async function translateAudioWithGemini(params: {
  base64Audio: string;
  mimeType: string;
  sourceLang: Language;
  apiKey: string;
  model: string;
  politeness: ThaiPoliteness;
}): Promise<TranslationResult> {
  const { base64Audio, mimeType, sourceLang, apiKey, model, politeness } = params;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const body = {
    contents: [
      {
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Audio,
            },
          },
          {
            text: buildPrompt(sourceLang, politeness),
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = (await response.json()) as GeminiResponse;

  if (!response.ok) {
    const errMsg = data.error?.message || `APIエラー (${response.status})`;
    if (response.status === 400 || response.status === 403) {
      throw new Error(`APIキーまたは設定を確認してください: ${errMsg}`);
    }
    throw new Error(errMsg);
  }

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('AIから翻訳結果を取得できませんでした。もう一度お試しください。');
  }

  const result = parseJsonResponse(text);
  if (result.isEmpty) {
    throw new Error('音声を認識できませんでした。マイクに近づいてもう一度お話しください。');
  }

  return result;
}

export async function translateTextWithGemini(params: {
  text: string;
  sourceLang: Language;
  apiKey: string;
  model: string;
  politeness: ThaiPoliteness;
}): Promise<TranslationResult> {
  const { text, sourceLang, apiKey, model, politeness } = params;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const body = {
    contents: [
      {
        parts: [
          {
            text: `${buildPrompt(sourceLang, politeness)}\n\n入力テキスト: ${text}`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = (await response.json()) as GeminiResponse;
  if (!response.ok) {
    throw new Error(data.error?.message || `APIエラー (${response.status})`);
  }

  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) {
    throw new Error('AIから翻訳結果を取得できませんでした。');
  }

  return parseJsonResponse(raw);
}

// Realistic demo samples so the user can test the full Pocketalk experience without an API key
const DEMO_JP_TO_TH: TranslationResult[] = [
  {
    originalText: 'すみません、パッタイを1つください。辛さは控えめでお願いします。',
    translatedText: 'ขอโทษครับ เอาผัดไทย 1 ที่ครับ ขอเผ็ดน้อยนะครับ',
    thaiKatakana: 'コートート カップ アオ パッタイ ヌン ティー カップ コー ペット ノーイ ナ カップ',
  },
  {
    originalText: 'お会計をお願いします。クレジットカードは使えますか？',
    translatedText: 'เก็บเงินด้วยครับ รับบัตรเครดิตไหมครับ',
    thaiKatakana: 'ケップ グン ドゥアイ カップ ラップ バット クレーディット マイ カップ',
  },
  {
    originalText: 'この近くに美味しいマンゴースティッキーライスのお店はありますか？',
    translatedText: 'แถวนี้มีร้านข้าวเหนียวมะม่วงอร่อยๆ ไหมครับ',
    thaiKatakana: 'テーオ ニー ミー ラーン カオニアオ マムアン アロイ アロイ マイ カップ',
  },
  {
    originalText: 'ありがとうございます！すごく美味しかったです。',
    translatedText: 'ขอบคุณมากครับ อร่อยมากๆ เลยครับ',
    thaiKatakana: 'コープクン マーク カップ アロイ マーク マーク ルーイ カップ',
  },
];

const DEMO_TH_TO_JP: TranslationResult[] = [
  {
    originalText: 'ยินดีต้อนรับครับ กี่ท่านครับ เชิญนั่งด้านในได้เลยครับ',
    translatedText: 'いらっしゃいませ！何名様ですか？どうぞ奥のお席へおかけください。',
    thaiKatakana: 'インディー トーンラップ カップ ギー ターン カップ チューン ナン ダーン ナイ ダイ ルーイ カップ',
  },
  {
    originalText: 'ทั้งหมด 240 บาทครับ จ่ายเงินสดหรือสแกนคิวอาร์โค้ดก็ได้ครับ',
    translatedText: '合計で240バーツになります。現金でもQRコード決済でも大丈夫ですよ。',
    thaiKatakana: 'タンモット ソーンローイ シーシップ バート カップ ジャーイ グン ソット ルー スケーン キューアーコード ゴ ダーイ カップ',
  },
  {
    originalText: 'เดินตรงไปประมาณ 5 นาที แล้วเลี้ยวซ้ายตรงเซเว่นครับ',
    translatedText: 'まっすぐ5分ほど歩いて、セブンイレブンのところを左に曲がってください。',
    thaiKatakana: 'ドゥーン トロン パイ プラマーン ハー ナーティー レーオ リアオ サーイ トロン セーウェン カップ',
  },
];

let demoJaIndex = 0;
let demoThIndex = 0;

export async function runDemoTranslation(
  sourceLang: Language
): Promise<TranslationResult> {
  await new Promise((r) => setTimeout(r, 750));
  if (sourceLang === 'ja') {
    const item = DEMO_JP_TO_TH[demoJaIndex % DEMO_JP_TO_TH.length];
    demoJaIndex += 1;
    return item;
  }
  const item = DEMO_TH_TO_JP[demoThIndex % DEMO_TH_TO_JP.length];
  demoThIndex += 1;
  return item;
}
