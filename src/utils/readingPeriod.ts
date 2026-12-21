import type {Book} from '../model';

/** Use calendar-day comparisons; avoid timezone-dependent Date parsing for date inputs. */
export function calendarDay(iso: string|null|undefined): string | null {
  if(!iso) return null;
  const match = iso.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}
export function formatReadingPeriod(book: Pick<Book,'readingStartedAt'|'readingFinishedAt'>): string {
  const start=calendarDay(book.readingStartedAt),end=calendarDay(book.readingFinishedAt);
  if(start&&end) return `독서 기간 ${start} ~ ${end}`;
  if(end) return `완독일 ${end}`;
  if(start) return `독서 시작일 ${start}`;
  return '독서 기간 미기록';
}
/** Find completed books whose recorded reading interval overlaps selected period.
 * A record with only one known date matches as a single day.
 * Neither date recorded => excluded only when date criteria are supplied.
 */
export function matchesReadingPeriod(book: Pick<Book,'readingStartedAt'|'readingFinishedAt'>,from:string,to:string):boolean {
  if(!from&&!to) return true;
  if(from&&to&&from>to) return false;
  const recordedEnd=calendarDay(book.readingFinishedAt);
  const recordedStart=calendarDay(book.readingStartedAt);
  if(!recordedEnd&&!recordedStart) return false;
  const end=recordedEnd||recordedStart!;
  const start=recordedStart||end;
  const lo=start<=end?start:end,hi=start<=end?end:start;
  return (!from||hi>=from)&&(!to||lo<=to);
}
