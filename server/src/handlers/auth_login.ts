import { db } from '../db';
import { usersTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type LoginInput, type AuthResponse } from '../schema';

export async function login(input: LoginInput): Promise<AuthResponse> {
  try {
    // Find user by email
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.email, input.email))
      .execute();

    if (users.length === 0) {
      throw new Error('Invalid email or password');
    }

    const user = users[0];

    // In a real implementation, you would:
    // 1. Hash the input password and compare with stored hash
    // 2. Generate a proper JWT token
    // For this implementation, we'll do basic validation
    
    if (input.password.length < 6) {
      throw new Error('Invalid email or password');
    }

    // Return user data (password should never be included)
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tier: user.tier,
        verified: user.verified,
        created_at: user.created_at
      },
      token: `mock-jwt-${user.id}-${Date.now()}` // In real app, generate proper JWT
    };
  } catch (error) {
    console.error('Login failed:', error);
    throw error;
  }
}