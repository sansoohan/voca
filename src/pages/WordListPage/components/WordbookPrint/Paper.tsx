import type { CSSProperties } from 'react';
import { sideMarginMm, type PrintEntry, type PrintSettings } from './model';
import './paper.css';

type PaperProps = {
  title: string;
  entries: PrintEntry[];
  settings: PrintSettings;
  pageColumns?: PrintEntry[][];
  totalCount?: number;
  digits?: number;
  pageNumber?: number;
  totalPages?: number;
};

const marks: Record<string, string> = {
  '(': 'round', ')': 'round', '{': 'brace', '}': 'brace',
  '<': 'tag', '>': 'tag', '→': 'arrow',
};

// 단어장 화면처럼 한 항목의 표제, 뜻, 예문에 걸쳐 대괄호 깊이를 이어 간다.
function createHighlighter() {
  let squareDepth = 0;

  function highlightSquares(text: string) {
    if (!/[[\]]/.test(text)) return text;
    return text.split(/([[\]])/g).map((token, i) => {
      if (i % 2 === 0) return token;
      if (token === ']') squareDepth = Math.max(0, squareDepth - 1);
      const depth = squareDepth % 5;
      if (token === '[') squareDepth++;
      return <span key={i} className="wb-mark-square" data-depth={depth}>{token}</span>;
    });
  }

  // 태그도 HTML로 해석하지 않고 원문 그대로 표시한다.
  return (text: string) => text.replace(/→[ \t]+/g, '→\u00a0')
    .split(/(<[^<>]+>|[(){}<>→])/g)
    .map((token, i) => {
      const content = highlightSquares(token);
      if (i % 2 === 0) return content;
      const mark = token.startsWith('<') ? 'tag' : marks[token];
      return <span className={`wb-mark-${mark}`} key={i}>{content}</span>;
    });
}

function EntryText({ parts, lines }: { parts: string[]; lines: PrintSettings['lines'] }) {
  const highlight = createHighlighter();
  const first = parts[0] ?? '';
  // 설정한 줄 수만큼만 만들고, 원문에 없는 줄은 빈칸으로 남긴다.
  const rest = Array.from({ length: lines - 1 }, (_, i) => parts[i + 1] ?? '');
  const dash = first.indexOf(' — ');
  return (
    <div className="wb-entry-text">
      <div className="wb-definition">
        <strong>{highlight(dash < 0 ? first : first.slice(0, dash))}</strong>
        {dash >= 0 && <span className="wb-meaning"> {highlight(first.slice(dash + 1))}</span>}
      </div>
      {rest.map((part, i) => (
        <div key={i} className="wb-example" data-arrow={part.startsWith('→')}>{highlight(part)}</div>
      ))}
    </div>
  );
}

// 설정창과 실제 인쇄에서 같은 HTML을 쓴다. 미리보기에서는 앞부분만 그린다.
export function Paper({ title, entries, settings, pageColumns, totalCount, digits: fixedDigits, pageNumber, totalPages }: PaperProps) {
  const { fontSize, columns, monochrome, checkboxes } = settings;
  const rows = entries;
  const digits = fixedDigits ?? entries.reduce((n, row) => Math.max(n, String(row.number).length), 2);
  return (
    <article
      lang="ko"
      className="wb-paper"
      data-mono={monochrome}
      style={{ fontSize: `${fontSize}pt`, '--wb-digits': digits } as CSSProperties}
    >
      <header className="wb-paper-header">
        <span className="wb-brand">
          <svg aria-hidden="true" width="15" height="18" viewBox="0 0 15 18" fill="none">
            <path d="M2 1.5h11v15L7.5 13 2 16.5zM5 5h5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
          </svg>
          VOCABOOK
        </span>
        <h1>{title}</h1>
        <span className="wb-count">{(totalCount ?? entries.length).toLocaleString('ko-KR')}개</span>
      </header>
      <div className="wb-column-grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {(pageColumns ?? [rows]).map((column, i) => <ol key={i} className="wb-entries">
        {column.map(entry => (
          <li key={entry.index}>
            {checkboxes && <span className="wb-box" aria-hidden="true" />}
            <span className="wb-num">{entry.number}</span>
            <EntryText parts={entry.parts} lines={settings.lines} />
          </li>
        ))}
      </ol>)}
      </div>
      {pageNumber != null && <footer className="wb-page-number">{pageNumber} / {totalPages}</footer>}
    </article>
  );
}

// 인쇄하는 동안에만 @page를 적용해 앱의 다른 화면에 영향을 주지 않는다.
export function PrintDocument(props: PaperProps & { pages: PrintEntry[][][] }) {
  const orientation = props.settings.landscape ? 'landscape' : 'portrait';
  return (
    <main className="wb-print-output" style={{ '--wb-page-height': `${(props.settings.landscape ? 210 : 297) - 30}mm` } as CSSProperties}>
      <style>{`
        @page {
          size: A4 ${orientation};
          margin: 13mm ${sideMarginMm}mm 16mm;

        }
      `}</style>
      {props.pages.map((pageColumns, i) => <Paper key={i} {...props} pageColumns={pageColumns} pageNumber={i + 1} totalPages={props.pages.length} />)}
    </main>
  );
}
