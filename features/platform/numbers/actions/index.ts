'use server';

import { platformRequest } from '@/features/platform/lib/platformRequest';

export type NumberRow = { label: string; count: number; weight: string | null; cents: number };
export type YardNumbers = { from: string; to: string; bought: NumberRow[]; shipped: NumberRow[]; paidOut: NumberRow[]; collected: NumberRow[]; inboundTickets: number; inboundCents: number; outboundTickets: number; outboundCents: number; voidedTickets: number; drawersClosed: number; drawerVarianceCents: number };

export async function getNumbers(yardId: string, from: string, to: string) {
  const row = 'label count weight cents';
  return platformRequest<{ yardNumbers: YardNumbers | null }>(`
    query Numbers($yardId: ID!, $from: String!, $to: String!) {
      yardNumbers(yardId: $yardId, from: $from, to: $to) { from to bought { ${row} } shipped { ${row} } paidOut { ${row} } collected { ${row} } inboundTickets inboundCents outboundTickets outboundCents voidedTickets drawersClosed drawerVarianceCents }
    }`, { yardId, from, to });
}
