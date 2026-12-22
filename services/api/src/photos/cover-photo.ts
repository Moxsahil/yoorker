import { sql } from "kysely";
import { DisabledPhotoStorage, type PhotoStorage } from "./photo-storage";

/** For queries over the venue table. */
export const coverPhotoKey = sql<
  string | null
>`(select object_key from venue_photo where venue_photo.venue_id = venue.id order by position, created_at limit 1)`;

export const coverPhotoUrl = (storage: PhotoStorage, key: string | null) =>
  key && !(storage instanceof DisabledPhotoStorage) ? storage.publicUrl(key) : null;
