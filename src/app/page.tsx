
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/* -------------------- типы -------------------- */
type Pos = "tl" | "tr" | "bl" | "br" | "c";
interface Slide { text: string; pos: Pos; isFinal?: boolean }

/* -------------------- данные слайдов -------------------- */
const slides: Slide[] = [
  {
    text:
      "Я знаю, мы едва знакомы, и я не хочу торопить события, но если бы я купил тебе цветы…",
    pos: "tl",
  },
  {
    // фон — розовые цветы (изображение генерируется кодом)
    text: "Ты хотела бы, чтобы они были розовыми?",
    pos: "br",
  },
  {
    text:
      "Это, знаю, звучит странно, но теперь всё, что важно для тебя, внезапно стало важно и для меня.",
    pos: "tr",
  },
  {
    text:
      "Это ещё не любовь, но её отзвук. Достаточно громкий, чтобы прислушаться; достаточно тихий, чтобы лишать меня сна.",
    pos: "c",
  },
  {
    text:
      "Если я ошибаюсь, пусть мир осудит меня, ведь я ещё никогда не был так безумен — и не уверен, что хочу излечиться.",
    pos: "bl",
  },
  {
    text:
      "Если этот отзвук становится голосом… Скажи мне тихо: ты бы хотела встречаться со мной?",
    pos: "tr",
    isFinal: true,
  },
];

