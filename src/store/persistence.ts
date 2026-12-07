import { EMISSION_G_PER_KM } from '@/lib/carbon';
import { METRIC_KINDS } from '@/lib/metrics';
import { datePattern, isRealDate } from '@/lib/validation';
import type { Goal, Membership, MetricKind, Trip } from '@/types';
import type { PlannedEvent, Task } from '@/types/task';

export type PersistedState = {
  trips: Trip[];
  goals: Goal[];
  memberships: Record<string, Membership>;
  tasks: Task[];
  events: PlannedEvent[];
};

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isNumber = (value: unknown): value is number => Number.isFinite(value);
const isMoment = (value: unknown) => isString(value) && !Number.isNaN(new Date(value).getTime());
const isDay = (value: unknown) => isString(value) && datePattern.test(value) && isRealDate(value);

const isTrip = (value: unknown): value is Trip =>
  isObject(value) &&
  isString(value.mode) &&
  Object.hasOwn(EMISSION_G_PER_KM, value.mode) &&
  isMoment(value.date) &&
  [value.id, value.fromName, value.toName].every(isString) &&
  [value.distanceM, value.durationS, value.co2G, value.savedG].every(isNumber);

const isGoal = (value: unknown): value is Goal =>
  isObject(value) &&
  isString(value.id) &&
  METRIC_KINDS.includes(value.kind as MetricKind) &&
  isNumber(value.target) &&
  value.target > 0;

const isMembership = (value: unknown): value is Membership =>
  isObject(value) && isString(value.teamId) && isMoment(value.joinedAt);

const isTask = (value: unknown): value is Task =>
  isObject(value) &&
  [value.id, value.title, value.subject, value.description, value.createdAt].every(isString) &&
  isDay(value.deadline) &&
  ['normal', 'high'].includes(value.priority as string) &&
  ['study', 'project', 'exam', 'other'].includes(value.category as string) &&
  isNumber(value.effort);

const isEvent = (value: unknown): value is PlannedEvent =>
  isObject(value) &&
  [value.id, value.title, value.place, value.description, value.createdAt].every(isString) &&
  isDay(value.date) &&
  isNumber(value.participants);

/**
 * В хранилище может лежать что угодно (старая версия, ручная правка): поля неверного типа заменяем значением
 * по умолчанию, а испорченные записи пропускаем — одна такая запись не должна ронять экран при каждом запуске
 */
export function parseState(raw: string | null): Partial<PersistedState> {
  let saved: unknown;
  try {
    saved = raw ? JSON.parse(raw) : null;
  } catch {
    return {};
  }
  if (!isObject(saved)) return {};
  const { trips, goals, memberships, tasks, events } = saved;
  const state: Partial<PersistedState> = {};
  if (Array.isArray(trips)) state.trips = trips.filter(isTrip);
  if (Array.isArray(goals)) state.goals = goals.filter(isGoal);
  if (Array.isArray(tasks)) state.tasks = tasks.filter(isTask);
  if (Array.isArray(events)) state.events = events.filter(isEvent);
  if (isObject(memberships)) {
    state.memberships = Object.fromEntries(
      Object.entries(memberships).filter((entry): entry is [string, Membership] => isMembership(entry[1])),
    );
  }
  return state;
}
