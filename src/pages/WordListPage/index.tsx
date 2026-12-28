// pages/WordListPage/index.tsx
import { useLocation } from 'react-router-dom';
import { useAuth } from '~/contexts/AuthContext';
import { WordListPageProvider } from './Provider';
import WordListPageRenderer from './Renderer';
import './index.css';

export const WordListPage = () => {
  const { pathname } = useLocation();
  const { currentUserUid, initializing } = useAuth();

  if (initializing) return <div className="container py-5">로딩 중...</div>;

  // 단어장이나 열람자가 바뀌면 이전 북마크가 새 경로에 저장되지 않도록 분리한다.
  return (
    <WordListPageProvider key={JSON.stringify([currentUserUid, pathname])}>
      <WordListPageRenderer />
    </WordListPageProvider>
  );
};
