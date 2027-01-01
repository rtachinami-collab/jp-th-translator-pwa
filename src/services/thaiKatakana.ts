/**
 * Thai script -> Japanese Katakana pronunciation guide converter.
 * Uses Intl.Segmenter('th') for native Thai word segmentation,
 * a high-frequency conversational dictionary, and a Thai syllable-to-Katakana fallback.
 */

const THAI_WORD_DICT: Record<string, string> = {
  // Greetings & polite particles
  สวัสดี: 'サワッディー',
  ขอบคุณ: 'コープクン',
  ขอบใจ: 'コープジャイ',
  ขอโทษ: 'コートート',
  ไม่เป็นไร: 'マイ ペン ライ',
  ยินดีต้อนรับ: 'インディー トーンラップ',
  ลาก่อน: 'ラー ゴーン',
  เจอกันใหม่: 'ジュー ガン マイ',
  ครับ: 'カップ',
  ค่ะ: 'カー',
  คะ: 'カ',
  นะ: 'ナ',
  นะครับ: 'ナ カップ',
  นะคะ: 'ナ カ',
  จ้ะ: 'ジャ',
  ด้วย: 'ドゥアイ',
  หน่อย: 'ノーイ',
  กรุณา: 'ガルナー',
  เชิญ: 'チューン',

  // Common verbs & expressions
  ขอ: 'コー',
  เอา: 'アオ',
  มี: 'ミー',
  ไม่มี: 'マイ ミー',
  ได้: 'ダーイ',
  ไม่ได้: 'マイ ダーイ',
  ใช่: 'チャイ',
  ไม่ใช่: 'マイ チャイ',
  ไม่: 'マイ',
  ดี: 'ディー',
  มาก: 'マーク',
  มากๆ: 'マーク マーク',
  น้อย: 'ノーイ',
  นิดหน่อย: 'ニット ノーイ',
  ไป: 'パイ',
  มา: 'マー',
  อยู่: 'ユー',
  กิน: 'ギン',
  ดื่ม: 'ドゥーム',
  ซื้อ: 'スー',
  ดู: 'ドゥー',
  ช่วย: 'チュアイ',
  รอ: 'ロー',
  หยุด: 'ユット',
  เดิน: 'ドゥーン',
  นั่ง: 'ナン',
  เลี้ยว: 'リアオ',
  ตรงไป: 'トロン パイ',
  จ่าย: 'ジャーイ',
  รับ: 'ラップ',
  เข้าใจ: 'カオジャイ',
  ไม่เข้าใจ: 'マイ カオジャイ',
  พูด: 'プート',
  ภาษาไทย: 'パーサー タイ',
  ภาษาญี่ปุ่น: 'パーサー イープン',
  ชื่อ: 'チュー',
  ชอบ: 'チョープ',
  รัก: 'ラック',
  อยาก: 'ヤーク',
  ต้องการ: 'トンガーン',
  คิดถึง: 'キットゥン',

  // Question words
  อะไร: 'アライ',
  ที่ไหน: 'ティー ナイ',
  เมื่อไหร่: 'ムアライ',
  ทำไม: 'タムマイ',
  อย่างไร: 'ヤーンライ',
  ยังไง: 'ヤンガイ',
  เท่าไหร่: 'タオライ',
  กี่: 'ギー',
  ไหม: 'マイ',
  หรือ: 'ルー',
  ใคร: 'クライ',

  // Food & restaurant
  อาหาร: 'アハーン',
  อร่อย: 'アロイ',
  เผ็ด: 'ペット',
  ไม่เผ็ด: 'マイ ペット',
  เผ็ดน้อย: 'ペット ノーイ',
  หวาน: 'ワーン',
  เค็ม: 'ケム',
  เปรี้ยว: 'プリアオ',
  ร้อน: 'ローン',
  เย็น: 'イェン',
  น้ำ: 'ナム',
  น้ำเปล่า: 'ナム プラオ',
  น้ำแข็ง: 'ナムケン',
  กาแฟ: 'ガーフェー',
  ชา: 'チャー',
  ชาไทย: 'チャー タイ',
  เบียร์: 'ビア',
  ข้าว: 'カオ',
  ข้าวผัด: 'カオ パット',
  ผัดไทย: 'パッタイ',
  ต้มยำกุ้ง: 'トムヤム クン',
  ส้มตำ: 'ソムタム',
  ข้าวเหนียว: 'カオニアオ',
  มะม่วง: 'マムアン',
  ไก่: 'ガイ',
  หมู: 'ムー',
  เนื้อ: 'ヌア',
  กุ้ง: 'クン',
  ปลา: 'プラー',
  ผัก: 'パック',
  ไข่: 'カイ',
  ผลไม้: 'ポンラマイ',
  จาน: 'ジャーン',
  ชาม: 'チャーム',
  แก้ว: 'ゲーオ',
  ขวด: 'クワット',
  ที่: 'ティー',
  เมนู: 'メヌー',
  เก็บเงิน: 'ケップ グン',
  เช็คบิล: 'チェックビン',
  ร้าน: 'ラーン',
  ร้านอาหาร: 'ラーン アハーン',

  // Shopping & money
  ราคา: 'ラーカー',
  แพง: 'ペーン',
  ถูก: 'トゥーク',
  ลด: 'ロット',
  ลดได้ไหม: 'ロット ダーイ マイ',
  เงิน: 'グン',
  เงินสด: 'グン ソット',
  บัตรเครดิต: 'バット クレーディット',
  บาท: 'バート',
  ทั้งหมด: 'タンモット',
  ฟรี: 'フリー',

  // Travel & directions
  ห้องน้ำ: 'ホンナム',
  โรงแรม: 'ローンレーム',
  สนามบิน: 'サナームビン',
  สถานี: 'サターニー',
  รถไฟ: 'ロットファイ',
  รถไฟฟ้า: 'ロットファイファー',
  แท็กซี่: 'タクシー',
  ตุ๊กตุ๊ก: 'トゥクトゥク',
  ซ้าย: 'サーイ',
  ขวา: 'クワー',
  ตรง: 'トロン',
  ใกล้: 'グライ',
  ไกล: 'グライ',
  แถวนี้: 'テーオ ニー',
  ที่นี่: 'ティー ニー',
  ที่นั่น: 'ティー ナン',
  ด้านใน: 'ダーン ナイ',
  ด้านนอก: 'ダーン ノーク',
  ถนน: 'タノン',
  ซอย: 'ソイ',
  วัด: 'ワット',
  ตลาด: 'タラート',
  ห้าง: 'ハーン',
  โรงพยาบาล: 'ローンパヤバーン',
  ตำรวจ: 'タムルワット',

  // Pronouns & people
  ผม: 'ポム',
  ฉัน: 'チャン',
  คุณ: 'クン',
  เขา: 'カオ',
  เรา: 'ラオ',
  คน: 'コン',
  ท่าน: 'ターン',
  ญี่ปุ่น: 'イープン',
  ไทย: 'タイ',
  เพื่อน: 'プアン',

  // Time & numbers
  วันนี้: 'ワンニー',
  พรุ่งนี้: 'プルンニー',
  เมื่อวาน: 'ムアワーン',
  ตอนนี้: 'トーンニー',
  นาที: 'ナーティー',
  ชั่วโมง: 'チュアモーン',
  วัน: 'ワン',
  ระดับ: 'ラダップ',
  กลาง: 'クラーン',
  ความ: 'クワーム',
  ศูนย์: 'スーン',
  หนึ่ง: 'ヌン',
  สอง: 'ソーン',
  สาม: 'サーム',
  สี่: 'シー',
  ห้า: 'ハー',
  หก: 'ホック',
  เจ็ด: 'ジェット',
  แปด: 'ペート',
  เก้า: 'ガーオ',
  สิบ: 'シップ',
  ยี่สิบ: 'イーシップ',
  ร้อย: 'ローイ',
  พัน: 'パン',
  หมื่น: 'ムーン',
  '1': 'ヌン',
  '2': 'ソーン',
  '3': 'サーム',
  '4': 'シー',
  '5': 'ハー',
  '6': 'ホック',
  '7': 'ジェット',
  '8': 'ペート',
  '9': 'ガーオ',
  '10': 'シップ',
};

