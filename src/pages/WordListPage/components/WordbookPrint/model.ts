import { SEP } from '~/constants/editor';
import type { DisplayLines } from '~/types/bookmark';

// 실제 인쇄와 미리보기 모두 같은 A4 본문 너비를 사용한다.
export const sideMarginMm = 12;
export const contentWidthMm = (landscape: boolean) => (landscape ? 297 : 210) - 2 * sideMarginMm;

export type PrintSettings = {
  lines: DisplayLines;
  columns: 1 | 2;
  landscape: boolean;
  fontSize: number;
  monochrome: boolean;
  checkboxes: boolean;
};

export type PrintEntry = {
  index: number;
  number: number;
  parts: string[];
};

// 원본 순번이 있는 내보내기 파일(예: 3028~3282)과 일반 텍스트를 모두 지원한다.
export function readEntries(lines: string[]): PrintEntry[] {
  const used = new Set<number>();
  const entries = lines.map((line, index) => {
    const [text, , , order] = line.split(SEP, 4);
    const number = Number(order);
    if (Number.isSafeInteger(number) && number > 0) used.add(number);
    return { index, number, parts: text.split('\\n', 3).map(part => part.trim()) };
  });
  // 순번이 없거나 중복된 파일에서는 검색·섞기 전의 행 번호를 일관되게 쓴다.
  if (used.size !== lines.length) entries.forEach((entry, i) => { entry.number = i + 1; });
  return entries;
}
