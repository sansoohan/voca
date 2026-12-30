import type { CSSProperties, PointerEvent } from 'react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { useWordListPage } from '../../Provider';
import { applyOrder, shuffledCopy } from '../../wordOrder';
import { contentWidthMm, sideMarginMm, readEntries, type PrintSettings, type PrintEntry } from './model';
import { Paper, PrintDocument } from './Paper';
import './dialog.css';

type Page = { pageStart: number; pageSize: number };
type Scope = 'all' | 'search' | 'page' | 'range';
type PrintOptions = Omit<PrintSettings, 'lines'>;

// 메뉴와 Ctrl+P 모두 같은 인쇄 문서를 사용한다. 평상시에는 전체 단어장을 렌더링하지 않는다.
export function PrintMenuItem(page: Page) {
  const { rawLines } = useWordListPage();
  const [open, setOpen] = useState(false);
  const [printing, setPrinting] = useState(false);
  const disabled = !rawLines.length;

  useEffect(() => {
    if (disabled) return;
    const prepare = () => flushSync(() => setPrinting(true));
    const finish = () => setPrinting(false);
    window.addEventListener('beforeprint', prepare);
    window.addEventListener('afterprint', finish);
    return () => {
      window.removeEventListener('beforeprint', prepare);
      window.removeEventListener('afterprint', finish);
    };
  }, [disabled]);

  return (
    <>
      <button type="button" className="dropdown-item" disabled={disabled}
        aria-haspopup="dialog" onClick={() => setOpen(true)}>
        단어장 인쇄
      </button>
      {(open || printing) && createPortal(
        <PrintJob {...page} open={open} printing={printing} onClose={() => setOpen(false)} />,
        document.body,
      )}
    </>
  );
}

type JobProps = Page & { open: boolean; printing: boolean; onClose: () => void };

