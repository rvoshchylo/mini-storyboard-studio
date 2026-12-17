import { useTranslation } from 'react-i18next';
import { Toolbar } from './components/Toolbar';
import { Workspace } from './components/Workspace';
import { useBoardQuery } from './queries/board';

export function App() {
  const { t } = useTranslation();
  const { data: board, isError: offline } = useBoardQuery();

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16">
      <Toolbar />
      {board && offline && (
        <div
          className="fixed bottom-4 left-1/2 z-20 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-control border border-warn bg-warn-soft px-3 py-2 text-sm text-warn"
          role="status"
        >
          {t('connection.lost')}
        </div>
      )}
      {board ? (
        <Workspace board={board} />
      ) : (
        <p className="py-12 text-center text-muted">
          {offline ? t('connection.waiting') : t('connection.loading')}
        </p>
      )}
    </main>
  );
}
