import { db } from '../db';
import { usersTable } from '../db/schema';
import { type RegisterInput, type AuthResponse } from '../schema';
import { eq } from 'drizzle-orm';

export async function register(input: RegisterInput): Promise<AuthResponse> {
  try {
    // Check if user with this email already exists
    const existingUser = await db.select()
      .from(usersTable)
      .where(eq(usersTable.email, input.email))
      .limit(1)
      .execute();

    if (existingUser.length > 0) {
      throw new Error('User with this email already exists');
    }

    // Insert new user record
    const result = await db.insert(usersTable)
      .values({
        email: input.email,
        name: input.name,
        // Note: In a real implementation, you would hash the password
        // and store it in a password field. Since the schema doesn't include
        // a password field, we'll skip password handling for now.
        role: 'USER',
        tier: 'BASIC',
        verified: false
      })
      .returning()
      .execute();

    const user = result[0];
    
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tier: user.tier,
        verified: user.verified,
        created_at: user.created_at
      }
    };
  } catch (error) {
    console.error('User registration failed:', error);
    throw error;
  }
}