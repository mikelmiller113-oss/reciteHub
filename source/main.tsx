import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform,
  animate,
} from "framer-motion";
import {
  Star,
  Volume2,
  Repeat,
  Check,
  ClipboardPlus,
  Notebook,
  Layers,
  ChevronDown,
  X,
  Camera,
  Text,
  Search,
  ArrowRight,
  Settings2,
  BookOpen,
  Undo2,
} from "lucide-react";

import { Kitten } from "./Kitten";
import base from "./cards.json";
import {
  Card,
  parse,
  recognize,
  translate,
  config,
} from "./services/ocrTranslate";
import "@fontsource/fredoka/latin-700.css";
import "./style.css";
import "./cat.css";
function PageFold({ back }: { back: boolean }) {
  const edge = useMotionValue(back ? 0 : 100);
  const top = useTransform(edge, (v) => v + "%");
  const opacity = useTransform(edge, [0, 12, 85, 100], [0, 1, 1, 0]);
  useEffect(() => {
    const run = animate(edge, back ? 0 : 100, {
      duration: 0.44,
      ease: [0.35, 0, 0.22, 1],
    });
    return () => run.stop();
  }, [back]);
  return <motion.div className="curl" style={{ top, opacity }} />;
}
function Word({ word }: { word: string }) {
  const ref = React.useRef<HTMLHeadingElement>(null);
  React.useLayoutEffect(() => {
    const el = ref.current!;
    const fit = () => {
      el.style.fontSize = "100px";
      const w = el.scrollWidth;
      el.style.fontSize =
        Math.min(
          ((el.parentElement!.clientWidth * 0.963) / w) * 100,
          el.parentElement!.clientHeight * 0.51,
        ) + "px";
    };
    const observer = new ResizeObserver(fit);
    observer.observe(el.parentElement!);
    document.fonts.ready.then(fit);
    fit();
    return () => observer.disconnect();
  }, [word]);
  return <h1 ref={ref}>{word}</h1>;
}
const key = "folio.study.1";
const initial = {
  extra: [] as Card[],
  stars: [] as string[],
  deck: 0,
  at: 0,
  done: false,
};
function read() {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || initial;
  } catch {
    return initial;
  }
}
function Example({ c }: { c: Card }) {
  const i = c.en.toLowerCase().indexOf(c.word);
  return (
    <div className="example">
      {i < 0 ? (
        c.en
      ) : (
        <>
          {c.en.slice(0, i)}
          <mark>{c.en.slice(i, i + c.word.length)}</mark>
          {c.en.slice(i + c.word.length)}
        </>
      )}
      <small>{c.cn}</small>
    </div>
  );
}
function Twig() {
  return (
    <svg
      width="108"
      height="48"
      viewBox="0 0 108 48"
      className="twig"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
    >
      <path d="M4 39Q57 37 93 10" />
      {Array.from({ length: 6 }, (_, i) => (
        <g
          key={i}
          transform={
            "translate(" +
            (19 + i * 12) +
            " " +
            (38 - i * i * 0.81 - i) +
            ") rotate(" +
            -i * 6 +
            ")"
          }
        >
          <path d="M0 0Q-1 -13 -14 -17Q-13 -4 0 0L-11 -14M0 0Q7 12 19 7Q10 -2 0 0L15 6" />
        </g>
      ))}
      <path d="M84 16Q88 5 105 4Q97 17 84 16L101 6" />
    </svg>
  );
}
function Importer({ extra, add }: { extra: Card[]; add: (c: Card[]) => void }) {
  const [photo, P] = useState(false),
    [text, T] = useState(""),
    [url, U] = useState(""),
    [busy, B] = useState(""),
    [err, E] = useState(""),
    [rows, R] = useState<(Card & { on: boolean })[]>([]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function preview(s: string, file?: File) {
    if (busy) return;
    E("");
    try {
      if (file) {
        U(URL.createObjectURL(file));
        B("正在识别图片");
        s = await recognize(file);
        T(s);
      }
      const words = parse(s);
      if (!words.length) throw Error();
      B("正在匹配释义");
      R((await translate(words, extra)).map((c) => ({ ...c, on: true })));
    } catch {
      E("没有识别到英文，请换张清晰图片或改用文字输入。");
    } finally {
      B("");
    }
  }
  const chosen = rows.filter((r) => r.on);
  const patch = (i: number, v: Partial<Card & { on: boolean }>) =>
    R((rs) => rs.map((r, k) => (k === i ? { ...r, ...v } : r)));
  return (
    <>
      <h2>
        <ClipboardPlus />
        导入单词
      </h2>
      <details>
        <summary>
          <Settings2 size={16} /> 翻译接口 · 可选
        </summary>
        <p>
          本地词库外的英文单词将发给所选服务。密钥仅本页有效，请仅在私人设备使用。
        </p>
        <select
          defaultValue={config.provider}
          onChange={(e) => (config.provider = e.target.value)}
        >
          <option>OpenAI</option>
          <option>Gemini</option>
        </select>
        <input
          placeholder="API Key"
          type="password"
          defaultValue={config.key}
          onChange={(e) => (config.key = e.target.value.trim())}
        />
        <input
          placeholder="模型名称（可选）"
          defaultValue={config.model}
          onChange={(e) => (config.model = e.target.value.trim())}
        />
      </details>
      {!rows.length ? (
        <>
          <div className="flex gap-3 my-5">
            {["文字导入", "图片导入"].map((v, i) => (
              <button
                key={v}
                className={photo === !!i ? "green" : ""}
                disabled={!!busy}
                onClick={() => {
                  P(!!i);
                  E("");
                }}
              >
                {i ? <Camera /> : <Text />}
                {v}
              </button>
            ))}
          </div>
          {photo ? (
            <label
              className="drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files[0])
                  preview("", e.dataTransfer.files[0]);
              }}
            >
              {url ? (
                <img src={url} />
              ) : (
                <>
                  <Camera size={42} />
                  拖入图片或点击上传
                  <br />
                  印刷体识别效果更好
                </>
              )}
              <input
                hidden
                disabled={!!busy}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files?.[0]) preview("", e.target.files[0]);
                  e.target.value = "";
                }}
              />
              {busy && <i />}
            </label>
          ) : (
            <>
              <textarea
                value={text}
                onChange={(e) => T(e.target.value)}
                placeholder="apple, dream, ocean 或每行一个单词"
              />
              <button
                className="green"
                disabled={!!busy || !text.trim()}
                onClick={() => preview(text)}
              >
                预览单词 <ArrowRight />
              </button>
            </>
          )}
          <p>{busy || err}</p>
        </>
      ) : (
        <>
          <p>
            已选 {chosen.length} / {rows.length} · 点击「例句」可编辑更多内容
          </p>
          {rows.some((r) => !r.zh) && (
            <p className="text-red-800">
              有词未匹配，请填写释义或配置有效接口后重新匹配。
            </p>
          )}
          <div className="rows">
            {rows.map((r, i) => (
              <div key={i}>
                <div className="flex gap-2 items-center">
                  <input
                    type="checkbox"
                    checked={r.on}
                    onChange={() => patch(i, { on: !r.on })}
                  />
                  <input
                    value={r.word}
                    onChange={(e) =>
                      patch(i, {
                        word: e.target.value.toLowerCase(),
                        zh: "",
                        ipa: "",
                        pos: "",
                        en: "",
                        cn: "",
                      })
                    }
                  />
                  <input
                    value={r.zh}
                    placeholder="中文释义"
                    onChange={(e) => patch(i, { zh: e.target.value })}
                  />
                </div>
                <details>
                  <summary>
                    例句 · {r.pos} {r.ipa}
                  </summary>
                  {(["pos", "ipa", "en", "cn"] as const).map((k, j) => (
                    <input
                      key={k}
                      value={r[k]}
                      placeholder={["词性", "音标", "英文例句", "例句翻译"][j]}
                      onChange={(e) => patch(i, { [k]: e.target.value })}
                    />
                  ))}
                </details>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <button
              onClick={() => {
                R([]);
                P(false);
              }}
            >
              返回
            </button>
            <button
              onClick={() =>
                R(
                  rows.map((r) => ({
                    ...r,
                    on: chosen.length !== rows.length,
                  })),
                )
              }
            >
              全选 / 取消
            </button>
            <button
              disabled={!!busy}
              onClick={async () => {
                B("匹配中");
                const cs = await translate(
                  rows.map((r) => r.word.trim()),
                  extra,
                );
                R(
                  cs.map((c, i) => ({
                    ...(c.zh ? c : rows[i]),
                    on: rows[i].on,
                  })),
                );
                B("");
              }}
            >
              {busy || "重新匹配"}
            </button>
            <button
              className="green"
              disabled={
                !chosen.length ||
                !!busy ||
                chosen.some((r) => !r.zh.trim() || !r.word.trim())
              }
              onClick={() =>
                add(
                  chosen.map(({ on, ...r }) => ({ ...r, word: r.word.trim() })),
                )
              }
            >
              加入牌堆
            </button>
          </div>
        </>
      )}
    </>
  );
}
const names = ["全部单词", "初体验 · 6 词", "我的导入", "重点复习"];
const pad = (n: number) => String(n).padStart(3, "0");
function App() {
  const [s, S] = useState<typeof initial>(read),
    [back, F] = useState(false),
    [panel, M] = useState(""),
    [q, Q] = useState(""),
    [filter, H] = useState(""),
    [dir, D] = useState(1),
    [notice, N] = useState("");
  const { extra, stars, deck, at, done } = s,
    all = [...base, ...extra],
    book = stars.map((w) => all.find((c) => c.word === w)!).filter(Boolean);
  const sets = [all, base.slice(0, 6), extra, book],
    list = sets[deck],
    c = list[at] || all[0],
    fav = stars.includes(c.word);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch {
      N("浏览器未允许本地保存");
    }
  }, [s]);
  function change(v: Partial<typeof initial>) {
    F(false);
    S({ ...s, ...v });
  }
  function open(p = "") {
    Q("");
    H("");
    M(p);
  }
  function star(word: string) {
    const next = stars.includes(word)
      ? stars.filter((x) => x !== word)
      : [word, ...stars];
    if (deck === 3) {
      const a = next.indexOf(c.word);
      change({
        stars: next,
        deck: next.length ? 3 : 0,
        at: a < 0 ? Math.max(0, Math.min(at, next.length - 1)) : a,
      });
    } else S({ ...s, stars: next });
  }
  function move(d: number) {
    if (at + d < 0) return;
    D(d);
    change(at + d >= list.length ? { done: true } : { at: at + d });
  }
  function start(deck: number) {
    change({ deck, at: 0, done: false });
    open();
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (panel) {
        if (e.key === "Escape") open();
        return;
      }
      if (
        done ||
        e.repeat ||
        (e.target instanceof HTMLButtonElement && e.code === "Space")
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        F(!back);
      }
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
      if (e.key.toLowerCase() === "s") star(c.word);
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  function speak() {
    if (!window.speechSynthesis) {
      N("当前浏览器不支持发音");
      return;
    }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(c.word);
    u.lang = "en-US";
    u.rate = 0.85;
    u.onerror = (e) => {
      if (!["canceled", "interrupted"].includes(e.error))
        N("请检查系统英语语音包");
    };
    speechSynthesis.speak(u);
  }
  const visible = book.filter(
    (r) =>
      (r.word + r.zh).includes(q.toLowerCase()) &&
      (!filter || r.pos === filter),
  );
  return (
    <>
      <div className="scene">
        <Kitten />

        <header>
          <button
            className="brand"
            title="选择牌堆"
            aria-label="reciteHub · 选择牌堆"
            onClick={() => open("deck")}
          >
            <span>reciteHub</span>
          </button>
          <div className="flex gap-4">
            <button onClick={() => open("import")}>
              <ClipboardPlus />
              导入单词
            </button>
            <button className="red leather" onClick={() => open("book")}>
              <Notebook />
              重点笔记本 <b>{stars.length}</b>
            </button>
          </div>
        </header>
        <main>
          <aside className="pencil" />
          <aside className="clip" />
          <section>
            <div className="bar">
              <button className="selector" onClick={() => open("deck")}>
                <Layers />
                {names[deck]}
                <ChevronDown size={16} />
              </button>
              <button
                className="meter"
                title="选择牌堆"
                onClick={() => open("deck")}
              >
                <span>
                  {pad(at + 1)} / {pad(list.length)}
                </span>
                <div>
                  <i style={{ width: ((at + 1) * 100) / list.length + "%" }} />
                </div>
              </button>
            </div>
            <div className="stack">
              <div className="sheet" />
              <div className="sheet second" />
              <AnimatePresence mode="wait" custom={dir}>
                <motion.div
                  key={deck + "-" + at + "-" + done + "-" + list.length}
                  className="card"
                  custom={dir}
                  variants={{
                    leave: (d) => ({
                      x: d * 480,
                      y: -45,
                      rotate: d * 15,
                      opacity: 0,
                      transition: { duration: 0.23 },
                    }),
                  }}
                  exit="leave"
                  initial={{ opacity: 0, y: 12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.18 }}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.34}
                  onDragEnd={(_, info) => {
                    if (info.offset.x > 85 && !done) move(1);
                  }}
                >
                  {done ? (
                    <div className="face">
                      <Twig />
                      <h2>本轮已完成</h2>
                      <p>共温习 {list.length} 张闪卡</p>
                      <button className="green" onClick={() => start(deck)}>
                        再来一轮
                      </button>
                    </div>
                  ) : (
                    <motion.div className="turn">
                      <PageFold back={back} />
                      {[false, true].map((rev) => (
                        <motion.div
                          key={+rev}
                          className={"face " + (rev ? "reverse" : "")}
                          aria-hidden={rev !== back}
                          inert={rev !== back}
                          onClick={() => F(!back)}
                          initial={false}
                          animate={{
                            clipPath: rev
                              ? back
                                ? "inset(0% 0 0 0)"
                                : "inset(100% 0 0 0)"
                              : back
                                ? "inset(0 0 100% 0)"
                                : "inset(0 0 0% 0)",
                          }}
                          transition={{
                            duration: 0.44,
                            ease: [0.35, 0, 0.22, 1],
                          }}
                        >
                          <div className="serial">Nº {pad(at + 1)}</div>
                          <motion.button
                            aria-label="重点标记"
                            aria-pressed={fav}
                            key={String(fav)}
                            initial={fav ? { scale: 1.6, rotate: -20 } : false}
                            animate={{ scale: 1, rotate: 0 }}
                            className={"seal " + (fav ? "gold" : "")}
                            onClick={(e) => {
                              e.stopPropagation();
                              star(c.word);
                            }}
                          >
                            <Star
                              fill={fav ? "#ffbe25" : "#ffeab5"}
                              size={26}
                            />
                          </motion.button>
                          {rev ? (
                            <>
                              <h3>{c.word}</h3>
                              <h2>
                                <i>{c.pos && c.pos + "."}</i>
                                {c.zh}
                              </h2>
                              <Example c={c} />
                            </>
                          ) : (
                            <>
                              <Twig />
                              <Word word={c.word} />
                              <div className="ipa">
                                {c.ipa && "/" + c.ipa + "/"}
                                <button
                                  aria-label="发音"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    speak();
                                  }}
                                >
                                  <Volume2 size={19} />
                                </button>
                              </div>
                            </>
                          )}
                          <div className="hint">
                            点击卡片翻{rev ? "回" : "转"}
                          </div>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="actions">
              <button
                disabled={done}
                className={fav ? "red picked" : "red"}
                onClick={() => star(c.word)}
              >
                <Star fill={fav ? "#ffad19" : "#ffd875"} />
                {fav ? "已标星" : "标星"}
              </button>
              <button disabled={done} onClick={() => F(!back)}>
                <Repeat />
                {back ? "返回单词" : "翻转释义"}
              </button>
              <button disabled={done} className="green" onClick={() => move(1)}>
                <Check />
                记得
              </button>
            </div>
            <footer>
              <button
                disabled={!at && !done}
                onClick={() => {
                  if (done) change({ done: false });
                  else move(-1);
                }}
              >
                <Undo2 size={16} />
                上一张
              </button>
              <span>
                <kbd>空格</kbd> 翻转　 <kbd>S</kbd> 标星　 <kbd>→</kbd> 记得
              </span>
              <button disabled={done} onClick={() => move(1)}>
                跳过
                <ArrowRight size={16} />
              </button>
            </footer>
          </section>
        </main>
      </div>
      {notice && (
        <button className="notice" onClick={() => N("")}>
          {notice} ×
        </button>
      )}
      <AnimatePresence>
        {panel && (
          <motion.div
            className="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => open()}
          >
            <motion.article
              role="dialog"
              aria-modal="true"
              initial={{ y: 28, rotate: -2 }}
              animate={{ y: 0, rotate: 0 }}
              className={panel === "book" ? "book" : ""}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                aria-label="关闭"
                className="close"
                onClick={() => open()}
              >
                <X />
              </button>
              {panel === "import" ? (
                <Importer
                  extra={extra}
                  add={(cs) => {
                    change({
                      extra: [...extra, ...cs],
                      deck: 0,
                      at: all.length,
                      done: false,
                    });
                    open();
                  }}
                />
              ) : panel === "deck" ? (
                <>
                  <h2>选择牌堆</h2>
                  {names.map((n, i) => (
                    <button
                      className="w-full my-3"
                      key={n}
                      disabled={!sets[i].length}
                      onClick={() => start(i)}
                    >
                      {n} · {sets[i].length}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <h2>
                    <Notebook />
                    重点笔记本 · {stars.length}
                  </h2>
                  <div className="flex gap-2 items-center">
                    <Search />
                    <input
                      placeholder="搜索单词或释义"
                      value={q}
                      onChange={(e) => Q(e.target.value)}
                    />
                    <select onChange={(e) => H(e.target.value)}>
                      <option value="">全部词性</option>
                      {[...new Set(book.map((c) => c.pos))]
                        .filter(Boolean)
                        .map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                    </select>
                  </div>
                  <button
                    className="green my-4"
                    disabled={!book.length}
                    onClick={() => start(3)}
                  >
                    只复习本子里的词
                  </button>
                  {!visible.length && (
                    <p>
                      {book.length
                        ? "没有匹配的单词"
                        : "点击卡片右上角的星章，收藏要重点复习的单词。"}
                    </p>
                  )}
                  {visible.map((r) => (
                    <div className="entry" key={r.word}>
                      <button
                        aria-label="移出笔记本"
                        onClick={() => star(r.word)}
                      >
                        <Star fill="#b47821" />
                      </button>
                      <strong>{r.word}</strong> {r.zh}
                      <Example c={r} />
                    </div>
                  ))}
                </>
              )}
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
