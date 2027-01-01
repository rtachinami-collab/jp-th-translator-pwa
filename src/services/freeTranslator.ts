import type { Language, ThaiPoliteness } from '../types';
import type { TranslationResult } from './geminiTranslator';
import { thaiToKatakana } from './thaiKatakana';

interface MyMemoryMatch {
  translation?: string;
  'created-by'?: string;
  quality?: number | string;
  match?: number;
}

interface MyMemoryResponse {
  responseStatus?: number;
  responseDetails?: string;
  responseData?: {
    translatedText?: string;
  };
  matches?: MyMemoryMatch[];
}

// Instant, natural conversational phrase book for common greetings & travel phrases
const JP_TO_TH_PHRASES: Record<string, string> = {
  こんにちは: 'สวัสดีครับ/ค่ะ',
  こんばんは: 'สวัสดีครับ/ค่ะ',
  おはよう: 'สวัสดีตอนเช้าครับ/ค่ะ',
  おはようございます: 'สวัสดีตอนเช้าครับ/ค่ะ',
  ありがとう: 'ขอบคุณครับ/ค่ะ',
  ありがとうございます: 'ขอบคุณมากครับ/ค่ะ',
  ありがとうございました: 'ขอบคุณมากครับ/ค่ะ',
  すみません: 'ขอโทษครับ/ค่ะ',
  ごめんなさい: 'ขอโทษครับ/ค่ะ',
  さようなら: 'ลาก่อนครับ/ค่ะ',
  またね: 'เจอกันใหม่นะครับ/คะ',
  はい: 'ครับ/ค่ะ',
  いいえ: 'ไม่ครับ/ค่ะ',
  大丈夫です: 'ไม่เป็นไรครับ/ค่ะ',
  大丈夫: 'ไม่เป็นไรครับ/ค่ะ',
  おいしい: 'อร่อยครับ/ค่ะ',
  おいしいです: 'อร่อยมากครับ/ค่ะ',
  美味しい: 'อร่อยครับ/ค่ะ',
  美味しいです: 'อร่อยมากครับ/ค่ะ',
  いくらですか: 'ราคาเท่าไหร่ครับ/คะ',
  お会計をお願いします: 'เก็บเงินด้วยครับ/ค่ะ',
  お会計お願いします: 'เก็บเงินด้วยครับ/ค่ะ',
  トイレはどこですか: 'ห้องน้ำอยู่ที่ไหนครับ/คะ',
  辛くしないでください: 'ขอไม่เผ็ดนะครับ/คะ',
  辛さ控えめでお願いします: 'ขอเผ็ดน้อยนะครับ/คะ',
  わかりました: 'เข้าใจแล้วครับ/ค่ะ',
  わかりません: 'ไม่เข้าใจครับ/ค่ะ',
  助けてください: 'ช่วยด้วยครับ/ค่ะ',
};

const TH_TO_JP_PHRASES: Record<string, string> = {
  สวัสดี: 'こんにちは',
  สวัสดีครับ: 'こんにちは',
  สวัสดีค่ะ: 'こんにちは',
  ขอบคุณ: 'ありがとうございます',
  ขอบคุณครับ: 'ありがとうございます',
  ขอบคุณค่ะ: 'ありがとうございます',
  ขอบคุณมาก: '本当にありがとうございます',
  ขอบคุณมากครับ: '本当にありがとうございます',
  ขอบคุณมากค่ะ: '本当にありがとうございます',
  ขอโทษ: 'すみません',
  ขอโทษครับ: 'すみません',
  ขอโทษค่ะ: 'すみません',
  ไม่เป็นไร: '大丈夫ですよ',
  ไม่เป็นไรครับ: '大丈夫ですよ',
  ไม่เป็นไรค่ะ: '大丈夫ですよ',
  อร่อย: '美味しいです',
  อร่อยมาก: 'すごく美味しいです',
};

function normalizeLookup(text: string): string {
  return text.trim().replace(/[。、！!？?.\s]+$/g, '');
}

