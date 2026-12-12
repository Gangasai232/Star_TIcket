import type { AppDatabase } from './database';
import { UserRepository } from '../repositories/user.repository';
import { EventRepository } from '../repositories/event.repository';
import { hashPassword } from '../utils/auth';

function daysFromNowIso(days: number, hour = 19): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
}

/**
 * Populates demo accounts and curated upcoming events when the database is empty.
 * Idempotent: does nothing if users or events already exist.
 */
export async function seedDatabaseIfEmpty(db: AppDatabase): Promise<void> {
  const userCount = (db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }).count;
  const eventCount = (db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number }).count;

  if (userCount === 0) {
    const userRepo = new UserRepository(db);
    const adminHash = await hashPassword('Admin123!');
    const userHash = await hashPassword('User123!');

    userRepo.create({
      name: 'Star Admin',
      email: 'admin@starticket.com',
      passwordHash: adminHash,
      role: 'admin'
    });

    userRepo.create({
      name: 'Alex Rivera',
      email: 'alex@starticket.com',
      passwordHash: userHash,
      role: 'user'
    });
  }

  if (eventCount === 0) {
    const eventRepo = new EventRepository(db);
    const sampleEvents = [
      {
        eventCode: 'STR-CON-101',
        name: 'Neon Horizons: Synthwave Live',
        venue: 'Starlight Dome, Austin',
        category: 'concert',
        dateTime: daysFromNowIso(6, 20),
        ticketPrice: 89,
        seatsAvailable: 140
      },
      {
        eventCode: 'STR-CON-102',
        name: 'Candlelit Symphony: Hans Zimmer Tribute',
        venue: 'Royal Philharmonic Hall',
        category: 'concert',
        dateTime: daysFromNowIso(11, 19),
        ticketPrice: 115,
        seatsAvailable: 6
      },
      {
        eventCode: 'STR-CONF-201',
        name: 'NextGen AI & Cloud Architecture Summit',
        venue: 'Metro Convention Center',
        category: 'conference',
        dateTime: daysFromNowIso(18, 9),
        ticketPrice: 249,
        seatsAvailable: 320
      },
      {
        eventCode: 'STR-SPT-301',
        name: 'Champions League Derby Night',
        venue: 'Apex National Stadium',
        category: 'sports',
        dateTime: daysFromNowIso(9, 18),
        ticketPrice: 65,
        seatsAvailable: 450
      },
      {
        eventCode: 'STR-THE-401',
        name: 'The Phantom of Starlight Theatre',
        venue: 'Majestic Grand Theatre',
        category: 'theatre',
        dateTime: daysFromNowIso(14, 19),
        ticketPrice: 95,
        seatsAvailable: 0
      },
      {
        eventCode: 'STR-CON-103',
        name: 'Midnight Rooftop Jazz & Vinyl Session',
        venue: 'Skyline Terrace Lounge',
        category: 'concert',
        dateTime: daysFromNowIso(22, 21),
        ticketPrice: 45,
        seatsAvailable: 42
      },
      {
        eventCode: 'STR-CONF-202',
        name: 'Design Systems & Product Craft Conf',
        venue: 'Foundry Innovation Hub',
        category: 'conference',
        dateTime: daysFromNowIso(30, 10),
        ticketPrice: 175,
        seatsAvailable: 95
      },
      {
        eventCode: 'STR-SPT-302',
        name: 'Grand Slam Open: Semifinal Clash',
        venue: 'Centre Court Arena',
        category: 'sports',
        dateTime: daysFromNowIso(26, 16),
        ticketPrice: 135,
        seatsAvailable: 18
      }
    ];

    for (const evt of sampleEvents) {
      eventRepo.create(evt);
    }
  }
}
