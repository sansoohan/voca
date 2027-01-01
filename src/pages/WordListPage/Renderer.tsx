// pages/WordListPage/Renderer.tsx
import { useState } from 'react';
import { Link, generatePath } from 'react-router-dom';

import { ROUTE_SIGN_IN, ROUTE_USER_WORDS, ROUTE_USER_WORDS_EDIT } from '~/constants/routes';
import { PaginationControls } from '~/components/PaginationControls';
import { HamburgerMenu } from '~/components/HamburgerMenu';
import { HamburgerDivider } from '~/components/HamburgerDivider';
import { LogoutButton } from '~/components/LogoutButton';

import { PrintMenuItem } from './components/WordbookPrint';
import { WordListFrame } from './components/WordListFrame';
import { MyWordbooksModal } from './components/MyWordbooksModal';
import { RecentWordbooksModal } from './components/RecentWordbooksModal';

import { shuffledCopy } from './wordOrder';
import { useWordListPage } from './Provider';
import { paginate } from '~/utils/editor';
import type { PageSize } from '~/types/editor';
import type { DisplayLines } from '~/types/bookmark';

const lineLabels = { 1: '첫 줄', 2: '둘째 줄', 3: '셋째 줄' } as const;

export default function WordListPageRenderer() {
  const {
    uid,
    resolvedFilename,
    nav,
    currentUserUid,
    error,
    loading,
    wordItemFontSize,
    wordIndex,
    displayLines,
    searchQuery,
    searchLines,
    availableLines,
    shuffleWordIndices,
    filteredIndices,
    rawLines,
    viewIndices,
    saveBookmark,
    saveFailed,
    showMyWordbooks,
    setShowMyWordbooks,
    showRecentWordbooks,
    setShowRecentWordbooks,
  } = useWordListPage();

  const [capacity, setCapacity] = useState(1);
  const [preferredSize, setPreferredSize] = useState<PageSize | 'auto'>('auto');
  const selectedSize = preferredSize !== 'auto' && preferredSize <= capacity ? preferredSize : 'auto';
  const pageSize = selectedSize === 'auto' ? capacity : selectedSize;

  // 화면 크기나 표시 줄 수가 바뀌어도 북마크의 단어가 있는 페이지를 유지한다.
  const {
    totalPages,
    safePageIndex,
    pageStart,
    pagedItems: pageIndices,
  } = paginate(viewIndices, pageSize, Math.floor(wordIndex / pageSize));

  const canEdit = currentUserUid === uid;
  const isLoggedIn = !!currentUserUid;
  const hasPages = totalPages > 0;
  const canCycle = totalPages > 1;
  const prevPage = safePageIndex === 0 ? totalPages - 1 : safePageIndex - 1;
  const nextPage = safePageIndex + 1 === totalPages ? 0 : safePageIndex + 1;

  const goToPage = (index: number) => {
    if (!hasPages || index === safePageIndex) return;
    saveBookmark({ wordIndex: Math.floor(index) * pageSize });
  };

  const handleDisplayLines = (count: DisplayLines) => {
    if (count === displayLines) return;
    setPreferredSize('auto');
    saveBookmark({ displayLines: count });
  };

  const handleSearchChange = (q: string) => {
    saveBookmark({ wordIndex: 0, searchQuery: q, shuffleWordIndices: null });
  };

  const allSelected = searchLines.length === availableLines;
  const handleSearchLine = (line: DisplayLines) => {
    const selected = searchLines.includes(line)
      ? searchLines.filter(item => item !== line)
      : [...searchLines, line];
    if (selected.length) saveBookmark({ searchLines: selected });
  };

  const handleShuffle = () => {
    saveBookmark({ wordIndex: 0, shuffleWordIndices: shuffledCopy(filteredIndices) });
  };

  const handleShuffleClear = () => {
    saveBookmark({ wordIndex: 0, shuffleWordIndices: null });
  };

  if (error) {
    return (
      <div className="container py-5">
        <p>{error}</p>
        <Link to={ROUTE_SIGN_IN} className="link-light">
          로그인 페이지로 이동
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container py-5">
        <p>로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="container wordlist-root">
      <div className="wordlist-header">
        <div className="wordlist-core-title">
          <span className="wordlist-core-title-main">Word Flow Core</span>
          <span className="wordlist-core-title-sub">
            한 눈에 읽고, 느낌만 파악하고, 바로 다음 단어로 넘어가기.
          </span>
        </div>

        <HamburgerMenu>
          <li className="wordlist-line-options">
            <span className="dropdown-header">단어당 표시 줄 수</span>
            <div className="btn-group w-100" role="group" aria-label="단어당 표시 줄 수">
              {([1, 2, 3] as const).map(count => (
                <button
                  key={count}
                  type="button"
                  className="btn btn-sm btn-outline-light"
                  aria-pressed={displayLines === count}
                  onClick={() => handleDisplayLines(count)}
                >
                  {count}줄
                </button>
              ))}
            </div>
          </li>

          {availableLines > 1 && (
            <li className="wordlist-line-options">
              <div className="wordlist-scope-header">
                <span className="dropdown-header">검색 영역</span>
                <button
                  type="button"
                  className="btn btn-link btn-sm"
                  disabled={allSelected}
                  onClick={event => {
                    event.stopPropagation();
                    saveBookmark({ searchLines: null });
                  }}
                >
                  전체 선택
                </button>
              </div>
              <div className="wordlist-scopes" role="group" aria-label="검색 영역">
                {([1, 2, 3] as const).slice(0, availableLines).map(line => {
                  const checked = searchLines.includes(line);
                  const last = checked && searchLines.length === 1;
                  return (
                    <label key={line} title={last ? '한 줄 이상 선택해야 합니다' : undefined}
                      onClick={event => event.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={last}
                        onChange={() => handleSearchLine(line)}
                      />
                      {lineLabels[line]}
                    </label>
                  );
                })}
              </div>
            </li>
          )}

          <HamburgerDivider />
          <li>
            <button className="dropdown-item" type="button" onClick={handleShuffle}>
              단어 섞기
            </button>
          </li>

          {shuffleWordIndices && shuffleWordIndices.length > 0 && (
            <li>
              <button className="dropdown-item" type="button" onClick={handleShuffleClear}>
                단어 섞기 해제
              </button>
            </li>
          )}

          <li>
            <PrintMenuItem pageStart={pageStart} pageSize={pageSize} />
          </li>

          {canEdit && uid && (
            <>
              <li>
                <button
                  className="dropdown-item"
                  type="button"
                  onClick={() => nav(generatePath(ROUTE_USER_WORDS_EDIT, { uid, filename: resolvedFilename }))}
                >
                  단어장 수정
                </button>
              </li>

              <li>
                <button className="dropdown-item" type="button" onClick={() => setShowMyWordbooks(true)}>
                  내 단어장들
                </button>
              </li>
            </>
          )}

          <li>
            <button className="dropdown-item" type="button" onClick={() => setShowRecentWordbooks(true)}>
              최근에 본 단어장들
            </button>
          </li>

          <HamburgerDivider />

          {isLoggedIn ? (
            <LogoutButton />
          ) : (
            <li>
              <button className="dropdown-item" type="button" onClick={() => nav(ROUTE_SIGN_IN)}>
                로그인
              </button>
            </li>
          )}
        </HamburgerMenu>
      </div>

      <div className="wordlist-core-row">
        <button
          type="button"
          className="wordlist-side-zone wordlist-side-zone-left"
          aria-label="이전 페이지"
          disabled={!canCycle}
          onClick={() => goToPage(prevPage)}
        >
          {hasPages ? prevPage + 1 : ''}
        </button>

        <WordListFrame
          wordItemFontSize={wordItemFontSize}
          displayLines={displayLines}
          onCapacityChange={setCapacity}
          isEmpty={rawLines.length === 0}
          pagedLines={pageIndices.map(i => rawLines[i])}
          pageStart={pageStart}
          pageSize={pageSize}
        />

        <button
          type="button"
          className="wordlist-side-zone wordlist-side-zone-right"
          aria-label="다음 페이지"
          disabled={!canCycle}
          onClick={() => goToPage(nextPage)}
        >
          {hasPages ? nextPage + 1 : ''}
        </button>
      </div>

      <div className="wordlist-footer">
        {saveFailed && (
          <span role="status" className="small text-warning">북마크를 불러오거나 저장하지 못했습니다.</span>
        )}
        <div className="input-group wordlist-search-group">
          {!allSelected && (
            <span className="input-group-text" id="word-search-scope">
              {searchLines.length === 1 ? lineLabels[searchLines[0]] : searchLines.join('·') + '줄'}만
            </span>
          )}
          <input
            className="form-control bg-black text-light wordlist-search"
            placeholder="단어 검색"
            aria-label="단어 검색"
            aria-describedby={allSelected ? undefined : 'word-search-scope'}
            value={searchQuery}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>

        <PaginationControls
          className="wordlist-pagination"
          autoPageSize={capacity}
          pageSize={selectedSize}
          pageIndex={safePageIndex}
          totalPages={totalPages}
          onPageSizeChange={setPreferredSize}
          onPageIndexChange={goToPage}
        />
      </div>

      {showMyWordbooks && uid && (
        <MyWordbooksModal
          uid={uid}
          currentFilename={resolvedFilename}
          onClose={() => setShowMyWordbooks(false)}
          onMove={(nextFilename) => {
            setShowMyWordbooks(false);
            nav(generatePath(ROUTE_USER_WORDS, { uid, filename: nextFilename }));
          }}
        />
      )}

      {showRecentWordbooks && uid && (
        <RecentWordbooksModal
          currentUid={uid}
          currentFilename={resolvedFilename}
          onClose={() => setShowRecentWordbooks(false)}
          onMove={(targetUid, targetFilename) => {
            setShowRecentWordbooks(false);
            nav(generatePath(ROUTE_USER_WORDS, { uid: targetUid, filename: targetFilename }));
          }}
        />
      )}
    </div>
  );
}