function applyThaiPoliteness(text: string, politeness: ThaiPoliteness): string {
  const particle = politeness === 'female' ? 'ค่ะ' : 'ครับ';
  const qParticle = politeness === 'female' ? 'คะ' : 'ครับ';
  return text
    .replace(/ครับ\s*\/\s*ค่ะ/g, particle)
    .replace(/ค่ะ\s*\/\s*ครับ/g, particle)
    .replace(/ครับ\s*\/\s*คะ/g, qParticle)
    .replace(/คะ\s*\/\s*ครับ/g, qParticle)
    .trim();
}

async function tryGoogleProxy(
  text: string,
  sl: Language,
  tl: Language
): Promise<string | null> {
  try {
    const url = `/api/translate?q=${encodeURIComponent(text)}&sl=${sl}&tl=${tl}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as { translatedText?: string };
    return data.translatedText?.trim() || null;
  } catch {
    return null;
  }
}

async function translateWithMyMemory(
  text: string,
  sl: Language,
  tl: Language
): Promise<string> {
  const langPair = `${sl}|${tl}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text
  )}&langpair=${encodeURIComponent(langPair)}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`翻訳APIエラー (${response.status})`);
  }

  const data = (await response.json()) as MyMemoryResponse;
  if (data.responseStatus === 403 || data.responseStatus === 429) {
    throw new Error(
      '無料翻訳の回数制限に達しました。少し時間を置いて再度お試しください。'
    );
  }

  // Prefer Neural MT ("MT!") or MateCat over Wikipedia/crowdsourced dictionary entries
  const matches = Array.isArray(data.matches) ? data.matches : [];
  const mtMatch = matches.find(
    (m) => m['created-by'] === 'MT!' && m.translation?.trim()
  );
  if (mtMatch?.translation) {
    return mtMatch.translation.trim();
  }

  const cleanMatch = matches.find((m) => {
    const creator = (m['created-by'] ?? '').toLowerCase();
    return (
      m.translation?.trim() &&
      !creator.includes('wikipedia') &&
      !creator.includes('public_corpora')
    );
  });
  if (cleanMatch?.translation) {
    return cleanMatch.translation.trim();
  }

  const fallback = (data.responseData?.translatedText ?? '').trim();
  if (!fallback) {
    throw new Error('翻訳結果を取得できませんでした。もう一度お試しください。');
  }
  return fallback;
}

export async function translateTextFree(params: {
  text: string;
  sourceLang: Language;
  politeness: ThaiPoliteness;
}): Promise<TranslationResult> {
  const originalText = params.text.trim();
  if (!originalText) {
    throw new Error('音声を認識できませんでした。もう一度お話しください。');
  }

  const targetLang: Language = params.sourceLang === 'ja' ? 'th' : 'ja';
  const lookupKey = normalizeLookup(originalText);

  // 1. Instant conversational phrase book match
  let translatedText =
    params.sourceLang === 'ja'
      ? JP_TO_TH_PHRASES[lookupKey] ?? ''
      : TH_TO_JP_PHRASES[lookupKey] ?? '';

  // 2. Primary: Google Translate via Vercel Serverless Function (/api/translate)
  if (!translatedText) {
    const googleText = await tryGoogleProxy(
      originalText,
      params.sourceLang,
      targetLang
    );
    if (googleText) {
      translatedText = googleText;
    }
  }

  // 3. Fallback: Smart MyMemory (filtering out Wikipedia dictionary entries)
  if (!translatedText) {
    translatedText = await translateWithMyMemory(
      originalText,
      params.sourceLang,
      targetLang
    );
  }

  if (targetLang === 'th') {
    translatedText = applyThaiPoliteness(translatedText, params.politeness);
  }

  const thaiSentence = targetLang === 'th' ? translatedText : originalText;
  const thaiKatakana = thaiToKatakana(thaiSentence);

  return {
    originalText,
    translatedText,
    thaiKatakana,
  };
}
