import OpengraphImage, { alt, contentType, size } from "./opengraph-image";

export const dynamic = "force-static";
export { alt, contentType, size };

export default function TwitterImage() {
  return OpengraphImage();
}
