import { describe, expect, it } from 'vitest';
import {
  calculateReversePlan,
  computeAnnualProgress,
  computeChannelSummaries,
  computeMonthlyProgress,
  computeReturnRates,
  computeSmartWeeklyReminder,
  computeWeeklyProgress,
  generateSteppedMonthlyTargets,
  getWeekBounds,
  safeDivide,
  safePct,
} from './compass';
import type { AnnualPlan, ChannelOutcome, DailyActivityLog } from '../types/compass';

const mockPlan: AnnualPlan = {
  id: 'plan1',
  owner: 'user1',
  year: 2026,
  target_revenue: 6000000,
  target_clients: 200,
  avg_repair_ticket: 2500,
  avg_policy_value: 10000,
  recurring_mix_pct: 70,
  est_visit_to_dm_pct: 35,
  est_dm_to_close_pct: 25,
  weekly_target_visits: 15,
  weekly_target_messages: 40,
  weekly_target_videos: 3,
  weekly_target_dms: 8,
};

describe('safe math helpers', () => {
  it('returns null when denominator is 0 or negative instead of NaN/Infinity', () => {
    expect(safeDivide(10, 0)).toBeNull();
    expect(safeDivide(0, 0)).toBeNull();
    expect(safeDivide(10, -5)).toBeNull();
    expect(safePct(5, 0)).toBeNull();
    expect(safePct(3, 10)).toBeCloseTo(30);
  });
});

describe('getWeekBounds', () => {
  it('returns Monday to Sunday for a mid-week Thursday', () => {
    const thursday = new Date(2026, 11, 17); // Dec 17, 2026 (Thursday)
    expect(getWeekBounds(thursday)).toEqual({
      weekStart: '2026-12-14',
      weekEnd: '2026-12-20',
    });
  });

  it('returns Monday to Sunday for a Sunday', () => {
    const sunday = new Date(2026, 11, 20);
    expect(getWeekBounds(sunday)).toEqual({
      weekStart: '2026-12-14',
      weekEnd: '2026-12-20',
    });
  });
});

describe('computeWeeklyProgress & smart reminder', () => {
  it('sums only logs inside current week and produces accurate reminder', () => {
    const logs: DailyActivityLog[] = [
      {
        id: '1',
        owner: 'u1',
        log_date: '2026-12-14',
        visits_count: 5,
        visits_dm_count: 2,
        messages_sent: 15,
        messages_replies: 4,
        promos_leads: 1,
        promo_tag: 'DicCNC',
        videos_published: 1,
        videos_replies: 3,
        web_leads: 2,
        total_dm_passed_crm: 3,
      },
      {
        id: '2',
        owner: 'u1',
        log_date: '2026-12-01', // outside week
        visits_count: 10,
        visits_dm_count: 4,
        messages_sent: 30,
        messages_replies: 5,
        promos_leads: 0,
        promo_tag: '',
        videos_published: 2,
        videos_replies: 1,
        web_leads: 1,
        total_dm_passed_crm: 5,
      },
    ];

    const weekly = computeWeeklyProgress(logs, new Date(2026, 11, 17));
    expect(weekly.visits).toBe(5);
    expect(weekly.messagesSent).toBe(15);
    expect(weekly.videosPublished).toBe(1);
    expect(weekly.totalDms).toBe(3);

    const reminder = computeSmartWeeklyReminder(weekly, mockPlan);
    expect(reminder).toContain('10 visitas');
    expect(reminder).toContain('25 mensajes');
    expect(reminder).toContain('2 videos');
    expect(reminder).toContain('5 contactos');
  });
});

describe('computeReturnRates & computeChannelSummaries', () => {
  it('handles empty logs and outcomes without NaN', () => {
    const rates = computeReturnRates([], []);
    expect(rates.visitToDmPct).toBeNull();
    expect(rates.videoToReplyAvg).toBeNull();
    expect(rates.messageReplyPct).toBeNull();
    expect(rates.dmToClosePct).toBeNull();
    expect(rates.avgTicket).toBeNull();
  });

  it('distinguishes fastest channel vs highest amount channel', () => {
    const outcomes: ChannelOutcome[] = [
      {
        id: 'o1',
        owner: 'u1',
        outcome_date: '2026-12-15',
        channel: 'web_google',
        service_type: 'reparacion_unica',
        amount: 2500,
        machines_count: 1,
        speed_bucket: '0_1d',
        estimated_days: 1,
        promo_tag: '',
      },
      {
        id: 'o2',
        owner: 'u1',
        outcome_date: '2026-12-16',
        channel: 'visitas',
        service_type: 'poliza_cnc',
        amount: 30000,
        machines_count: 3,
        speed_bucket: '8_30d',
        estimated_days: 18,
        promo_tag: '',
      },
    ];

    const { fastestChannel, highestAmountChannel } = computeChannelSummaries(outcomes);
    expect(fastestChannel?.channel).toBe('web_google');
    expect(highestAmountChannel?.channel).toBe('visitas');

    const annual = computeAnnualProgress(2026, outcomes, mockPlan);
    expect(annual.revenue).toBe(32500);
    expect(annual.policiesOrClientsCount).toBe(4); // 1 repair + 3 machines in policy

    const monthly = computeMonthlyProgress('2026-12', [], outcomes, null, mockPlan);
    expect(monthly.recurringRevenue).toBe(30000);
    expect(monthly.repairRevenue).toBe(2500);
  });
});

describe('reverse plan and stepped monthly targets', () => {
  it('computes reverse plan and 12 stepped months up to 1,000,000', () => {
    const rev = calculateReversePlan({
      monthlyRevenueTarget: 1000000,
      avgPolicyValue: 10000,
      avgRepairTicket: 2500,
      recurringMixPct: 70,
      estVisitToDmPct: 35,
      estDmToClosePct: 25,
    });
    expect(rev.policiesPerMonth).toBe(70);
    expect(rev.repairsPerMonth).toBe(120);
    expect(rev.closesPerMonth).toBe(190);
    expect(rev.dmsPerMonth).toBe(760);

    const stepped = generateSteppedMonthlyTargets({
      year: 2026,
      peakMonthlyRevenue: 1000000,
      avgPolicyValue: 10000,
      avgRepairTicket: 2500,
      recurringMixPct: 70,
      estDmToClosePct: 25,
    });
    expect(stepped).toHaveLength(12);
    expect(stepped[0].target_revenue).toBe(200000);
    expect(stepped[11].target_revenue).toBe(1000000);
  });
});
