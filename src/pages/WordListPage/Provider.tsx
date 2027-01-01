// pages/WordListPage/Provider.tsx
import React, { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ref as storageRef } from 'firebase/storage';
import { ref as rtdbRef, get, push, set as rtdbSet } from 'firebase/database';

import { SEP } from '~/constants/editor';
import { applyOrder } from './wordOrder';
import { useApp } from '~/contexts/AppContext';
import { useAuth } from '~/contexts/AuthContext';
import { VITE_VOCA_ENV, storage, database } from '~/constants/firebase';
import { DEFAULT_WORDBOOK_FILENAME, getWordbookPath } from '~/utils/storage';
import { readBookmarkIndexDb, updateBookmarkIndexDb, stripUndefinedDeep } from '~/utils/bookmarkIdb';
import type { Bookmark, DisplayLines } from '~/types/bookmark';
import { loadWordbookTextCached } from '~/utils/wordbookIdb';
import { writeLastWordbook } from '~/utils/userWordbookIdb';

// 비어 있거나 유효한 줄이 하나도 없는 설정은 전체 선택으로 복구한다.
function resolveSearchLines(lines: DisplayLines[] | null | undefined, limit: number) {
  const available = ([1, 2, 3] as const).slice(0, limit);
  const selected = available.filter(line => lines?.includes(line));
  return selected.length ? selected : available;
}

type BookmarkChange = Partial<Pick<Bookmark, 'wordIndex' | 'displayLines' | 'searchQuery' | 'searchLines' | 'shuffleWordIndices'>>;

type WordListPageContextValue = {
  uid: string | undefined;
  resolvedFilename: string;
  nav: ReturnType<typeof useNavigate>;
  currentUserUid: string | null;

  error: string | null;
  loading: boolean;
  wordItemFontSize: string;
  wordIndex: number;
  displayLines: DisplayLines;
  searchQuery: string;
  searchLines: DisplayLines[];
  availableLines: DisplayLines;
  shuffleWordIndices: number[] | null;
  filteredIndices: number[];
  rawLines: string[];
  viewIndices: number[];
  saveBookmark: (change: BookmarkChange) => void;
  saveFailed: boolean;

  showMyWordbooks: boolean;
  setShowMyWordbooks: React.Dispatch<React.SetStateAction<boolean>>;
  showRecentWordbooks: boolean;
  setShowRecentWordbooks: React.Dispatch<React.SetStateAction<boolean>>;
};

const WordListPageContext = createContext<WordListPageContextValue | null>(null);

export function useWordListPage() {
  const ctx = useContext(WordListPageContext);
  if (!ctx) throw new Error('useWordListPage must be used within WordListPageProvider');
  return ctx;
}