// Initial consonant -> romanized onset
const INITIAL_MAP: Record<string, string> = {
  ก: 'k',
  ข: 'kh',
  ฃ: 'kh',
  ค: 'kh',
  ฅ: 'kh',
  ฆ: 'kh',
  ง: 'ng',
  จ: 'j',
  ฉ: 'ch',
  ช: 'ch',
  ซ: 's',
  ฌ: 'ch',
  ญ: 'y',
  ฎ: 'd',
  ฏ: 't',
  ฐ: 'th',
  ฑ: 'th',
  ฒ: 'th',
  ณ: 'n',
  ด: 'd',
  ต: 't',
  ถ: 'th',
  ท: 'th',
  ธ: 'th',
  น: 'n',
  บ: 'b',
  ป: 'p',
  ผ: 'ph',
  ฝ: 'f',
  พ: 'ph',
  ฟ: 'f',
  ภ: 'ph',
  ม: 'm',
  ย: 'y',
  ร: 'r',
  ล: 'l',
  ว: 'w',
  ศ: 's',
  ษ: 's',
  ส: 's',
  ห: 'h',
  ฬ: 'l',
  อ: '',
  ฮ: 'h',
};

// Final consonant -> Katakana coda
const FINAL_MAP: Record<string, string> = {
  ก: 'ック',
  ข: 'ック',
  ค: 'ック',
  ฆ: 'ック',
  ง: 'ン',
  จ: 'ット',
  ช: 'ット',
  ซ: 'ット',
  ญ: 'ン',
  ฎ: 'ット',
  ฏ: 'ット',
  ฐ: 'ット',
  ฑ: 'ット',
  ฒ: 'ット',
  ณ: 'ン',
  ด: 'ット',
  ต: 'ット',
  ถ: 'ット',
  ท: 'ット',
  ธ: 'ット',
  น: 'ン',
  บ: 'ップ',
  ป: 'ップ',
  พ: 'ップ',
  ฟ: 'ップ',
  ภ: 'ップ',
  ม: 'ム',
  ย: 'イ',
  ร: 'ン',
  ล: 'ン',
  ว: 'オ',
  ศ: 'ット',
  ษ: 'ット',
  ส: 'ット',
  ฬ: 'ン',
};

