
import 'dotenv/config';
import { db } from './app/db/index.server';
import { users } from './app/db/schema';
import { eq } from 'drizzle-orm';

async function main() {
  console.log('Checking users in database...');
  const allUsers = await db.select().from(users);
  console.log('Total users:', allUsers.length);
  
  const testUser = await db.select().from(users).where(eq(users.email, 'test@test.com'));
  if (testUser.length > 0) {
    console.log('Test user found:', testUser[0]);
    console.log('Has password hash:', !!testUser[0].passwordHash);
  } else {
    console.log('Test user NOT found!');
  }
}

main().catch(console.error).finally(() => process.exit(0));
