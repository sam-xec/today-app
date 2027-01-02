import { useToast } from '../../components/toastContext.ts';
import { useData } from '../../db/dataContext.ts';
import { gymOn, moveGym, tidyGymDays } from '../../domain/gym.ts';
import { formatDate } from '../../domain/time.ts';
import type { DateStr, GymDay, TimeStr } from '../../domain/types.ts';

/** The gym session on one day, and the ways to change it. */
export function useGymDay(date: DateStr) {
  const { data, change } = useData();
  const toast = useToast();
  const gym = gymOn(data, date);

  /** Saves new gym days, with an undo that puts back exactly what was there. */
  const save = async (days: GymDay[], message?: string) => {
    const dates = days.map((day) => day.date);
    const before = data.gymDays.filter((day) => dates.includes(day.date));
    const tidy = tidyGymDays(data.settings, days);
    const saved = await change('gymDays', tidy.save, tidy.remove);
    if (saved && message) {
      toast(message, { label: 'Undo', run: () => void change('gymDays', before, dates) });
    }
  };
  return {
    gym,
    setDone: (done: boolean) => {
      const start = data.gymDays.find((day) => day.date === date)?.start ?? null;
      void save([{ ...gym, start, done }]);
    },
    setTime: (start: TimeStr) => void save([{ ...gym, start }], `Gym is now at ${start}.`),
    moveTo: (to: DateStr, start: TimeStr) =>
      void save(moveGym(data, date, to, start), `Moved to ${formatDate(to, { weekday: 'long' })} at ${start}.`),
  };
}
