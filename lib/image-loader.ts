/** Pictures shown with next/image come in five widths, made once by scripts/make-images.mjs. */
export default function loader({ src, width }: { src: string; width: number }) {
  return `/img${src.replace(/\.\w+$/, "")}-${width}.webp`;
}
