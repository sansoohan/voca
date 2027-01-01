export type DisplayLines = 1 | 2 | 3;

export type Bookmark = {
  wordbookPath: string;
  wordIndex: number;
  updatedAt: number;
  searchQuery?: string | null;
  /** 검색 대상 줄 번호(1부터 시작). null이면 전체 선택. */
  searchLines?: DisplayLines[] | null;
  /** 이전 단일 선택 북마크를 읽을 때만 사용한다. */
  searchLine?: DisplayLines | null;
  shuffleWordIndices?: number[] | null;
  /** 이 사용자가 이 단어장에서 볼 줄 수. 기존 북마크는 1줄로 연다. */
  displayLines?: DisplayLines;
};