export default function Page() {
  const [i, setI] = useState(0);

  const go = useCallback(
    (delta: number) => setI((n) => (n + delta + slides.length) % slides.length),
    []
  );

  // клавиши ←/→ и Enter/Space
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const posClasses = useMemo(() => place(slides[i].pos), [i]);

  return (
    <main className="relative min-h-svh overflow-hidden">
      {/* Фоновая музыка */}
      <AudioAmbient src="/music/wheres-my-love.mp3" />

      {/* Фоны с плавной перекрёстной растушёвкой */}
      <div className="absolute inset-0">
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={i}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
          >
            <Background index={i} />
          </motion.div>
        </AnimatePresence>

        {/* мягкое зерно */}
        <div className="pointer-events-none absolute inset-0 mix-blend-soft-light opacity-40 [background:radial-gradient(transparent,rgba(0,0,0,.6)),url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22><filter id=%22n%22><feTurbulence type=%22fractalNoise%22 baseFrequency=%220.8%22 numOctaves=%222%22 stitchTiles=%22stitch%22/></filter><rect width=%2250%22 height=%2250%22 filter=%22url(%23n)%22 opacity=%220.05%22/></svg>')]" />
      </div>

      {/* Контент */}
      <div className="relative z-10 flex min-h-svh">
        <div className={`m-4 md:m-10 ${posClasses}`}>
          <AnimatePresence mode="wait">
            <motion.article
              key={i}
              initial={{ opacity: 0, y: 12, filter: "blur(3px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -12, filter: "blur(3px)" }}
              transition={{ duration: 0.7 }}
              className="max-w-3xl rounded-2xl border border-white/10 bg-black/30 p-6 md:p-10 backdrop-blur-xl shadow-2xl"
            >
              <blockquote>
                <p className="font-serif text-2xl md:text-4xl leading-snug">
                  {smartQuotes(slides[i].text)}
                </p>
              </blockquote>

              {slides[i].isFinal && <FinalCTA />}
            </motion.article>
          </AnimatePresence>

          {/* Управление и прогресс */}
          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={() => go(-1)}
              className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 transition"
              aria-label="Предыдущий"
            >
              ← Назад
            </button>
            <button
              onClick={() => go(1)}
              className="px-3 py-1.5 rounded-lg border border-indigo-300/30 bg-indigo-400/10 hover:bg-indigo-400/20 transition"
              aria-label="Следующий"
            >
              Далее →
            </button>
            <Progress current={i} total={slides.length} />
          </div>

          <p className="mt-2 text-xs text-slate-300/80">
            Подсказка: используйте клавиши ← → или кнопку «Далее»
          </p>
        </div>
      </div>

      {/* Бейдж заголовка */}
      <div className="pointer-events-none absolute right-4 top-4 md:right-8 md:top-8 z-20">
        <div className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs tracking-widest uppercase backdrop-blur">
          Тихий отзвук
        </div>
      </div>

      {/* модальное окно «Да» */}
      <YesOverlay />
    </main>
  );
}

/* ---------- Аудио: попытка автозапуска + управление ---------- */
function AudioAmbient({
  src,
  startWhen = "fullyBuffered", // "canplaythrough" | "fullyBuffered"
  targetVolume = 0.35,
}: {
  src: string;
  startWhen?: "canplaythrough" | "fullyBuffered";
  targetVolume?: number;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [needClick, setNeedClick] = useState(false);
  const [muted, setMuted] = useState(false);
  const [vol, setVol] = useState(targetVolume);

  useEffect(() => {
    const a = new Audio(src);
    audioRef.current = a;
    a.preload = "auto";
    a.loop = true;
    a.muted = false;
    a.volume = 0; // мягкий фейд-ин

    const tryPlay = async () => {
      try {
        await a.play();
        setPlaying(true);
        // плавный фейд-ин до targetVolume
        const steps = 15, interval = 60;
        let k = 0;
        const id = setInterval(() => {
          k += 1;
          a.volume = Math.min(targetVolume, (k / steps) * targetVolume);
          if (k >= steps) clearInterval(id);
        }, interval);
      } catch {
        setNeedClick(true);
      }
    };

    const onCanPlayThrough = () => {
      if (startWhen === "canplaythrough") tryPlay();
    };

    const onProgressOrMeta = () => {
      if (!isFinite(a.duration) || a.duration === 0) return;
      const ranges = a.buffered;
      if (!ranges || ranges.length === 0) return;
      const end = ranges.end(ranges.length - 1);
      // Считаем «полностью загружено», если буфер покрывает почти всю длительность
      if (end >= a.duration - 0.25 && startWhen === "fullyBuffered") {
        a.removeEventListener("progress", onProgressOrMeta);
        a.removeEventListener("loadedmetadata", onProgressOrMeta);
        tryPlay();
      }
    };

    a.addEventListener("canplaythrough", onCanPlayThrough);
    a.addEventListener("progress", onProgressOrMeta);
    a.addEventListener("loadedmetadata", onProgressOrMeta);

    // Старт предзагрузки
    a.load();

    return () => {
      a.pause();
      a.src = "";
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, startWhen, targetVolume]);

  // ручной запуск, если автоплей заблокирован
  const handleUserStart = async () => {
    const a = audioRef.current;
    if (!a) return;
    try {
      a.volume = 0;
      await a.play();
      setPlaying(true);
      setNeedClick(false);
      const steps = 15, interval = 60;
      let k = 0;
      const id = setInterval(() => {
        k += 1;
        a.volume = Math.min(targetVolume, (k / steps) * targetVolume);
        if (k >= steps) clearInterval(id);
      }, interval);
    } catch {
      setNeedClick(true);
    }
  };

  const togglePlay = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      handleUserStart();
    }
  };

  const toggleMute = () => {
    const a = audioRef.current; if (!a) return;
    a.muted = !a.muted;
    setMuted(a.muted);
  };

  useEffect(() => {
    const a = audioRef.current; if (a) a.volume = vol;
  }, [vol]);

  return (
    <>
      {needClick && (
        <div className="absolute left-4 bottom-4 z-30">
          <button
            onClick={handleUserStart}
            className="px-3 py-1.5 rounded-xl border border-emerald-300/30 bg-emerald-400/10 hover:bg-emerald-400/20 backdrop-blur transition text-sm"
          >
            Включить музыку
          </button>
        </div>
      )}

      <div className="absolute right-4 bottom-4 z-30 flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2 backdrop-blur">
        <button onClick={togglePlay} className="text-sm px-2 py-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 transition">
          {playing ? "Пауза" : "Играть"}
        </button>
        <button onClick={toggleMute} className="text-sm px-2 py-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 transition" aria-label="Звук">
          {muted ? "🔇" : "🔊"}
        </button>
        <input
          type="range" min={0} max={100}
          value={Math.round(vol * 100)}
          onChange={(e) => setVol(Number(e.target.value) / 100)}
          className="w-24 accent-indigo-400" aria-label="Громкость"
        />
      </div>
    </>
  );
}

/* ---------- утилиты ---------- */
function place(pos: Pos) {
  switch (pos) {
    case "tl":
      return "grid w-full place-items-start";
    case "tr":
      return "grid w-full place-items-end";
    case "bl":
      return "grid w-full place-items-start content-end";
    case "br":
      return "grid w-full place-items-end content-end";
    case "c":
    default:
      return "grid w-full place-items-center";
  }
}

function Progress({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, idx) => (
        <span
          key={idx}
          className={`h-1.5 w-5 rounded-full transition-all ${idx === current ? "bg-white/90 w-7" : "bg-white/30"
            }`}
        />
      ))}
    </div>
  );
}

