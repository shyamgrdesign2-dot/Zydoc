import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuditEvent, ReviewStatus, Value } from './contracts';
import { sampleValues } from './fixtures';
type State = { values: Value[]; audit: AuditEvent[]; update: (ids: string[], status: ReviewStatus, value?: string) => void; undo: (id: string) => void; reset: () => void };
export const useReview = create<State>()(persist((set) => ({
 values: structuredClone(sampleValues), audit: [],
 update: (ids, status, value) => set(state => {
  const events: AuditEvent[] = [];
  const values = state.values.map(before => {
   if (!ids.includes(before.id)) return before;
   const after: Value = {...before, value: value ?? before.value, review: {...before.review, status, by: 'Demo reviewer', at: new Date().toISOString(), ...(value !== undefined ? {readAs: before.review.readAs ?? before.value} : {})}};
   events.push({id: crypto.randomUUID(), at: after.review.at!, by: 'Demo reviewer', action: status, valueId: before.id, before, after});
   return after;
  });
  return {values, audit: [...state.audit, ...events]};
 }),
 undo: id => set(state => {const before = state.values.find(v => v.id === id); if (!before) return state; const after: Value = {...before, value: before.review.readAs ?? before.value, review: {status: 'draft'}}; return {values: state.values.map(v => v.id === id ? after : v), audit: [...state.audit, {id: crypto.randomUUID(), at: new Date().toISOString(), by: 'Demo reviewer', action: 'restored', valueId: id, before, after}]};}),
 reset: () => set({values: structuredClone(sampleValues), audit: []}),
}), {name: 'zydoc-synthetic-review-v1'}));