const ONSET_VOWEL_KANA: Record<string, Record<string, string>> = {
  '': { a: 'ア', i: 'イ', u: 'ウ', e: 'エ', o: 'オ', ae: 'エー', ue: 'ウ', ao: 'アオ', ai: 'アイ', am: 'アム' },
  k: { a: 'カ', i: 'キ', u: 'ク', e: 'ケ', o: 'コ', ae: 'ケー', ue: 'ク', ao: 'カオ', ai: 'カイ', am: 'カム' },
  kh: { a: 'カ', i: 'キ', u: 'ク', e: 'ケ', o: 'コ', ae: 'ケー', ue: 'ク', ao: 'カオ', ai: 'カイ', am: 'カム' },
  ng: { a: 'ンガ', i: 'ンギ', u: 'ング', e: 'ンゲ', o: 'ンゴ', ae: 'ンゲー', ue: 'ング', ao: 'ンガオ', ai: 'ンガイ', am: 'ンガム' },
  j: { a: 'ジャ', i: 'ジ', u: 'ジュ', e: 'ジェ', o: 'ジョ', ae: 'ジェー', ue: 'ジュ', ao: 'ジャオ', ai: 'ジャイ', am: 'ジャム' },
  ch: { a: 'チャ', i: 'チ', u: 'チュ', e: 'チェ', o: 'チョ', ae: 'チェー', ue: 'チュ', ao: 'チャオ', ai: 'チャイ', am: 'チャム' },
  s: { a: 'サ', i: 'シ', u: 'ス', e: 'セ', o: 'ソ', ae: 'セー', ue: 'ス', ao: 'サオ', ai: 'サイ', am: 'サム' },
  y: { a: 'ヤ', i: 'イ', u: 'ユ', e: 'イェ', o: 'ヨ', ae: 'イェー', ue: 'ユ', ao: 'ヤオ', ai: 'ヤイ', am: 'ヤム' },
  d: { a: 'ダ', i: 'ディ', u: 'ドゥ', e: 'デ', o: 'ド', ae: 'デー', ue: 'ドゥ', ao: 'ダオ', ai: 'ダイ', am: 'ダム' },
  t: { a: 'タ', i: 'ティ', u: 'トゥ', e: 'テ', o: 'ト', ae: 'テー', ue: 'トゥ', ao: 'タオ', ai: 'タイ', am: 'タム' },
  th: { a: 'タ', i: 'ティ', u: 'トゥ', e: 'テ', o: 'ト', ae: 'テー', ue: 'トゥ', ao: 'タオ', ai: 'タイ', am: 'タム' },
  n: { a: 'ナ', i: 'ニ', u: 'ヌ', e: 'ネ', o: 'ノ', ae: 'ネー', ue: 'ヌ', ao: 'ナオ', ai: 'ナイ', am: 'ナム' },
  b: { a: 'バ', i: 'ビ', u: 'ブ', e: 'ベ', o: 'ボ', ae: 'ベー', ue: 'ブ', ao: 'バオ', ai: 'バイ', am: 'バム' },
  p: { a: 'パ', i: 'ピ', u: 'プ', e: 'ペ', o: 'ポ', ae: 'ペー', ue: 'プ', ao: 'パオ', ai: 'パイ', am: 'パム' },
  ph: { a: 'パ', i: 'ピ', u: 'プ', e: 'ペ', o: 'ポ', ae: 'ペー', ue: 'プ', ao: 'パオ', ai: 'パイ', am: 'パム' },
  f: { a: 'ファ', i: 'フィ', u: 'フ', e: 'フェ', o: 'フォ', ae: 'フェー', ue: 'フ', ao: 'ファオ', ai: 'ファイ', am: 'ファム' },
  m: { a: 'マ', i: 'ミ', u: 'ム', e: 'メ', o: 'モ', ae: 'メー', ue: 'ム', ao: 'マオ', ai: 'マイ', am: 'マム' },
  r: { a: 'ラ', i: 'リ', u: 'ル', e: 'レ', o: 'ロ', ae: 'レー', ue: 'ル', ao: 'ラオ', ai: 'ライ', am: 'ラム' },
  l: { a: 'ラ', i: 'リ', u: 'ル', e: 'レ', o: 'ロ', ae: 'レー', ue: 'ル', ao: 'ラオ', ai: 'ライ', am: 'ラム' },
  w: { a: 'ワ', i: 'ウィ', u: 'ウ', e: 'ウェ', o: 'ウォ', ae: 'ウェー', ue: 'ウ', ao: 'ワオ', ai: 'ワイ', am: 'ワム' },
  h: { a: 'ハ', i: 'ヒ', u: 'フ', e: 'ヘ', o: 'ホ', ae: 'ヘー', ue: 'フ', ao: 'ハオ', ai: 'ハイ', am: 'ハム' },
};

