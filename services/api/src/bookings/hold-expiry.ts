import { Inject, Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common";
import type { Db } from "@yoorker/db";
import { sql } from "kysely";
import type { PgBoss } from "pg-boss";
import { CLOCK, type Clock } from "../common/clock";
import { DB } from "../database/database.module";
import { JOBS } from "../jobs/jobs.module";
import { hasPaymentOrder } from "../payments/being-paid";

export const SWEEP_HOLDS = "hold.sweep";

@Injectable()
export class HoldExpiry implements OnApplicationBootstrap {
  private readonly logger = new Logger(HoldExpiry.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(JOBS) private readonly boss: PgBoss,
  ) {}

  async onApplicationBootstrap() {
    await this.boss.createQueue(SWEEP_HOLDS);
    await this.boss.schedule(SWEEP_HOLDS, "* * * * *");
    await this.boss.work(SWEEP_HOLDS, async () => {
      await this.sweep();
      await this.completePlayed();
    });
  }

  async sweep(): Promise<number> {
    const expired = await this.db
      .updateTable("booking")
      .set({ status: "EXPIRED" })
      .where("status", "=", "HELD")
      .where("hold_expires_at", "<=", this.clock.now())
      .where(({ not }) => not(hasPaymentOrder))
      .returning("id")
      .execute();
    if (expired.length > 0) this.logger.log(`Expired ${expired.length} unpaid holds`);
    return expired.length;
  }

  async completePlayed(): Promise<number> {
    const done = await this.db
      .updateTable("booking")
      .set({ status: "COMPLETED" })
      .where("status", "=", "CONFIRMED")
      .where("checked_in_at", "is not", null)
      .where(sql<boolean>`upper(during) <= ${this.clock.now()}`)
      .returning("id")
      .execute();
    if (done.length > 0) this.logger.log(`Completed ${done.length} checked-in bookings`);
    return done.length;
  }
}
