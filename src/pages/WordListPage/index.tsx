// pages/WordListPage/index.tsx
import { WordListPageProvider } from './Provider';
import WordListPageRenderer from './Renderer';
import './index.css';

export const WordListPage = () => {
  return (
    <WordListPageProvider>
      <WordListPageRenderer />
    </WordListPageProvider>
  );
};
