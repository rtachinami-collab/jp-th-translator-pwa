import type { Language, ThaiPoliteness } from '../types';
import type { TranslationResult } from './geminiTranslator';
import { thaiToKatakana } from './thaiKatakana';

interface MyMemoryResponse {
  responseStatus?: number;
  responseDetails?: string;
  responseData?: {
    translatedText?: string;
  };
}

function applyThaiPoliteness(text: string, politeness: ThaiPoliteness): string {
  const particle = politeness === 'female' ? 'ค่ะ' : 'ครับ';
  return text
    .replace(/ครับ\s*\/\s*ค่ะ/g, particle)
    .replace(/ค่ะ\s*\/\s*ครับ/g, particle)
    .replace(/ครับ\s*\/\s*คะ/g, politeness === 'female' ? 'คะ' : 'ครับ')
    .replace(/คะ\s*\/\s*ครับ/g, politeness === 'female' ? 'คะ' : 'ครับ')
    .trim();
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
  const langPair = `${params.sourceLang}|${targetLang}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    originalText
  )}&langpair=${encodeURIComponent(langPair)}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`無料翻訳APIエラー (${response.status})`);
  }

  const data = (await response.json()) as MyMemoryResponse;
  let translatedText = (data.responseData?.translatedText ?? '').trim();

  if (!translatedText || data.responseStatus === 403 || data.responseStatus === 429) {
    throw new Error(
      data.responseDetails ||
        '無料翻訳の回数制限に達したか、翻訳に失敗しました。少し時間を置いて再度お試しください。'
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