function smartQuotes(s: string) {
  const t = s.trim();
  const has = t.startsWith("«") || t.startsWith("“") || t.startsWith('"');
  return has ? t : `«${t}»`;
}

/* ---------- ФОНЫ ---------- */
function Background({ index }: { index: number }) {
  switch (index) {
    case 0:
      return <FlowerPreludeBG />;
    case 1:
      return <PinkFlowersBG />; // розовые лепестки
    case 2:
      return <SpiritualMattersBG />;
    case 3:
      return <EchoSleeplessBG />;
    case 4:
      return <CondemnMadnessBG />;
    case 5:
    default:
      return <SpiritualMattersBG />; // финалу — звёздный фон
  }
}

/* 1) Прелюдия — рассвет + лепестки */
function FlowerPreludeBG() {
  return (
    <div className="absolute inset-0">
      <motion.div
        initial={{ scale: 1.08 }}
        animate={{ scale: 1 }}
        transition={{ duration: 8, ease: "easeOut" }}
        className="absolute inset-0 bg-gradient-to-br from-fuchsia-600/40 via-indigo-700/30 to-sky-700/40"
      />
      <Bokeh />
      <Petals color="rgba(255,210,240,.7)" />
    </div>
  );
}

/* 2) Розовые цветы — стилизованные цветы с розовыми лепестками */
function PinkFlowersBG() {
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 bg-gradient-to-br from-pink-900 via-rose-900 to-slate-950" />
      <motion.svg
        viewBox="0 0 100 60"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-75"
        initial={{ scale: 1.05 }}
        animate={{ scale: 1 }}
        transition={{ duration: 10 }}
      >
        {[{ x: 20, y: 40, s: 1.2 }, { x: 52, y: 30, s: 1.5 }, { x: 80, y: 42, s: 1.1 }].map(
          ({ x, y, s }, idx) => (
            <g key={idx} transform={`translate(${x} ${y}) scale(${s})`}>
              {Array.from({ length: 8 }).map((_, k) => (
                <path
                  key={k}
                  d="M0,0 C6,-6 10,-6 16,0 C10,6 6,6 0,0Z"
                  transform={`rotate(${(360 / 8) * k})`}
                  fill={`url(#p${idx})`}
                  opacity="0.95"
                />
              ))}
              <circle r="2.2" fill="url(#c)" opacity="0.95" />
            </g>
          )
        )}
        <defs>
          <radialGradient id="c">
            <stop offset="0%" stopColor="#ffe4e6" />
            <stop offset="100%" stopColor="#fecdd3" />
          </radialGradient>
          {/* розовые градиенты лепестков */}
          <radialGradient id="p0">
            <stop offset="0%" stopColor="#f9a8d4" />
            <stop offset="100%" stopColor="#ec4899" />
          </radialGradient>
          <radialGradient id="p1">
            <stop offset="0%" stopColor="#fbcfe8" />
            <stop offset="100%" stopColor="#f472b6" />
          </radialGradient>
          <radialGradient id="p2">
            <stop offset="0%" stopColor="#fecdd3" />
            <stop offset="100%" stopColor="#e11d48" />
          </radialGradient>
        </defs>
      </motion.svg>
      <Starfield dim />
      <Vignette />
    </div>
  );
}

