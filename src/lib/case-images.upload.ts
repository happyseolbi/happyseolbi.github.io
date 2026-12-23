// 관리자 화면에서 시공사례 사진을 저장소에 올리고 지운다 (브라우저 전용).
import { supabase } from "@/integrations/supabase/client";
import { CASE_IMAGE_BUCKET, storagePath } from "./case-images";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_SIDE = 1920;

/** 사용자에게 그대로 보여 줄 수 있는 안내 문구를 담는다. */
export class CaseImageError extends Error {}

type Prepared = { blob: Blob; type: string };

/** 휴대폰 원본처럼 큰 사진은 긴 변 1920px JPG로 줄여 올린다. 줄일 수 없으면 원본을 쓴다. */
async function prepare(file: File): Promise<Prepared> {
  const original = { blob: file, type: file.type };
  if (file.type === "image/gif") return original;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= 1024 * 1024) {
      bitmap.close();
      return original;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return original;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (blob && blob.size < file.size) return { blob, type: "image/jpeg" };
  } catch {
    // 브라우저가 처리하지 못하는 사진은 원본 그대로 올린다.
  }
  return original;
}

/** 사진 한 장을 올리고 홈페이지에서 쓸 주소를 돌려준다. */
export async function uploadCaseImage(file: File): Promise<string> {
  if (!TYPES[file.type]) throw new CaseImageError("JPG, PNG, WEBP, GIF 이미지 파일만 올릴 수 있습니다.");
  const { blob, type } = await prepare(file);
  if (blob.size > MAX_BYTES) throw new CaseImageError("사진 한 장은 10MB 이하여야 합니다.");
  const path = `${crypto.randomUUID()}.${TYPES[type] ?? "jpg"}`;
  const bucket = supabase.storage.from(CASE_IMAGE_BUCKET);
  const { error } = await bucket.upload(path, blob, { contentType: type, cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return bucket.getPublicUrl(path).data.publicUrl;
}

/** 업로드된 사진 파일을 저장소에서 지운다. 외부 주소는 건드리지 않는다. */
export async function removeCaseImages(urls: string[]): Promise<void> {
  const paths = urls.map(storagePath).filter((p): p is string => p !== null);
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from(CASE_IMAGE_BUCKET).remove(paths);
  if (error) console.error("[case-images] remove failed:", error.message);
}
