// 시공사례 사진 주소 계산. 저장소·브라우저에 의존하지 않는 순수 함수만 둔다.
export const CASE_IMAGE_BUCKET = "field-case-images";
/** 대표 이미지 외에 올릴 수 있는 추가 사진 수 (상세 페이지 사진첩이 9장까지 보여 준다). */
export const MAX_EXTRA_IMAGES = 8;

const MARKER = `/storage/v1/object/public/${CASE_IMAGE_BUCKET}/`;

/** 업로드된 사진 주소면 저장소 안의 파일 경로를, 외부 주소면 null을 돌려준다. */
export function storagePath(url: string): string | null {
  const at = url.indexOf(MARKER);
  if (at < 0) return null;
  const path = url.slice(at + MARKER.length).split(/[?#]/)[0] ?? "";
  return path ? decodeURIComponent(path) : null;
}

/** 저장 후 더 이상 쓰이지 않는 사진만 고른다. 아직 쓰이는 사진은 절대 포함하지 않는다. */
export function unusedImages(before: string[], after: string[]): string[] {
  const kept = new Set(after);
  return [...new Set(before)].filter((u) => !kept.has(u));
}

/** 시공사례 한 건의 사진 전체: 대표 이미지가 맨 앞, 중복 제거. */
export function caseImages(c: { image_url: string | null; image_urls: string[] }): string[] {
  return [...new Set([c.image_url, ...c.image_urls].filter((u): u is string => !!u))];
}