/* 3) Дела духа — звёзды + мандала */
function SpiritualMattersBG() {
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-950 via-slate-950 to-black" />
      <Starfield />
      <Mandala />
      <Vignette />
    </div>
  );
}

/* 4) Эхо и бессонница — концентрические волны */
function EchoSleeplessBG() {
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 bg-gradient-to-br from-rose-900 via-fuchsia-900 to-indigo-950" />
      <motion.svg
        viewBox="0 0 100 60"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-60"
        initial={{ scale: 1.02 }}
        animate={{ scale: 1 }}
        transition={{ duration: 8 }}
      >
        {Array.from({ length: 10 }).map((_, r) => (
          <circle
            key={r}
            cx="50"
            cy="30"
            r={6 + r * 5}
            fill="none"
            stroke="url(#rg)"
            strokeWidth="0.6"
            opacity={0.75 - r * 0.06}
          />
        ))}
        <defs>
          <radialGradient id="rg">
            <stop offset="0%" stopColor="#ffe4e6" />
            <stop offset="100%" stopColor="#f472b6" />
          </radialGradient>
        </defs>
      </motion.svg>
      <Bokeh />
      <Vignette />
    </div>
  );
}

/* 5) Осуждение/безумие — темнее, но с надеждой */
function CondemnMadnessBG() {
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-indigo-950 to-fuchsia-950" />
      <motion.svg
        viewBox="0 0 100 60"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-55"
        initial={{ rotate: -2, scale: 1.04 }}
        animate={{ rotate: 0, scale: 1 }}
        transition={{ duration: 9, ease: "easeOut" }}
      >
        {[
          "10,10 30,0 50,12 34,28",
          "55,6 80,18 68,36 50,22",
          "12,40 30,30 52,40 34,54",
          "60,42 78,32 92,50 70,58",
        ].map((pts, k) => (
          <polygon key={k} points={pts} fill={`url(#g${k})`} />
        ))}
        <defs>
          {["#a78bfa", "#f0abfc", "#93c5fd", "#fda4af"].map((c, idx) => (
            <linearGradient id={`g${idx}`} key={idx}>
              <stop offset="0%" stopColor={c} />
              <stop offset="100%" stopColor="transparent" />
            </linearGradient>
          ))}
        </defs>
      </motion.svg>
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0.25 }}
        animate={{ opacity: 0.35 }}
        transition={{ duration: 4, repeat: Infinity, repeatType: "reverse" }}
        style={{
          background:
            "radial-gradient(1200px 600px at 20% 20%, rgba(255,255,255,.08), transparent 60%), radial-gradient(900px 500px at 80% 70%, rgba(244,114,182,.08), transparent 60%)",
        }}
      />
      <Vignette />
    </div>
  );
}

/* ---------- общие декоративные слои ---------- */
function Vignette() {
  return (
    <div className="pointer-events-none absolute inset-0 [background:radial-gradient(1200px_600px_at_50%_50%,transparent,rgba(0,0,0,.5))]" />
  );
}

function Starfield({ dim = false }: { dim?: boolean }) {
  return (
    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
      {[...Array(180)].map((_, i) => {
        const x = (i * 47) % 100;
        const y = (i * 29) % 60;
        const r = (i % 3) * 0.25 + 0.35;
        return (
          <circle
            key={i}
            cx={`${x}%`}
            cy={`${y}%`}
            r={r}
            fill={dim ? "rgba(255,255,255,.4)" : "rgba(255,255,255,.8)"}
          />
        );
      })}
    </svg>
  );
}

function Mandala() {
  return (
    <motion.svg
      viewBox="0 0 100 60"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full opacity-35"
      initial={{ rotate: 0 }}
      animate={{ rotate: 360 }}
      transition={{ duration: 120, repeat: Infinity, ease: "linear" }}
    >
      {Array.from({ length: 12 }).map((_, k) => (
        <g key={k} transform={`translate(50 30) rotate(${k * 30})`}>
          <path
            d="M0,0 C2,-14 8,-16 14,0 C8,16 2,14 0,0Z"
            fill="none"
            stroke="url(#m)"
            strokeWidth="0.5"
          />
        </g>
      ))}
      <defs>
        <linearGradient id="m" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#93c5fd" />
          <stop offset="100%" stopColor="#f472b6" />
        </linearGradient>
      </defs>
    </motion.svg>
  );
}

