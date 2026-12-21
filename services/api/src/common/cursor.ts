import { BadRequestException } from "@nestjs/common";

export const encodeCursor = (startsAt: Date, id: string) =>
  Buffer.from(`${startsAt.toISOString()}|${id}`).toString("base64url");

export function decodeCursor(cursor: string): { startsAt: string; id: string } {
  const [startsAt, id] = Buffer.from(cursor, "base64url").toString().split("|");
  if (!startsAt || !id || Number.isNaN(Date.parse(startsAt)) || !/^[0-9a-f-]{36}$/.test(id)) {
    throw new BadRequestException("That page link has expired. Search again.");
  }
  return { startsAt, id };
}
