import { useEffect, useRef, useState } from "react";

export const MORPH_SHAPES = ["brain", "man", "woman"] as const;
export const MORPH_HOLD_MS = 2400;
export const MORPH_DURATION_MS = 1600;

type MorphShape = (typeof MORPH_SHAPES)[number];

type Point = readonly [number, number];

const nodes: readonly Point[] = [
  [54, 137], [65, 112], [82, 91], [103, 72], [128, 59], [154, 53], [181, 52], [207, 58], [231, 69], [253, 85], [272, 105], [284, 128],
  [72, 145], [91, 121], [112, 99], [137, 82], [163, 75], [190, 76], [216, 84], [239, 99], [258, 119], [268, 143],
  [62, 165], [84, 158], [105, 140], [128, 119], [153, 104], [179, 103], [205, 109], [229, 123], [248, 143], [257, 163],
  [79, 183], [103, 174], [126, 155], [151, 137], [177, 134], [202, 141], [224, 155], [238, 176],
  [112, 192], [139, 180], [165, 163], [191, 166], [213, 181], [93, 205], [78, 220], [99, 229], [121, 219], [134, 200],
  [157, 199], [166, 219], [161, 241], [177, 251],
];

const connections = [
  [54,137,65,112],[54,137,72,145],[54,137,62,165],[65,112,82,91],[65,112,91,121],[65,112,72,145],[82,91,103,72],[82,91,112,99],[82,91,91,121],
  [103,72,128,59],[103,72,137,82],[103,72,112,99],[128,59,154,53],[128,59,163,75],[128,59,137,82],[154,53,181,52],[154,53,163,75],[154,53,190,76],
  [181,52,207,58],[181,52,190,76],[207,58,231,69],[207,58,216,84],[207,58,190,76],[231,69,253,85],[231,69,239,99],[231,69,216,84],
  [253,85,272,105],[253,85,258,119],[253,85,239,99],[272,105,284,128],[272,105,268,143],[272,105,258,119],[284,128,268,143],
  [72,145,91,121],[72,145,84,158],[72,145,62,165],[91,121,112,99],[91,121,105,140],[91,121,84,158],[112,99,137,82],[112,99,128,119],[112,99,105,140],
  [137,82,163,75],[137,82,153,104],[137,82,128,119],[163,75,190,76],[163,75,179,103],[163,75,153,104],[190,76,216,84],[190,76,205,109],[190,76,179,103],
  [216,84,239,99],[216,84,229,123],[216,84,205,109],[239,99,258,119],[239,99,248,143],[239,99,229,123],[258,119,268,143],[258,119,257,163],[258,119,248,143],
  [62,165,84,158],[62,165,79,183],[84,158,105,140],[84,158,103,174],[84,158,79,183],[105,140,128,119],[105,140,126,155],[105,140,103,174],
  [128,119,153,104],[128,119,151,137],[128,119,126,155],[153,104,179,103],[153,104,177,134],[153,104,151,137],[179,103,205,109],[179,103,202,141],[179,103,177,134],
  [205,109,229,123],[205,109,224,155],[205,109,202,141],[229,123,248,143],[229,123,238,176],[229,123,224,155],[248,143,257,163],[248,143,238,176],
  [79,183,103,174],[79,183,93,205],[103,174,126,155],[103,174,112,192],[126,155,151,137],[126,155,139,180],[126,155,112,192],
  [151,137,177,134],[151,137,165,163],[151,137,139,180],[177,134,202,141],[177,134,191,166],[177,134,165,163],[202,141,224,155],[202,141,213,181],[202,141,191,166],
  [224,155,238,176],[224,155,213,181],[112,192,139,180],[112,192,121,219],[139,180,165,163],[139,180,134,200],[165,163,191,166],[165,163,157,199],
  [191,166,213,181],[191,166,157,199],[93,205,78,220],[93,205,99,229],[93,205,121,219],[78,220,99,229],[99,229,121,219],[121,219,134,200],[134,200,157,199],
  [157,199,166,219],[166,219,161,241],[161,241,177,251],
] as const;

