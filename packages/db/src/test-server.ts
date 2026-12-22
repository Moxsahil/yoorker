import { PostgreSqlContainer } from "@testcontainers/postgresql";
import pg from "pg";
import type { TestProject } from "vitest/node";
import { migrate } from "./migrate";

export const POSTGIS_IMAGE = "postgis/postgis:16-3.4";
export const TEMPLATE_DATABASE = "yoorker_template";

declare module "vitest" {
  export interface ProvidedContext {
    testPostgres: string | undefined;
  }
}

export function databaseUrl(server: string, database: string): string {
  const url = new URL(server);
  url.pathname = `/${database}`;
  return url.toString();
}

export async function runOn(connectionString: string, statement: string): Promise<void> {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query(statement);
  } finally {
    await client.end();
  }
}

// Vitest global setup: one Postgres for the whole run, with a migrated template that each test
// file copies, instead of a container per file. Starting dozens of containers at once on a laptop
// made hooks and the TURF-304 race tests time out.
export default async function setup(project: TestProject) {
  const container = await new PostgreSqlContainer(POSTGIS_IMAGE)
    .withCommand([
      "postgres",
      "-c",
      "max_connections=1000",
      "-c",
      "fsync=off",
      "-c",
      "synchronous_commit=off",
      "-c",
      "full_page_writes=off",
    ])
    .start();
  const server = container.getConnectionUri();
  await runOn(server, `CREATE DATABASE ${TEMPLATE_DATABASE}`);
  await migrate(databaseUrl(server, TEMPLATE_DATABASE));
  project.provide("testPostgres", server);
  return async () => {
    await container.stop();
  };
}
