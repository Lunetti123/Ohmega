/**
 * Logo da Ohmega. É o único lugar do app que desenha a marca: nada de "Ω" de fonte, raio ou
 * texto no lugar dela. O símbolo é o vetor reconstruído do original (public/brand/simbolo.svg)
 * e o nome vem do wordmark oficial (PNG em public/brand/).
 *
 * Tamanhos mínimos da marca: símbolo 24 px de altura; nome 14 px de altura. No conjunto
 * (variant="full") o nome mede 42,6% da altura do símbolo, então o conjunto pede size >= 33.
 */

export type LogoVariant = 'symbol' | 'wordmark' | 'full';

/**
 * brand: símbolo verde e nome branco (o conjunto oficial sobre fundo escuro).
 * green: tudo verde. white: tudo branco (por exemplo, sobre uma superfície verde).
 */
export type LogoTone = 'brand' | 'green' | 'white';

export interface LogoProps {
  /** symbol: só o Ω. wordmark: só o nome. full: símbolo e nome lado a lado. */
  variant?: LogoVariant;
  tone?: LogoTone;
  /** Altura em px: do símbolo (symbol e full) ou do nome (wordmark). */
  size?: number;
  className?: string;
  /** Texto alternativo da logo. Padrão: "Ohmega". */
  label?: string;
  /** Use quando o nome já aparece em texto ao lado: o leitor de tela não o repete. */
  decorative?: boolean;
}

// Mesmo desenho de public/brand/simbolo.svg (viewBox 0 0 1200 1086)
const SYMBOL_PATH =
  'M362.58 12.69A100.5 100.5 0 0 1 444.82 196.1A379.3 379.3 0 0 0 446.33 888.98A100.5 100.5 0 0 1 405.61 1081.36L81.88 1081.36A77.98 77.98 0 0 1 81.88 925.4L164.22 925.4A580.3 580.3 0 0 1 362.58 12.69ZM837.42 12.69A100.5 100.5 0 0 0 755.18 196.1A379.3 379.3 0 0 1 753.67 888.98A100.5 100.5 0 0 0 794.39 1081.36L1118.12 1081.36A77.98 77.98 0 0 0 1118.12 925.4L1035.78 925.4A580.3 580.3 0 0 0 837.42 12.69Z';
const SYMBOL_RATIO = 1200 / 1086; // largura / altura
const WORDMARK_RATIO = 8.2176; // largura / altura do wordmark sem a margem transparente
// Proporções do conjunto horizontal oficial, medidas na arte de referência
const FULL_WORDMARK_HEIGHT = 0.426; // altura do nome / altura do símbolo
const FULL_GAP = 0.44; // espaço entre símbolo e nome / altura do símbolo

// Classes completas, para o Tailwind encontrá-las no código
const SYMBOL_FILL: Record<LogoTone, string> = {
  brand: 'fill-ohmega-green',
  green: 'fill-ohmega-green',
  white: 'fill-white',
};
const WORDMARK_FILE: Record<LogoTone, 'verde' | 'branco'> = {
  brand: 'branco',
  green: 'verde',
  white: 'branco',
};

interface PartProps {
  height: number;
  tone: LogoTone;
  className?: string;
  /** null: parte decorativa, escondida dos leitores de tela */
  label: string | null;
}

function LogoSymbol({ height, tone, className = '', label }: PartProps) {
  return (
    <svg
      viewBox="0 0 1200 1086"
      width={Math.round(height * SYMBOL_RATIO * 100) / 100}
      height={height}
      className={`shrink-0 ${SYMBOL_FILL[tone]} ${className}`.trim()}
      role={label ? 'img' : undefined}
      aria-label={label ?? undefined}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path d={SYMBOL_PATH} />
    </svg>
  );
}

function LogoWordmark({ height, tone, className = '', label }: PartProps) {
  const file = WORDMARK_FILE[tone];
  const width = Math.round(height * WORDMARK_RATIO);
  return (
    <img
      src={`/brand/wordmark-${file}-480.png`}
      srcSet={`/brand/wordmark-${file}-480.png 480w, /brand/wordmark-${file}.png 960w`}
      sizes={`${width}px`}
      width={width}
      height={Math.round(height * 100) / 100}
      alt={label ?? ''}
      draggable={false}
      className={`shrink-0 select-none ${className}`.trim()}
    />
  );
}

export default function Logo({
  variant = 'full',
  tone = 'brand',
  size = 32,
  className = '',
  label = 'Ohmega',
  decorative = false,
}: LogoProps) {
  const name = decorative ? null : label;

  if (variant === 'symbol') {
    return <LogoSymbol height={size} tone={tone} className={className} label={name} />;
  }
  if (variant === 'wordmark') {
    return <LogoWordmark height={size} tone={tone} className={className} label={name} />;
  }

  return (
    <span
      role={name ? 'img' : undefined}
      aria-label={name ?? undefined}
      aria-hidden={name ? undefined : true}
      className={`inline-flex shrink-0 items-center ${className}`.trim()}
      style={{ gap: size * FULL_GAP, height: size }}
    >
      <LogoSymbol height={size} tone={tone} label={null} />
      <LogoWordmark height={size * FULL_WORDMARK_HEIGHT} tone={tone} label={null} />
    </span>
  );
}
