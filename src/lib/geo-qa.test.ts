import { describe, it, expect } from "vitest";
import { fieldQA, groupQA } from "./geo-qa";

const base: any = { region: null, dong: null, buildingType: null, symptom: null, parts: [], methods: [], serviceNames: [], pipes: [] };

describe("geo-qa", () => {
  it("본문 정보가 없으면 질문을 만들지 않음", () => {
    expect(fieldQA(base)).toEqual([]);
  });
  it("확인된 증상만 답변에 사용", () => {
    const qa = fieldQA({ ...base, symptom: "천장 누수" });
    expect(qa).toHaveLength(1);
    expect(qa[0].a).toContain("천장 누수");
  });
  it("topic 현장 수는 실제 묶음 수와 일치", () => {
    const qa = groupQA("안산 빌라누수", [base, base, base]);
    expect(qa[0].a).toContain("3곳");
  });
});

import { regionQA, serviceQA } from "./geo-qa";
describe("region/service qa", () => {
  it("현장 없으면 질문 없음", () => {
    expect(regionQA("안산", [])).toEqual([]);
    expect(serviceQA("누수탐지", [])).toEqual([]);
  });
  it("공법 정보 없으면 방법 질문 생략", () => {
    const qa = serviceQA("누수탐지", [{ ...base, symptom: "천장 누수" }]);
    expect(qa.some((x) => x.q.includes("방법"))).toBe(false);
  });
});
