import { env } from './config/env';
import { initDatabase } from './db/database';
import { seedDatabaseIfEmpty } from './db/seed';
import { createApp } from './app';

async function bootstrap(): Promise<void> {
  const db = initDatabase(env.databasePath);
  await seedDatabaseIfEmpty(db);

  const app = createApp(db);
  app.listen(env.port, () => {
    console.log(`Star Ticket API listening on http://localhost:${env.port}`);
    console.log(`SQLite database file: ${env.databasePath}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start Star Ticket API:', err);
  process.exit(1);
});
