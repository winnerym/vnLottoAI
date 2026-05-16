require('dotenv').config();

const API_KEY = process.env.GEMINI_API_KEY || process.env.EXPO_PUBLIC_GEMINI_API_KEY;

if (!API_KEY) {
  console.error('GEMINI_API_KEY(또는 EXPO_PUBLIC_GEMINI_API_KEY)가 .env에 필요합니다.');
  process.exit(1);
}

async function main() {
  const url = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(API_KEY)}`;
  const body = {
    contents: [
      {
        parts: [{ text: '베트남 로또 Mega 6/45용 행운 번호 6개를 JSON으로만 반환해줘.' }],
      },
    ],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 300,
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  if (!res.ok) {
    console.error('Gemini 호출 실패:', res.status, text);
    process.exit(1);
  }

  console.log('Gemini raw response:');
  console.log(text);
}

main().catch((error) => {
  console.error('실행 중 오류:', error.message);
  process.exit(1);
});