export function WordListPageProvider({ children }: { children: React.ReactNode }) {
  const { uid, filename } = useParams<{ uid: string; filename?: string }>();
  const resolvedFilename = filename ?? DEFAULT_WORDBOOK_FILENAME;
  const nav = useNavigate();
  const { currentUserUid } = useAuth();
  const { isMobile } = useApp();

  const wordbookPath = uid ? getWordbookPath(uid, resolvedFilename) : null;
  const bookmarksPath = currentUserUid
    ? `voca/${VITE_VOCA_ENV}/users/${currentUserUid}/bookmarks`
    : null;
  const bookmarkId = useRef<string | null>(null);
  const [bookmark, setBookmark] = useState<Bookmark | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showMyWordbooks, setShowMyWordbooks] = useState(false);
  const [showRecentWordbooks, setShowRecentWordbooks] = useState(false);

  useEffect(() => {
    if (!wordbookPath) return;
    let cancelled = false;

    const load = async () => {
      try {
        const fileRef = storageRef(storage, wordbookPath);
        const result = await loadWordbookTextCached(fileRef);
        if (cancelled) return;
        setText(result.text ?? '');
      } catch (e: any) {
        if (cancelled) return;
        console.error(e);
        setError(e.code === 'storage/object-not-found'
          ? '해당 단어장을 찾을 수 없습니다.'
          : '단어장을 불러오는 중 오류가 발생했습니다.');
        return;
      }

      const initial: Bookmark = {
        wordbookPath,
        wordIndex: 0,
        updatedAt: Date.now(),
        searchQuery: '',
        displayLines: 1,
      };

      let saved: Bookmark | null = null;
      try {
        if (bookmarksPath) {
          const baseRef = rtdbRef(database, bookmarksPath);
          const snap = await get(baseRef);
          if (cancelled) return;
          const records = (snap.val() ?? {}) as Record<string, Bookmark>;

          // 같은 파일의 북마크가 여러 개라면 가장 최근에 읽던 설정을 복원한다.
          for (const [key, data] of Object.entries(records)) {
            if (data?.wordbookPath !== wordbookPath) continue;
            if (saved && (data.updatedAt ?? 0) <= (saved.updatedAt ?? 0)) continue;
            saved = data;
            bookmarkId.current = key;
          }
          if (!saved) {
            const newRef = push(baseRef);
            bookmarkId.current = newRef.key;
            await rtdbSet(newRef, initial);
          }
        } else {
          saved = await readBookmarkIndexDb(wordbookPath, null);
          if (cancelled) return;
          if (!saved) await updateBookmarkIndexDb(initial, null);
        }
      } catch (e) {
        console.error('[Bookmark] load failed', e);
        if (!cancelled) setSaveFailed(true);
      }

      if (cancelled) return;
      const count = saved?.displayLines;
      const line = saved?.searchLine;
      setBookmark({
        ...initial,
        wordIndex: saved && Number.isFinite(saved.wordIndex) ? Math.max(0, Math.floor(saved.wordIndex)) : 0,
        searchQuery: typeof saved?.searchQuery === 'string' ? saved.searchQuery : '',
        searchLines: Array.isArray(saved?.searchLines) ? saved.searchLines
          : line === 1 || line === 2 || line === 3 ? [line] : null,
        shuffleWordIndices: Array.isArray(saved?.shuffleWordIndices) ? saved.shuffleWordIndices : null,
        displayLines: count === 2 || count === 3 ? count : 1,
      });
    };

    load();
    return () => { cancelled = true; };
  }, [wordbookPath, bookmarksPath]);

  const searchQuery = bookmark?.searchQuery ?? '';
  const shuffleWordIndices = bookmark?.shuffleWordIndices ?? null;

  // 항목을 읽을 때 한 번만 분리한다. 링크, 작성 시각, 순번은 검색에서 제외한다.
  const rawLines = useMemo(() => text.split(/\r?\n/).filter(l => l.trim() !== ''), [text]);
  const { searchRows, contentLines } = useMemo(() => {
    const searchRows = rawLines.map(row =>
      row.split(SEP, 1)[0].split('\\n').map(part => part.toLowerCase()),
    );
    const contentLines: DisplayLines = searchRows.some(parts => parts.length >= 3) ? 3
      : searchRows.some(parts => parts.length >= 2) ? 2 : 1;
    return { searchRows, contentLines };
  }, [rawLines]);

  // 표시하기로 한 줄은 비어 있어도 선택할 수 있고, 숨겨진 예문도 검색할 수 있다.
  const displayLines = bookmark?.displayLines ?? 1;
  const availableLines = displayLines > contentLines ? displayLines : contentLines;
  const searchLines = useMemo(
    () => resolveSearchLines(bookmark?.searchLines, availableLines),
    [bookmark?.searchLines, availableLines],
  );
  const filteredIndices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const indices: number[] = [];
    searchRows.forEach((parts, i) => {
      if (!q || searchLines.some(line => parts[line - 1]?.includes(q))) {
        indices.push(i);
      }
    });
    return indices;
  }, [searchRows, searchQuery, searchLines]);

  // 화면과 인쇄에서 같은 순서와 원본 번호를 사용한다.
  const viewIndices = useMemo(
    () => applyOrder(filteredIndices, shuffleWordIndices),
    [filteredIndices, shuffleWordIndices],
  );

  // 위치, 검색, 셔플, 줄 수가 하나의 북마크이므로 변경된 값만 덮어쓴다.
  const saveBookmark = useCallback((change: BookmarkChange) => {
    if (!bookmark) return;
    const next = { ...bookmark, ...change, updatedAt: Date.now() };
    const limit = Math.max(contentLines, next.displayLines ?? 1);
    const selected = resolveSearchLines(next.searchLines, limit);
    // 전체 선택은 표시 줄 수가 늘어나면 새 줄도 자동으로 포함한다.
    next.searchLines = selected.length === limit ? null : selected;
    if (next.searchQuery?.trim() && (selected.length !== searchLines.length
      || selected.some((line, i) => line !== searchLines[i]))) {
      next.wordIndex = 0;
      next.shuffleWordIndices = null;
    }
    setBookmark(next);

    const persist = async () => {
      if (!bookmarksPath) return updateBookmarkIndexDb(next, null);
      if (!bookmarkId.current) bookmarkId.current = push(rtdbRef(database, bookmarksPath)).key;
      const target = rtdbRef(database, `${bookmarksPath}/${bookmarkId.current}`);
      await rtdbSet(target, stripUndefinedDeep(next));
    };

    persist().then(() => setSaveFailed(false)).catch(e => {
      console.error('[Bookmark] save failed', e);
      setSaveFailed(true);
    });
  }, [bookmark, bookmarksPath, contentLines, searchLines]);

  useEffect(() => {
    if (!uid || uid !== currentUserUid || !wordbookPath) return;
    writeLastWordbook(uid, resolvedFilename, wordbookPath).catch(e => {
      console.error('[WordListPage] writeLastWordbook failed', e);
    });
  }, [uid, resolvedFilename, currentUserUid, wordbookPath]);

  const value: WordListPageContextValue = {
    uid,
    resolvedFilename,
    nav,
    currentUserUid,
    error,
    loading: bookmark == null,
    wordItemFontSize: isMobile ? '0.75rem' : '0.92rem',
    wordIndex: bookmark?.wordIndex ?? 0,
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
  };

  return (
    <WordListPageContext.Provider value={value}>
      {children}
    </WordListPageContext.Provider>
  );
}
