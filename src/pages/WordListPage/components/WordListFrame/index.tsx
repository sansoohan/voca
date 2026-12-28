// pages/WordListPage/components/WordListFrame/index.tsx
import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { SEP } from '~/constants/editor';
import type { DisplayLines } from '~/types/bookmark';

import './index.css';

type WordListFrameProps = {
  wordItemFontSize: string;
  displayLines: DisplayLines;
  onCapacityChange: (capacity: number) => void;
  isEmpty: boolean;
  pagedLines: string[];
  pageStart: number;
  pageSize: number;
};

const symbolClasses = new Map([
  ['(', 'wf-paren'], [')', 'wf-paren'],
  ['{', 'wf-brace'], ['}', 'wf-brace'],
  ['<', 'wf-angle'], ['>', 'wf-angle'],
  ['→', 'wf-arrow'],
]);

function renderWord(word: string, displayLines: DisplayLines) {
  let squareDepth = 0;

  // 파일의 한 행은 한 단어다. 표시 한도를 넘긴 부분은 DOM에 넣지 않는다.
  return word.split('\\n', displayLines).map((part, lineIndex) => {
    const line = part.trim();
    return (
      <span key={lineIndex} className="wordlist-core-line" title={line}>
        {line.split(/([[\](){}<>→])/g).map((token, index) => {
          let cls = symbolClasses.get(token);
          if (token === '[' || token === ']') {
            if (token === ']') squareDepth = Math.max(0, squareDepth - 1);
            cls = `wf-sq-depth-${squareDepth % 5}`;
            if (token === '[') squareDepth++;
          }
          return cls ? <span key={index} className={`wf-br ${cls}`}>{token}</span> : token;
        })}
      </span>
    );
  });
}

export function WordListFrame({
  wordItemFontSize,
  displayLines,
  onCapacityChange,
  isEmpty,
  pagedLines,
  pageStart,
  pageSize,
}: WordListFrameProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);

  // 실제 목록 영역과 같은 스타일의 한 항목을 측정한다. 빈 목록에서도 동작한다.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const measure = measureRef.current;
    if (!viewport || !measure) return;

    const update = () => {
      const available = viewport.getBoundingClientRect().height;
      const itemHeight = measure.getBoundingClientRect().height;
      if (itemHeight > 0) {
        onCapacityChange(Math.max(1, Math.floor(available / itemHeight)));
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [displayLines, wordItemFontSize, onCapacityChange]);

  const padCount = pagedLines.length ? pageSize - pagedLines.length : 0;

  return (
    <div
      className="bg-black wordlist-core-zone wordlist-core-zone-visible"
      style={{ fontSize: wordItemFontSize, '--word-lines': displayLines } as CSSProperties}
    >
      <div className="wordlist-core-frame">
        <div className="wordlist-core-viewport" ref={viewportRef}>
          <div className="wordlist-core-measure" ref={measureRef} aria-hidden="true" />

          <ul key={pageStart} className="wordlist-core-list">
            {pagedLines.length === 0 && (
              <li className="text-secondary wordlist-core-empty">
                {isEmpty
                  ? '단어가 없습니다. 에디터에서 단어를 추가해 주세요.'
                  : '검색 결과가 없습니다.'}
              </li>
            )}

            {pagedLines.map((line, index) => {
              const [word, link] = line.split(SEP, 2);
              const href = link?.trim();
              const content = renderWord(word, displayLines);
              return (
                <li key={pageStart + index} className="wordlist-core-item fw-bold">
                  {href ? (
                    <a href={href} className="text-decoration-none wordlist-core-link">
                      {content}
                    </a>
                  ) : (
                    <span className="wordlist-core-word">{content}</span>
                  )}
                </li>
              );
            })}

            {Array.from({ length: padCount }, (_, i) => (
              <li
                key={`pad-${i}`}
                className="wordlist-core-item wordlist-core-item-pad"
                aria-hidden="true"
              />
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