function easeMorph(value: number) {
  const clamped = Math.max(0, Math.min(1, value));
  return clamped * clamped * (3 - 2 * clamped);
}

export function getMorphFrame(elapsedMs: number) {
  const stepDuration = MORPH_HOLD_MS + MORPH_DURATION_MS;
  const safeElapsed = Math.max(0, elapsedMs);
  const step = Math.floor(safeElapsed / stepDuration);
  const phase = safeElapsed % stepDuration;
  const fromIndex = step % MORPH_SHAPES.length;
  const toIndex = (fromIndex + 1) % MORPH_SHAPES.length;

  return {
    from: MORPH_SHAPES[fromIndex] as MorphShape,
    to: MORPH_SHAPES[toIndex] as MorphShape,
    progress: easeMorph((phase - MORPH_HOLD_MS) / MORPH_DURATION_MS),
  };
}

function StaticBrain() {
  return (
    <svg viewBox="0 0 340 290" className="h-full w-full text-foreground" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="0.65" strokeOpacity="0.32">
        {connections.map(([x1, y1, x2, y2]) => <line key={`${x1}-${y1}-${x2}-${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} />)}
      </g>
      <g fill="currentColor" fillOpacity="0.48">
        {nodes.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.65" />)}
      </g>
    </svg>
  );
}

function drawPath(context: CanvasRenderingContext2D, path: string, fill: string | CanvasGradient, stroke = "rgba(0,0,0,.42)", width = 1.2) {
  const shape = new Path2D(path);
  context.fillStyle = fill;
  context.fill(shape);
  context.strokeStyle = stroke;
  context.lineWidth = width;
  context.stroke(shape);
}

function strokePath(context: CanvasRenderingContext2D, path: string, stroke = "rgba(0,0,0,.7)", width = 1.4) {
  context.strokeStyle = stroke;
  context.lineWidth = width;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.stroke(new Path2D(path));
}

function drawBrain(context: CanvasRenderingContext2D) {
  context.strokeStyle = "rgba(0,0,0,.34)";
  context.lineWidth = 0.8;
  context.beginPath();
  connections.forEach(([x1, y1, x2, y2]) => {
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
  });
  context.stroke();
  context.fillStyle = "rgba(0,0,0,.58)";
  nodes.forEach(([x, y]) => {
    context.beginPath();
    context.arc(x, y, 1.8, 0, Math.PI * 2);
    context.fill();
  });
}

function drawMan(context: CanvasRenderingContext2D) {
  const skin = context.createLinearGradient(110, 60, 230, 210);
  skin.addColorStop(0, "rgba(0,0,0,.025)");
  skin.addColorStop(0.55, "rgba(0,0,0,.09)");
  skin.addColorStop(1, "rgba(0,0,0,.2)");

  drawPath(context, "M110 76 C108 42 132 25 169 25 C207 24 231 43 229 80 L224 149 C222 181 205 208 185 221 L185 246 L213 265 L126 265 L153 245 L153 221 C130 206 114 180 112 148 Z", skin);
  drawPath(context, "M108 91 C101 61 111 38 137 28 C166 15 207 24 225 43 C235 55 235 76 228 93 L215 76 C194 78 174 69 158 58 C145 76 129 83 110 84 Z", "rgba(0,0,0,.34)", "rgba(0,0,0,.2)", 1);
  drawPath(context, "M110 105 C98 101 96 115 101 131 C104 141 109 146 115 144 L113 119 Z", "rgba(0,0,0,.1)");
  drawPath(context, "M227 105 C239 101 240 116 235 132 C232 141 228 145 222 143 L225 119 Z", "rgba(0,0,0,.12)");
  drawPath(context, "M153 217 L153 246 L127 265 L213 265 L185 246 L185 217 C177 229 163 230 153 217 Z", "rgba(0,0,0,.09)", "rgba(0,0,0,.24)", 1);

  strokePath(context, "M124 105 Q140 96 153 105", "rgba(0,0,0,.65)", 2.2);
  strokePath(context, "M185 105 Q200 96 214 104", "rgba(0,0,0,.65)", 2.2);
  strokePath(context, "M126 118 Q140 125 153 117", "rgba(0,0,0,.72)", 1.8);
  strokePath(context, "M185 117 Q199 124 212 116", "rgba(0,0,0,.72)", 1.8);
  context.fillStyle = "rgba(0,0,0,.78)";
  context.fillRect(139, 116, 4, 4);
  context.fillRect(198, 115, 4, 4);
  strokePath(context, "M170 112 L161 151 Q168 157 178 151", "rgba(0,0,0,.48)", 1.5);
  strokePath(context, "M146 178 Q169 187 193 176 Q171 197 146 178 Z", "rgba(0,0,0,.65)", 1.5);
  strokePath(context, "M126 158 Q132 193 154 210", "rgba(0,0,0,.18)", 4);
  strokePath(context, "M211 157 Q205 192 185 210", "rgba(0,0,0,.28)", 5);
  strokePath(context, "M145 218 Q168 234 192 216", "rgba(0,0,0,.22)", 3);
}

function drawWoman(context: CanvasRenderingContext2D) {
  const skin = context.createLinearGradient(120, 55, 220, 215);
  skin.addColorStop(0, "rgba(0,0,0,.02)");
  skin.addColorStop(0.6, "rgba(0,0,0,.075)");
  skin.addColorStop(1, "rgba(0,0,0,.16)");

  drawPath(context, "M99 96 C94 51 121 20 168 20 C217 18 244 50 238 103 L248 210 Q231 234 205 240 L196 206 L135 207 L126 242 Q101 231 91 211 Z", "rgba(0,0,0,.25)", "rgba(0,0,0,.18)", 1);
  drawPath(context, "M120 79 C126 46 147 35 171 36 C199 35 219 53 222 82 L217 151 C214 184 195 211 170 222 C144 211 124 184 120 151 Z", skin);
  drawPath(context, "M112 113 C103 68 117 36 151 25 C180 12 218 28 231 55 C210 60 187 54 166 42 C156 68 138 91 115 105 Z", "rgba(0,0,0,.4)", "rgba(0,0,0,.16)", 1);
  drawPath(context, "M221 78 Q241 139 224 204 L205 223 Q220 172 211 127 Z", "rgba(0,0,0,.34)", "transparent", 0);
  drawPath(context, "M117 91 Q101 153 119 211 L139 225 Q123 170 130 123 Z", "rgba(0,0,0,.28)", "transparent", 0);
  drawPath(context, "M153 214 L151 246 L126 265 L214 265 L188 246 L186 213 Q170 232 153 214 Z", "rgba(0,0,0,.07)", "rgba(0,0,0,.22)", 1);

  strokePath(context, "M129 105 Q142 97 155 103", "rgba(0,0,0,.55)", 1.6);
  strokePath(context, "M184 103 Q198 96 211 103", "rgba(0,0,0,.55)", 1.6);
  strokePath(context, "M128 118 Q141 126 155 116", "rgba(0,0,0,.75)", 1.5);
  strokePath(context, "M184 116 Q198 125 212 115", "rgba(0,0,0,.75)", 1.5);
  strokePath(context, "M128 117 L123 114 M212 115 L217 111", "rgba(0,0,0,.65)", 1.2);
  context.fillStyle = "rgba(0,0,0,.78)";
  context.fillRect(141, 116, 3.5, 3.5);
  context.fillRect(198, 114, 3.5, 3.5);
  strokePath(context, "M170 113 L163 150 Q169 155 177 150", "rgba(0,0,0,.42)", 1.3);
  drawPath(context, "M148 178 Q158 170 169 176 Q180 169 192 176 Q172 195 148 178 Z", "rgba(0,0,0,.28)", "rgba(0,0,0,.48)", 1);
  strokePath(context, "M151 178 Q170 181 189 176", "rgba(0,0,0,.55)", 1);
  strokePath(context, "M132 158 Q139 193 157 207", "rgba(0,0,0,.13)", 3.5);
  strokePath(context, "M207 157 Q200 191 184 207", "rgba(0,0,0,.2)", 4);
}

function sampleShape(shape: MorphShape, columns: number, rows: number, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return new Float32Array(columns * rows);

  if (shape === "brain") drawBrain(context);
  if (shape === "man") drawMan(context);
  if (shape === "woman") drawWoman(context);

  const pixels = context.getImageData(0, 0, width, height).data;
  const samples = new Float32Array(columns * rows);
  const cellWidth = width / columns;
  const cellHeight = height / rows;

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      let strongestAlpha = 0;
      for (const offset of [0.25, 0.75]) {
        for (const otherOffset of [0.25, 0.75]) {
          const x = Math.min(width - 1, Math.floor((column + offset) * cellWidth));
          const y = Math.min(height - 1, Math.floor((row + otherOffset) * cellHeight));
          strongestAlpha = Math.max(strongestAlpha, (pixels[(y * width + x) * 4 + 3] ?? 0) / 255);
        }
      }
      samples[row * columns + column] = strongestAlpha;
    }
  }
  return samples;
}

export function DigitalMorph() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof Path2D === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const width = 340;
    const height = 290;
    const columns = 58;
    const rows = 50;
    const shapes = Object.fromEntries(MORPH_SHAPES.map((shape) => [shape, sampleShape(shape, columns, rows, width, height)])) as Record<MorphShape, Float32Array>;
    const cellWidth = width / columns;
    const cellHeight = height / rows;
    const foreground = getComputedStyle(canvas).color;
    const accent = getComputedStyle(canvas).getPropertyValue("--leaf").trim() || foreground;
    let animationFrame = 0;
    const startedAt = performance.now();

    const render = (now: number) => {
      const { from, to, progress } = getMorphFrame(now - startedAt);
      const fromSamples = shapes[from];
      const toSamples = shapes[to];
      const movement = Math.sin(progress * Math.PI);
      const brainWeight = (from === "brain" ? 1 - progress : 0) + (to === "brain" ? progress : 0);
      context.clearRect(0, 0, width, height);

      if (brainWeight > 0.01) {
        context.globalAlpha = brainWeight * 0.28;
        context.strokeStyle = foreground;
        context.lineWidth = 0.65;
        context.beginPath();
        connections.forEach(([x1, y1, x2, y2]) => {
          context.moveTo(x1, y1);
          context.lineTo(x2, y2);
        });
        context.stroke();
      }

      for (let index = 0; index < fromSamples.length; index += 1) {
        const fromAlpha = fromSamples[index] ?? 0;
        const toAlpha = toSamples[index] ?? 0;
        const alpha = fromAlpha + (toAlpha - fromAlpha) * progress;
        const shimmer = Math.sin(index * 12.9898) * 0.5 + 0.5;
        const visible = Math.max(0, alpha - movement * shimmer * 0.12);
        if (visible < 0.035) continue;

        const column = index % columns;
        const row = Math.floor(index / columns);
        const driftX = Math.sin(index * 2.17) * movement * 3.2;
        const driftY = Math.cos(index * 1.73) * movement * 3.2;
        const size = Math.max(0.65, Math.min(cellWidth * 0.82, 0.65 + visible * cellWidth * 0.95));
        context.globalAlpha = Math.min(0.82, 0.22 + visible * 1.3);
        context.fillStyle = shimmer > 0.985 ? accent : foreground;
        context.fillRect(column * cellWidth + (cellWidth - size) / 2 + driftX, row * cellHeight + (cellHeight - size) / 2 + driftY, size, size);
      }

      context.globalAlpha = 1;
      animationFrame = requestAnimationFrame(render);
    };

    setReady(true);
    animationFrame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrame);
  }, []);

  return (
    <div className="relative mx-auto aspect-[340/290] h-full max-w-full" role="img" aria-label="Un cerveau numérique se transforme en visage d’homme, puis en visage de femme, avant de redevenir un cerveau.">
      <div className={ready ? "invisible h-full w-full" : "h-full w-full"}><StaticBrain /></div>
      <canvas ref={canvasRef} width={340} height={290} className="digital-morph absolute inset-0 h-full w-full text-foreground" aria-hidden="true" />
    </div>
  );
}