function Bokeh() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {[...Array(12)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full blur-3xl"
          style={{
            width: i % 3 === 0 ? 200 : 140,
            height: i % 3 === 0 ? 200 : 140,
            left: `${(i * 83) % 100}%`,
            top: `${(i * 41) % 100}%`,
            background:
              i % 2
                ? "radial-gradient(circle at 30% 30%, rgba(244,114,182,.5), transparent 60%)"
                : "radial-gradient(circle at 70% 70%, rgba(99,102,241,.45), transparent 60%)",
          }}
          initial={{ opacity: 0.25, y: 0 }}
          animate={{ opacity: 0.5, y: -15 }}
          transition={{ duration: 8 + i, repeat: Infinity, repeatType: "reverse" }}
        />
      ))}
    </div>
  );
}

function Petals({ color = "rgba(255,255,255,.7)" }: { color?: string }) {
  return (
    <svg className="absolute inset-0 w-full h-full opacity-70" preserveAspectRatio="none">
      {Array.from({ length: 18 }).map((_, i) => {
        const x = (i * 37) % 100;
        const y = (i * 19) % 60;
        const rot = (i * 47) % 360;
        return (
          <g key={i} transform={`translate(${x}% ${y}%) rotate(${rot})`}>
            <path
              d="M0,0 C6,-6 10,-6 16,0 C10,6 6,6 0,0Z"
              fill={color}
              opacity="0.7"
            />
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- финальный CTA ---------- */
function FinalCTA() {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      <button
        onClick={openTelegram}
        className="px-4 py-2 rounded-xl border border-emerald-300/30 bg-emerald-400/10 hover:bg-emerald-400/20 transition"
      >
        Да ✨ (написать в Telegram)
      </button>
    </div>
  );
}

function YesOverlay() {
  return (
    <div id="yay" className="hidden fixed inset-0 z-50 grid place-items-center bg-black/60 backdrop-blur">
      <div className="max-w-md rounded-2xl border border-emerald-300/30 bg-emerald-950/60 p-8 text-center shadow-2xl">
        <h2 className="font-serif text-2xl">Прекрасно.</h2>
        <p className="mt-2 text-sm text-slate-200">
          Тогда начнём с простого: кофе, прогулка, спокойный разговор.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <a
            href="mailto:you@example.com?subject=%D0%9A%D0%BE%D1%84%D0%B5%20%D0%BD%D0%B0%20%D1%8D%D1%82%D0%BE%D0%B9%20%D0%BD%D0%B5%D0%B4%D0%B5%D0%BB%D0%B5%3F"
            className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 transition"
          >
            Написать мне
          </a>
          <button
            onClick={() => document.getElementById("yay")?.classList.add("hidden")}
            className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 transition"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
}


// Добавь рядом с другими утилитами в app/page.tsx
const TELEGRAM_NUMBER = "+992938636344"; // международный формат
const TG_TEXT = "Привет! Это я из презентации 😊";
const tgAppLink = `tg://resolve?phone=${TELEGRAM_NUMBER.replace(/\D/g, "")}&text=${encodeURIComponent(TG_TEXT)}`;
const tgWebLink = `https://t.me/+${TELEGRAM_NUMBER.replace(/\D/g, "")}?text=${encodeURIComponent(TG_TEXT)}`;

function openTelegram() {
  // Пытаемся открыть приложение → если не вышло, через 600мс уходим на t.me
  const started = Date.now();
  // 1) пробуем приложение
  window.location.href = tgAppLink;
  // 2) fallback в веб/редирект в приложение
  setTimeout(() => {
    // Если приложение не «перехватило» за это время — уйдём в t.me
    if (Date.now() - started < 1500) {
      window.location.href = tgWebLink;
    }
  }, 600);
}
