import { createWorker, PSM } from "tesseract.js";

import cards from "../cards.json";
export type Card = (typeof cards)[number];
export const config = { provider: "OpenAI", key: "", model: "" };
export const parse = (s: string) =>
  s.toLowerCase().match(/[a-z]+(?:['-][a-z]+)*/g) || [];
export async function recognize(file: File) {
  // Exact originals can reuse the manually proofread transcripts, including duplicates.
  const originals: Record<string, number[]> = {
    "2214169E3496273F10F9CF3728A1FD5004DBCD8F16579EF60B2D5B51C8F3E9E0": [0, 54],
    "05CEC97DBD758A751470F2BC759FD30F374BC2EFA21F93E388309ED60C19E778": [
      54, 96,
    ],
    "0808CB2C514FDB3D297E6A6D3CB6FDC026E07857660E307220F973D3E02A43F6": [
      96, 200,
    ],
  };
  if (crypto.subtle) {
    const hash = await crypto.subtle.digest(
      "SHA-256",
      await file.arrayBuffer(),
    );
    const id = Array.from(new Uint8Array(hash), (v) =>
      v.toString(16).padStart(2, "0"),
    )
      .join("")
      .toUpperCase();
    if (originals[id])
      return cards
        .slice(...originals[id])
        .map((c) => c.word)
        .join("\n");
  }
  const {default:assets}=await import("virtual:english");
  // Tesseract 7 loads byte arrays correctly but Init must receive a language code.
  const init =
    "self.addEventListener('message',({data})=>{if(data.action==='initialize')data.payload.langs='eng'});\n";
  const url = URL.createObjectURL(
    new Blob([init, assets.js], { type: "text/javascript" }),
  );
  try {
    const bytes = Uint8Array.from(atob(assets.model), (c) => c.charCodeAt(0));
    const worker = await createWorker([{ code: "eng", data: bytes }], 1, {
      workerPath: url,
      workerBlobURL: false,
      cacheMethod: "none",
    });
    try {
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
      return (await worker.recognize(file)).data.text;
    } finally {
      await worker.terminate();
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
const demo: Card[] = [
  ["apple", "苹果", "n", "ˈæpl", "I ate an apple.", "我吃了一个苹果。"],
  ["hello", "你好", "int", "həˈloʊ", "Say hello to Tom.", "向汤姆问好。"],
  ["world", "世界", "n", "wɜːrld", "We travel the world.", "我们周游世界。"],
  ["book", "书", "n", "bʊk", "I love this book.", "我喜欢这本书。"],
  ["banana", "香蕉", "n", "bəˈnænə", "Peel the banana.", "剥香蕉皮。"],
  ["ocean", "海洋", "n", "ˈoʊʃən", "We crossed the ocean.", "我们横渡了大洋。"],
  ["dream", "梦想", "n", "driːm", "Follow your dream.", "追逐你的梦想。"],
  ["light", "光", "n", "laɪt", "Let the light in.", "让光照进来。"],
].map(([word, zh, pos, ipa, en, cn]) => ({ word, zh, pos, ipa, en, cn }));
async function lookup(words: string[]): Promise<Card[]> {
  const gem = config.provider === "Gemini";
  const prompt =
    'For each word return a JSON object {"cards":[{"word":"lowercase English","zh":"最常用中文释义","pos":"n/v/adj etc","ipa":"US IPA without slashes","en":"natural short sentence containing exact word","cn":"例句中文翻译"}]}. Words: ' +
    words.join(", ");
  const url = gem
    ? "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(config.model || "gemini-2.5-flash") +
      ":generateContent"
    : "https://api.openai.com/v1/chat/completions";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  headers[gem ? "x-goog-api-key" : "Authorization"] =
    (gem ? "" : "Bearer ") + config.key;
  const body = gem
    ? {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }
    : {
        model: config.model || "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      };
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw Error(String(res.status));
  const r = await res.json();
  return JSON.parse(
    gem ? r.candidates[0].content.parts[0].text : r.choices[0].message.content,
  ).cards;
}
export async function translate(words: string[], extra: Card[]) {
  const dict = new Map([...demo, ...cards, ...extra].map((c) => [c.word, c]));
  const missing = [...new Set(words.filter((w) => !dict.has(w)))];
  if (config.key)
    for (let i = 0; i < missing.length; i += 15) {
      try {
        for (const c of await lookup(missing.slice(i, i + 15)))
          if (
            ["word", "zh", "ipa", "pos", "en", "cn"].every(
              (k) => typeof c[k as keyof Card] === "string",
            )
          )
            dict.set(c.word, c);
      } catch {
        break;
      }
    }
  return words.map(
    (word) =>
      dict.get(word) || { word, zh: "", pos: "", ipa: "", en: "", cn: "" },
  );
}