function PrintJob({ pageStart, pageSize, open, printing, onClose }: JobProps) {
  const {
    resolvedFilename, rawLines, displayLines, viewIndices, filteredIndices, searchQuery, shuffleWordIndices,
  } = useWordListPage();
  const title = resolvedFilename === 'default.txt' ? '기본 단어장' : resolvedFilename.replace(/\.txt$/i, '');
  const hasSearch = !!searchQuery.trim();
  const dialog = useRef<HTMLDialogElement>(null);
  const sample = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const [measuredPages, setPages] = useState<PrintEntry[][][]>([]);
  const [anchor] = useState(() => viewIndices[pageStart]);

  // 인쇄 레이아웃 전환 중 화면 크기가 바뀌어도 선택한 페이지와 원본 번호는 고정한다.
  const [book] = useState(() => readEntries(rawLines));
  const [page] = useState(() => viewIndices.slice(pageStart, pageStart + pageSize).sort((a, b) => a - b));
  const [scope, setScope] = useState<Scope>(hasSearch ? 'search' : 'all');
  const [order, setOrder] = useState(shuffleWordIndices);
  const zoomRef = useRef(1);
  const fitMode = useRef<'page' | null>('page');
  const currentPreviewPage = useRef(0);
  const pendingPage = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ scale: number; distance: number; x: number; y: number } | null>(null);
  const [settings, setSettings] = useState<PrintOptions>({
    columns: 1, landscape: false,
    fontSize: 12, monochrome: false, checkboxes: false,
  });
  const change = (patch: Partial<PrintOptions>) => setSettings(prev => ({ ...prev, ...patch }));
  const [min, max] = useMemo(() => book.reduce(([lo, hi], { number }) =>
    [Math.min(lo, number), Math.max(hi, number)], [Infinity, 0]), [book]);
  const [ranges, setRanges] = useState(() => [{ id: 0, from: String(min), to: String(max) }]);
  const nextRangeId = useRef(1);
  const updateRange = (id: number, field: 'from' | 'to', value: string) =>
    setRanges(prev => prev.map(range => range.id === id ? { ...range, [field]: value } : range));
  const addRange = () => {
    const id = nextRangeId.current++;
    setRanges(prev => [...prev, { id, from: '', to: '' }]);
  };
  const invalidRange = scope === 'range' && ranges.some(({ from, to }) =>
    !from.trim() || !to.trim() || !Number.isInteger(+from) || !Number.isInteger(+to)
    || +from < min || +to > max || +from > +to
  );

  const entries = useMemo(() => {
    if (invalidRange) return [];
    let selected: number[];
    if (scope === 'search') selected = filteredIndices;
    else if (scope === 'page') selected = page;
    else if (scope === 'range') selected = book.filter(e => ranges.some(({ from, to }) => e.number >= +from && e.number <= +to)).map(e => e.index);
    else selected = book.map(e => e.index);
    return applyOrder(selected, order).map(i => book[i]);
  }, [scope, filteredIndices, book, page, ranges, invalidRange, order]);

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!open || !el) return;
    el.showModal();
    return () => el.close();
  }, [open]);

  const paperWidth = contentWidthMm(settings.landscape);
  const fullWidth = (paperWidth + 2 * sideMarginMm) * 96 / 25.4;
  const fullHeight = (settings.landscape ? 210 : 297) * 96 / 25.4;
  useLayoutEffect(() => {
    const el = sample.current;
    if (!open || !el) return;
    const viewport = el.parentElement!;
    const fit = () => {
      if (!viewport.clientWidth || !fitMode.current) return;
      const widthScale = (viewport.clientWidth - 32) / fullWidth;
      const scale = Math.min(widthScale, (viewport.clientHeight - 32) / fullHeight);
      zoomRef.current = Math.max(0.01, Math.min(4, scale));
      el.style.setProperty('--wb-scale', String(zoomRef.current));
      const target = el.children[currentPreviewPage.current];
      if (target) viewport.scrollTop += target.getBoundingClientRect().top - viewport.getBoundingClientRect().top - 16;
    };
    const observer = new ResizeObserver(fit);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [open, fullWidth, fullHeight]);

  const error = invalidRange ? `${min}~${max} 사이의 번호를 순서대로 입력해 주세요.`
    : !entries.length ? '인쇄할 단어가 없습니다.' : '';
  const pages = error ? [] : measuredPages;
  // 미리보기와 브라우저 직접 인쇄 모두 현재 단어장의 표시 줄 수를 따른다.
  const paper = { title, entries, settings: { ...settings, lines: displayLines } };
  const digits = entries.reduce((n, row) => Math.max(n, String(row.number).length), 2);
  const pageHeight = (settings.landscape ? 210 : 297) - 29;
  const paperStyle = { '--wb-page-height': `${pageHeight - 1}mm` } as CSSProperties;
  useLayoutEffect(() => {
    const el = measure.current;
    if (!el || error) return;
    let active = true;
    const calculate = () => {
      if (!active) return;
      const header = el.querySelector('.wb-paper-header')!;
      const footer = el.querySelector('.wb-page-number')!;
      const limit = (pageHeight - 1) * 96 / 25.4 - header.getBoundingClientRect().height - footer.getBoundingClientRect().height;
      const rows = Array.from(el.querySelectorAll('.wb-entries > li'));
      const result: PrintEntry[][][] = [];
      let columns: PrintEntry[][] = [[]];
      let height = 0;
      rows.forEach((row, i) => {
        const h = row.getBoundingClientRect().height;
        let column = columns[columns.length - 1];
        if (column.length && height + h > limit) {
          if (columns.length === settings.columns) { result.push(columns); columns = [[]]; }
          else columns.push([]);
          column = columns[columns.length - 1]; height = 0;
        }
        column.push(entries[i]); height += h;
      });
      if (columns[0].length) result.push(columns);
      const found = result.findIndex(p => p.some(c => c.some(e => e.index === anchor)));
      const next = Math.max(0, found);
      pendingPage.current = next;
      setPages(result);
    };
    const observer = new ResizeObserver(calculate);
    observer.observe(el);
    if (document.fonts.status === 'loading') void document.fonts.ready.then(calculate);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [entries, settings, displayLines, pageHeight, anchor, error, title]);
  const scrollPage = (index: number) => {
    currentPreviewPage.current = index;
    const el = sample.current;
    const target = el?.children[index] as HTMLElement | undefined;
    if (el && target) {
      const viewport = el.parentElement!;
      viewport.scrollTop += target.getBoundingClientRect().top - viewport.getBoundingClientRect().top - 16;
    }
  };
  useLayoutEffect(() => {
    if (!open || !measuredPages.length) return;
    const frame = requestAnimationFrame(() => scrollPage(pendingPage.current));
    return () => cancelAnimationFrame(frame);
  }, [open, measuredPages]);
  const trackPage = () => {
    const el = sample.current;
    if (!el || error) return;
    const viewport = el.parentElement!;
    const top = viewport.getBoundingClientRect().top;
    const bottom = top + viewport.clientHeight;
    let best = 0, visible = -1;
    Array.from(el.children).forEach((child, i) => {
      const r = child.getBoundingClientRect();
      const overlap = Math.max(0, Math.min(bottom, r.bottom) - Math.max(top, r.top));
      if (overlap > visible) { best = i; visible = overlap; }
    });
    if (visible > 0) currentPreviewPage.current = best;
  };
  const applyZoom = useCallback((scale: number, x: number, y: number) => {
    const el = sample.current;
    if (!el) return;
    const viewport = el.parentElement!;
    const next = Math.max(0.01, Math.min(4, scale));
    if (!Number.isFinite(next)) return;
    const before = Array.from(el.children).find(child => {
      const r = child.getBoundingClientRect(); return y >= r.top && y <= r.bottom;
    }) ?? el.children[currentPreviewPage.current];
    const old = before?.getBoundingClientRect();
    zoomRef.current = next;
    fitMode.current = null;
    el.style.setProperty('--wb-scale', String(next));
    if (before && old) {
      const after = before.getBoundingClientRect();
      viewport.scrollTop += after.top + (y - old.top) * after.height / Math.max(1, old.height) - y;
      viewport.scrollLeft += after.left + (x - old.left) * after.width / Math.max(1, old.width) - x;
    }
  }, []);
  // Ctrl+wheel is handled locally, including trackpad pinch events.
  useEffect(() => {
    const viewport = sample.current?.parentElement;
    if (!open || !viewport) return;
    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1;
      applyZoom(zoomRef.current * Math.exp(-event.deltaY * unit / 1200), event.clientX, event.clientY);
    };
    viewport.addEventListener('wheel', handleWheel, { passive: false, capture: true });
    return () => viewport.removeEventListener('wheel', handleWheel, true);
  }, [open, applyZoom]);
  const pointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'touch' && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.pointerType !== 'touch') e.currentTarget.style.cursor = e.ctrlKey ? 'zoom-in' : 'grabbing';
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const points = [...pointers.current.values()];
    if (points.length === 2) {
      const [a, b] = points;
      gesture.current = { scale: zoomRef.current, distance: b ? Math.hypot(a.x-b.x, a.y-b.y) : 0,
        x: b ? (a.x+b.x)/2 : a.x, y: b ? (a.y+b.y)/2 : a.y };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };
  const pointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    e.preventDefault();
    const previous = pointers.current.get(e.pointerId)!;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (e.pointerType !== 'touch') {
      if (e.ctrlKey) {
        e.currentTarget.style.cursor = 'zoom-in';
        applyZoom(zoomRef.current * Math.exp((previous.y - e.clientY) / 720), previous.x, previous.y);
      } else {
        e.currentTarget.style.cursor = 'grabbing';
        e.currentTarget.scrollTop += previous.y - e.clientY;
        e.currentTarget.scrollLeft += previous.x - e.clientX;
      }
      return;
    }
    const g = gesture.current;
    if (!g) {
      if (e.pointerType === 'touch') {
        e.currentTarget.scrollTop += previous.y - e.clientY;
        e.currentTarget.scrollLeft += previous.x - e.clientX;
      }
      return;
    }
    const [a, b] = [...pointers.current.values()];
    if (g.distance && b) applyZoom(g.scale * Math.hypot(a.x-b.x, a.y-b.y) / g.distance, g.x, g.y);
  };
  const pointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    gesture.current = null;
    e.currentTarget.style.cursor = '';
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };
  return (
    <>
      {!error && <div ref={measure} className="wb-measure" aria-hidden="true" style={{ ...paperStyle, width: `${paperWidth}mm` }}><Paper {...paper} digits={digits} pageColumns={[entries]} pageNumber={1} totalPages={1} /></div>}
      {printing && (error
        ? <main className="wb-print-output">{error}</main>
        : <PrintDocument {...paper} digits={digits} pages={pages} />)}
      {open && (
        <dialog className="wb-print-dialog" ref={dialog} aria-labelledby="wb-print-title"
          onCancel={e => { e.preventDefault(); onClose(); }}
          onClick={e => { if (e.target === dialog.current) onClose(); }}>
          <div className="wb-print-shell">
            <div className="wb-print-body">
              <aside className="wb-options-panel">
                <div className="wb-print-top"><h2 id="wb-print-title">단어장 인쇄</h2></div>
                <div className="wb-options">
                <label className="wb-field">
                  인쇄 범위
                  <select value={scope} onChange={e => setScope(e.target.value as Scope)}>
                    <option value="all">전체 단어장 ({book.length}개)</option>
                    {hasSearch && <option value="search">검색 결과 ({viewIndices.length}개)</option>}
                    <option value="page">현재 화면 ({page.length}개)</option>
                    <option value="range">원본 번호 지정</option>
                  </select>
                </label>
                {scope === 'range' && (
                  <div className="wb-ranges">
                    {ranges.map((range, i) => (
                      <div className="wb-range" key={range.id}>
                        <input type="number" aria-label={`${i + 1}번 범위 시작 번호`} min={min} max={max} value={range.from}
                          onChange={e => updateRange(range.id, 'from', e.target.value)} />
                        <span>~</span>
                        <input type="number" aria-label={`${i + 1}번 범위 끝 번호`} min={min} max={max} value={range.to}
                          onChange={e => updateRange(range.id, 'to', e.target.value)} />
                        <button type="button" aria-label={`${i + 1}번 범위 삭제`} disabled={ranges.length === 1}
                          onClick={() => setRanges(prev => prev.filter(r => r.id !== range.id))}>−</button>
                      </div>
                    ))}
                    <button type="button" onClick={addRange}>+ 범위 추가</button>
                  </div>
                )}
                <label className="wb-field">
                  글자 크기
                  <select value={settings.fontSize} onChange={e => change({ fontSize: +e.target.value })}>
                    {[9, 10, 11, 12, 13, 14, 15, 16].map(size => <option key={size} value={size}>{size} pt</option>)}
                  </select>
                </label>
                <div className="wb-pair">
                  <label className="wb-field">
                    용지 방향
                    <select value={settings.landscape ? 'wide' : 'tall'} onChange={e => change({ landscape: e.target.value === 'wide' })}>
                      <option value="tall">A4 세로</option>
                      <option value="wide">A4 가로</option>
                    </select>
                  </label>
                  <label className="wb-field">
                    단 구성
                    <select value={settings.columns} onChange={e => change({ columns: +e.target.value as 1 | 2 })}>
                      <option value="1">1단</option>
                      <option value="2">2단</option>
                    </select>
                  </label>
                </div>
                <div className="wb-checks">
                  <label><input type="checkbox" checked={!!order?.length}
                    onChange={e => setOrder(e.target.checked ? shuffledCopy(book.map(row => row.index)) : null)} />섞기</label>
                  <label><input type="checkbox" checked={settings.checkboxes}
                    onChange={e => change({ checkboxes: e.target.checked })} />체크칸</label>
                  <label><input type="checkbox" checked={settings.monochrome}
                    onChange={e => change({ monochrome: e.target.checked })} />흑백</label>
                </div>
                </div>
            <div className="wb-print-bottom">
              <button type="button" className="wb-dismiss" onClick={onClose}>닫기</button>
              <button type="button" className="wb-submit" disabled={!!error || !pages.length} onClick={() => window.print()}>
                인쇄 / PDF 저장
              </button>
            </div>
              </aside>
              <section className="wb-preview" aria-label="인쇄 미리보기">
                <div className="wb-sample-scroll" onScroll={trackPage}
                  onDragStart={e => e.preventDefault()} onMouseDown={e => { if (e.ctrlKey) e.preventDefault(); }} onPointerDown={pointerDown} onPointerMove={pointerMove}
                  onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}>
                  <div ref={sample} className="wb-sample">
                    {error ? <p role="alert">{error}</p> : pages.map((columns, i) => (
                      <div className="wb-preview-page" key={i} style={{ ...paperStyle, width: `${paperWidth + 2 * sideMarginMm}mm`, minHeight: `${pageHeight + 29}mm`, padding: `13mm ${sideMarginMm}mm 16mm` }}>
                        <Paper {...paper} digits={digits} pageColumns={columns} pageNumber={i + 1} totalPages={pages.length} />
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>

          </div>
        </dialog>
      )}
    </>
  );
}
