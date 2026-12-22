import { randomUUID } from "node:crypto";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { inject } from "vitest";
import { createDb, type Db } from "./client";
import { migrate } from "./migrate";
import { databaseUrl, POSTGIS_IMAGE, runOn, TEMPLATE_DATABASE } from "./test-server";

export { POSTGIS_IMAGE };

export interface TestDatabase {
  db: Db;
  connectionString: string;
  stop(): Promise<void>;
}

// A larger pool so concurrency tests (TURF-304) can fire many requests at once.
const POOL = { max: 20 };

export async function startTestDatabase(): Promise<TestDatabase> {
  const server = inject("testPostgres");
  if (!server) return startOwnContainer();

  const name = `test_${randomUUID().replaceAll("-", "")}`;
  await runOn(server, `CREATE DATABASE ${name} TEMPLATE ${TEMPLATE_DATABASE}`);
  const connectionString = databaseUrl(server, name);
  const db = createDb(connectionString, POOL);

  return {
    db,
    connectionString,
    async stop() {
      await db.destroy();
      await runOn(server, `DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    },
  };
}

async function startOwnContainer(): Promise<TestDatabase> {
  const container = await new PostgreSqlContainer(POSTGIS_IMAGE).start();
  const connectionString = container.getConnectionUri();
  await migrate(connectionString);
  const db = createDb(connectionString, POOL);

  return {
    db,
    connectionString,
    async stop() {
      await db.destroy();
      await container.stop();
    },
  };
}
