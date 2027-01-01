import { formatDate, toWallClock } from './domain/time.ts';
import { useAppUpdate } from './offline.ts';
import { useNow } from './useNow.ts';

export function App() {
  const { date } = toWallClock(useNow());
  const update = useAppUpdate();
  return (
    <main className="page">
      <h1>{formatDate(date)}</h1>
      <p>Your lectures, shifts, gym and top 3 tasks will show here.</p>
      {update && (
        <div className="update" role="status">
          <span>Update ready</span>
          <button onClick={update}>Update</button>
        </div>
      )}
    </main>
  );
}
