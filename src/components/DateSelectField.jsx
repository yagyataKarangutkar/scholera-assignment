import { useMemo } from 'react';
import { formatWeekdayTime } from '../utils/dates';
import { upcomingMeetings } from '../utils/selectors';

function toLocalDateInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function toLocalTimeInput(iso) {
  if (!iso) return '10:00';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '10:00';
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${min}`;
}

export default function DateSelectField({
  id,
  label,
  course,
  value,
  onChange,
}) {
  const sessions = useMemo(
    () => upcomingMeetings(course, 2, new Date()),
    [course]
  );

  const firstIso = sessions[0]?.start.toISOString() ?? null;
  const secondIso = sessions[1]?.start.toISOString() ?? null;

  const selectMode = useMemo(() => {
    if (!value) return 'none';
    if (firstIso && value === firstIso) return 'first';
    if (secondIso && value === secondIso) return 'second';
    return 'custom';
  }, [value, firstIso, secondIso]);

  const handleModeChange = (mode) => {
    if (mode === 'none') {
      onChange(null);
    } else if (mode === 'first' && firstIso) {
      onChange(firstIso);
    } else if (mode === 'second' && secondIso) {
      onChange(secondIso);
    } else {
      const base = value ? new Date(value) : new Date(Date.now() + 86400000);
      if (!value) base.setHours(10, 0, 0, 0);
      onChange(base.toISOString());
    }
  };

  const dateVal = toLocalDateInput(value);
  const timeVal = toLocalTimeInput(value);

  const handleCustomChange = (nextDate, nextTime) => {
    if (!nextDate) return;
    const d = new Date(`${nextDate}T${nextTime || '10:00'}`);
    if (!Number.isNaN(d.getTime())) {
      onChange(d.toISOString());
    }
  };

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-ink"
      >
        {label}
      </label>
      <select
        id={id}
        value={selectMode}
        onChange={(e) => handleModeChange(e.target.value)}
        className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
      >
        {firstIso && (
          <option value="first">
            Next class ({formatWeekdayTime(firstIso)})
          </option>
        )}
        {secondIso && (
          <option value="second">
            The class after ({formatWeekdayTime(secondIso)})
          </option>
        )}
        <option value="custom">Pick a date…</option>
        <option value="none">No date</option>
      </select>

      {selectMode === 'custom' && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <input
            type="date"
            aria-label={`${label} date`}
            value={dateVal}
            onChange={(e) => handleCustomChange(e.target.value, timeVal)}
            className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
          />
          <input
            type="time"
            aria-label={`${label} time`}
            value={timeVal}
            onChange={(e) => handleCustomChange(dateVal, e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
          />
        </div>
      )}
    </div>
  );
}
