export type DisplayLines = 1 | 2 | 3;

export type Bookmark = {
  wordbookPath: string;
  wordIndex: number;
  updatedAt: number;
  searchQuery?: string | null;
  shuffleWordIndices?: number[] | null;
  /** 이 사용자가 이 단어장에서 볼 줄 수. 기존 북마크는 1줄로 연다. */
  displayLines?: DisplayLines;
};
