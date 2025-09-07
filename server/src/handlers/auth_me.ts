import { db } from '../db';
import { usersTable } from '../db/schema';
import { type User } from '../schema';
import { eq } from 'drizzle-orm';

export const me = async (): Promise<User> => {
  try {
    // In a real implementation, this would get userId from authentication context
    // For now, we'll return the first user or create a default one if none exists
    const users = await db.select()
      .from(usersTable)
      .limit(1)
      .execute();

    if (users.length === 0) {
      // Create a default user if none exists
      const defaultUser = {
        email: 'user@example.com',
        name: 'Default User',
        role: 'USER' as const,
        tier: 'BASIC' as const,
        verified: false
      };

      const insertedUsers = await db.insert(usersTable)
        .values(defaultUser)
        .returning()
        .execute();

      return {
        id: insertedUsers[0].id,
        email: insertedUsers[0].email,
        name: insertedUsers[0].name,
        role: insertedUsers[0].role,
        tier: insertedUsers[0].tier,
        verified: insertedUsers[0].verified,
        created_at: insertedUsers[0].created_at
      };
    }

    const user = users[0];
    
    // Return user data with proper type conversion
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tier: user.tier,
      verified: user.verified,
      created_at: user.created_at
    };
  } catch (error) {
    console.error('Failed to fetch current user:', error);
    throw error;
  }
};