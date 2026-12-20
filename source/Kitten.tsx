import React, { useEffect, useRef } from "react";
import sleep from "./desk.png";
import lift from "./frame1.png";
import part from "./frame2.png";
import yawn from "./frame3.png";
import paw from "./frame4.png";
import wide from "./room.png";
import tall from "./portrait.png";

// Register full illustrated cels to the binding, keeping the room completely still.
async function load(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
function cel(img: HTMLImageElement, index: number) {
  const c = document.createElement("canvas");
  c.width = 600;
  c.height = 400;
  const g = c.getContext("2d")!;
  g.translate(-380, -80);
  const sleepPath =
    "L531 214 Q524 190 526 165 Q554 159 622 174 L612 163 638 168 623 149 647 155 642 134 667 154 673 130 683 148 690 138 701 145 705 136 721 145 Q759 106 805 95 Q822 127 820 177 L835 167 831 186 855 181 841 199 875 194 861 210 886 208 866 223 891 219 882 234";
  const tops = [
    sleepPath,
    "L533 211 Q520 198 522 158 Q558 155 610 167 L605 160 622 162 648 144 662 148 657 131 680 142 674 123 699 136 716 125 723 139 759 128 753 145 786 145 777 154 806 159 Q866 150 908 172 Q890 198 854 220 L870 216 859 231 893 221 883 236",
    "L521 210 Q502 185 509 160 Q544 154 598 164 L629 148 651 144 643 133 670 135 668 126 696 131 714 125 717 131 758 138 773 151 797 139 Q844 117 884 119 Q884 171 859 205 L881 199 868 215 892 206 876 226 898 224 883 235",
    "L518 211 495 185 Q528 170 605 167 L633 147 657 144 656 135 679 139 678 119 698 130 705 122 713 131 728 124 739 136 757 128 759 143 781 141 778 150 Q842 127 888 138 Q887 173 860 212 L887 203 878 220 904 215 882 231",
    sleepPath,
  ];
  const foot =
    index === 4
      ? "L637 294 Q616 326 634 419 Q636 458 593 461 Q536 461 540 417 L534 296"
      : "L644 294 Q667 361 614 365 Q564 367 554 298";
  g.clip(
    new Path2D(
      "M398 291 L426 263 414 260 452 239 443 237 477 228 465 223 501 220 492 212 " +
        tops[index] +
        " L907 236 902 242 927 247 919 248 949 257 941 262 963 280 956 280 958 293 892 293 Q876 369 824 352 Q794 344 801 295 L792 296 658 296 " +
        foot +
        " L525 292 Z",
    ),
  );
  g.drawImage(img, 0, 0, 1585, index === 2 ? 1002 : 992);
  return c;
}

function tail(
  g: CanvasRenderingContext2D,
  t: number,
  m: boolean,
  rise: number,
) {
  const points = [];
  let x = 488,
    y = 270 - rise * 0.7;
  for (let i = 0; i < 65; i++) {
    const s = i / 64,
      delay = 0.87 * t - s * 1.55;
    const a =
      0.12 +
      s * (1.06 + 0.49 * Math.sin(delay)) +
      s * s * (1.03 + 0.27 * Math.sin(1.72 * delay));
    x -= (m ? 2.06 : 2.56) * Math.cos(a);
    y -= 2.16 * Math.sin(a);
    const r = 24 - 8 * s;
    points.push({ x, y, r, a });
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = "#3d2d28";
    g.fill();
  }
  g.lineCap = "round";
  for (const [i, { x, y, r, a }] of points.entries()) {
    for (let j = 0; j < 19; j++) {
      const f = Math.sin(97 * Math.sin(j * 54.92 + i * 15.1)),
        o = f * r;
      const end = (Math.max(0, i - 56) / 8) * Math.sqrt(1 - f * f) * (r + 1);
      const X = x + o * Math.sin(a) - end * Math.cos(a),
        Y = y - o * Math.cos(a) - end * Math.sin(a);
      g.strokeStyle =
        f > 0.97 ? "#edaf6877" : j % 2 ? "#a56a4c48" : "#1e15144a";
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(X, Y);
      g.lineTo(X + 7 * Math.cos(a) + f * 2, Y + 7 * Math.sin(a) - f);
      g.stroke();
    }
  }
}
export function Kitten() {
  const canvas = useRef<HTMLCanvasElement>(null),
    touch = useRef(0);
  useEffect(() => {
    const g = canvas.current!.getContext("2d")!,
      mobile = matchMedia("(max-aspect-ratio:11/10)"),
      reduce = matchMedia("(prefers-reduced-motion:reduce)");
    let id = 0,
      stopped = false;
    Promise.all([sleep, lift, part, yawn, paw, wide, tall].map(load)).then(
      (images) => {
        if (stopped) return;
        const frames = images.slice(0, 5).map(cel);
        let start = performance.now(),
          last = 0,
          next = 4,
          action = 0,
          at = -10,
          clicks = 0;
        function draw(now: number) {
          id = requestAnimationFrame(draw);
          if (now - last < 30) return;
          last = now;
          const t = (now - start) / 1000,
            m = mobile.matches,
            w = m ? 941 : 1585,
            h = m ? 1672 : 992;
          if (g.canvas.width !== w || g.canvas.height !== h) {
            g.canvas.width = w;
            g.canvas.height = h;
          }
          if (touch.current || (!reduce.matches && t >= next)) {
            action = touch.current ? clicks++ % 2 : action;
            touch.current = 0;
            at = t;
            next = t + 12 + Math.random() * 9;
          }
          const elapsed = t - at;
          const still = reduce.matches;
          const breath = still
            ? 0
            : Math.pow(
                0.5 - 0.5 * Math.cos(t * 1.61 + 0.16 * Math.sin(t)),
                1.4,
              );
          const shift = 3 * breath;
          const dx = m ? -237 : 0,
            dy = m ? 309 : 0;
          g.clearRect(0, 0, w, h);
          g.save();
          g.translate(dx, dy);
          g.save();
          g.beginPath();
          g.rect(0, 0, 1000, 290);
          g.clip();
          tail(g, still ? 0 : t, m, shift);
          g.restore();
          // Timed holds for a hand-drawn blink-and-yawn sequence, no facial overlays.
          let frame = 0;
          if (action === 0) {
            if (elapsed < 0.32) frame = 1;
            else if (elapsed < 0.55) frame = 2;
            else if (elapsed < 1.63) frame = 3;
            else if (elapsed < 1.91) frame = 2;
            else if (elapsed < 2.28) frame = 1;
            else if (elapsed < 3) action = 1;
          } else if (elapsed < 1.3) frame = 4;
          else if (elapsed < 2) action = 0;
          const sprite = frames[frame];
          // Keep the paper contacts stationary. Shoulder rise tapers to zero at the binding.
          g.drawImage(
            sprite,
            0,
            0,
            600,
            210,
            380,
            80 - shift,
            600,
            210 + shift,
          );
          if (frame !== 4)
            g.drawImage(sprite, 0, 210, 600, 190, 380, 290, 600, 190);
          else {
            const reach = Math.sin((Math.PI * elapsed) / 1.3) ** 0.75;
            g.drawImage(
              sprite,
              0,
              210,
              285,
              190,
              380,
              290,
              285,
              83 + 43 * reach,
            );
            g.drawImage(sprite, 285, 210, 315, 190, 665, 290, 315, 190);
          }
          const bg = images[m ? 6 : 5];
          for (const xx of m
            ? [109, 178, 247, 318, 447, 508, 645, 708]
            : [326, 400, 472, 546, 694, 765, 929, 998]) {
            const sy = m ? 577 : 266;
            if (
              (xx - dx > 520 && xx - dx < 656) ||
              (xx - dx > 800 && xx - dx < 894)
            )
              continue;
            g.save();
            g.translate(xx - dx, sy - dy);
            g.clip(
              new Path2D(
                "M-10 33 Q-10 2 1 1 L10 1 Q15 3 15 33 L10 33 Q11 5 4 7 Q-3 7 -4 33Z",
              ),
            );
            g.drawImage(bg, -xx, -sy, w, h);
            g.restore();
          }
          g.restore();
        }
        id = requestAnimationFrame(draw);
      },
    );
    return () => {
      stopped = true;
      cancelAnimationFrame(id);
    };
  }, []);
  return (
    <>
      <canvas className="kitten" ref={canvas} aria-hidden />
      <button
        className="pet"
        title="摸摸小猫"
        aria-label="摸摸小猫"
        onClick={() => (touch.current = 1)}
      />
    </>
  );
}
