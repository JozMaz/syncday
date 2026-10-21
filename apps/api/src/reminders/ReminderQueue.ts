import { DurableObject } from 'cloudflare:workers';
import { createDb } from '../db/client';
import type { Env } from '../lib/env';
import { nextAlarm, splitDue, type ReminderPlan } from './plan';
import { sendReminders } from './send';

const PLAN_KEY = 'plan';

/**
 * One device's upcoming reminders, kept by the server so each can be sent as
 * a push that replaces the last on the phone. One instance per device token;
 * an alarm wakes it at the next reminder and is moved on after every send.
 */
export class ReminderQueue extends DurableObject<Env> {
  async replace(plan: ReminderPlan): Promise<void> {
    await this.ctx.blockConcurrencyWhile(() => this.store(plan));
  }

  /** Holds every other call off while it sends, so a plan arriving meanwhile is not overwritten. */
  override async alarm(): Promise<void> {
    await this.ctx.blockConcurrencyWhile(async () => {
      const plan = await this.ctx.storage.get<ReminderPlan>(PLAN_KEY);
      if (!plan) return;

      const { due, later } = splitDue(plan.reminders, Date.now());
      const outcome = due.length > 0 ? await sendReminders(createDb(this.env.DATABASE_URL), this.env, plan, due) : 'continue';
      if (outcome === 'stop') return this.wipe();
      await this.store({ ...plan, reminders: later });
    });
  }

  private async store(plan: ReminderPlan): Promise<void> {
    const at = nextAlarm(plan.reminders);
    if (at === null) return this.wipe();
    await this.ctx.storage.put(PLAN_KEY, plan);
    await this.ctx.storage.setAlarm(at);
  }

  private async wipe(): Promise<void> {
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }
}