const LEADING_VOWELS = new Set(['เ', 'แ', 'โ', 'ใ', 'ไ']);
const TONE_AND_SILENT = /[่้๊๋็์]/g;

function isThaiConsonant(ch: string): boolean {
  return ch in INITIAL_MAP;
}

function transliterateThaiWord(word: string): string {
  const trimmed = word.trim();
  if (!trimmed) return '';
  if (THAI_WORD_DICT[trimmed]) return THAI_WORD_DICT[trimmed];

  // Strip silent character clusters like การันต์ (X์) and tone marks
  const cleaned = trimmed.replace(/.์/g, '').replace(TONE_AND_SILENT, '');
  if (THAI_WORD_DICT[cleaned]) return THAI_WORD_DICT[cleaned];

  let i = 0;
  let result = '';

  while (i < cleaned.length) {
    let leadVowel = '';
    if (LEADING_VOWELS.has(cleaned[i])) {
      leadVowel = cleaned[i];
      i += 1;
    }

    if (i >= cleaned.length) break;

    const ch = cleaned[i];
    if (!isThaiConsonant(ch)) {
      if (/[0-9a-zA-Z]/.test(ch)) {
        result += ch;
      }
      i += 1;
      continue;
    }

    // Handle leading ห (ho nam) before sonorants
    let onsetChar = ch;
    if (ch === 'ห' && i + 1 < cleaned.length && 'งญนมยรลว'.includes(cleaned[i + 1])) {
      i += 1;
      onsetChar = cleaned[i];
    }

    const onset = INITIAL_MAP[onsetChar] ?? '';
    i += 1;

    // Determine vowel
    let vowelKey = 'a';
    let isLong = false;

    if (leadVowel === 'ไ' || leadVowel === 'ใ') {
      vowelKey = 'ai';
    } else if (leadVowel === 'โ') {
      vowelKey = 'o';
      isLong = true;
    } else if (leadVowel === 'แ') {
      vowelKey = 'ae';
    } else if (leadVowel === 'เ') {
      if (cleaned[i] === 'า') {
        vowelKey = 'ao';
        i += 1;
      } else if (cleaned[i] === 'ี' && cleaned[i + 1] === 'ย') {
        vowelKey = 'i';
        i += 2;
        result += (ONSET_VOWEL_KANA[onset]?.i ?? 'イ') + 'ア';
        continue;
      } else if (cleaned[i] === 'ื' && cleaned[i + 1] === 'อ') {
        vowelKey = 'u';
        i += 2;
        result += (ONSET_VOWEL_KANA[onset]?.u ?? 'ウ') + 'ア';
        continue;
      } else if (cleaned[i] === 'อ') {
        vowelKey = 'o';
        isLong = true;
        i += 1;
      } else {
        vowelKey = 'e';
        isLong = true;
      }
    }

    // Check following/combining vowels
    const next = cleaned[i];
    if (next === 'ะ') {
      vowelKey = leadVowel === 'เ' ? 'e' : 'a';
      isLong = false;
      i += 1;
    } else if (next === 'า') {
      vowelKey = 'a';
      isLong = true;
      i += 1;
    } else if (next === 'ั') {
      vowelKey = 'a';
      isLong = false;
      i += 1;
    } else if (next === 'ิ') {
      vowelKey = 'i';
      isLong = false;
      i += 1;
    } else if (next === 'ี') {
      vowelKey = 'i';
      isLong = true;
      i += 1;
    } else if (next === 'ึ') {
      vowelKey = 'ue';
      isLong = false;
      i += 1;
    } else if (next === 'ื') {
      vowelKey = 'ue';
      isLong = true;
      i += 1;
      if (cleaned[i] === 'อ') i += 1;
    } else if (next === 'ุ') {
      vowelKey = 'u';
      isLong = false;
      i += 1;
    } else if (next === 'ู') {
      vowelKey = 'u';
      isLong = true;
      i += 1;
    } else if (next === 'ำ') {
      vowelKey = 'am';
      isLong = false;
      i += 1;
    } else if (next === 'อ' && !leadVowel) {
      vowelKey = 'o';
      isLong = true;
      i += 1;
    }

    let kana = ONSET_VOWEL_KANA[onset]?.[vowelKey] ?? ONSET_VOWEL_KANA[''][vowelKey];
    if (isLong && !kana.endsWith('ー')) {
      kana += 'ー';
    }

    // Optional final consonant (only if followed by end of word or another leading vowel / consonant without vowel)
    if (
      i < cleaned.length &&
      isThaiConsonant(cleaned[i]) &&
      !LEADING_VOWELS.has(cleaned[i])
    ) {
      const afterFinal = cleaned[i + 1];
      const looksLikeNextSyllable =
        afterFinal && /[ะาัิีึืุูำ]/.test(afterFinal);
      if (!looksLikeNextSyllable && cleaned[i] !== 'อ') {
        const coda = FINAL_MAP[cleaned[i]];
        if (coda) {
          kana += coda;
          i += 1;
        }
      }
    }

    result += kana;
  }

  return result;
}

export function thaiToKatakana(thaiText: string): string {
  const input = thaiText.trim();
  if (!input) return '';

  // Direct full-phrase match
  if (THAI_WORD_DICT[input]) return THAI_WORD_DICT[input];

  // Segment Thai text into words using native Intl.Segmenter when available
  let segments: string[] = [];
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    try {
      const segmenter = new Intl.Segmenter('th', { granularity: 'word' });
      segments = Array.from(segmenter.segment(input), (s) => s.segment);
    } catch {
      segments = input.split(/\s+/);
    }
  } else {
    segments = input.split(/\s+/);
  }

  const parts: string[] = [];
  for (const seg of segments) {
    const t = seg.trim();
    if (!t || /^[,、。.!！?？/()（）\-]+$/.test(t)) continue;
    // Handle repetition mark ๆ
    if (t === 'ๆ' && parts.length > 0) {
      parts.push(parts[parts.length - 1]);
      continue;
    }
    const converted = transliterateThaiWord(t);
    if (converted) {
      parts.push(converted);
    }
  }

  return parts.join(' ').replace(/\s+/g, ' ').trim();
}
