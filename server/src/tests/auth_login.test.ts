import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type LoginInput } from '../schema';
import { login } from '../handlers/auth_login';
import { eq } from 'drizzle-orm';

describe('login', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  const validLoginInput: LoginInput = {
    email: 'test@example.com',
    password: 'password123'
  };

  const testUser = {
    email: 'test@example.com',
    name: 'Test User',
    role: 'USER' as const,
    tier: 'BASIC' as const,
    verified: true
  };

  it('should authenticate user with valid credentials', async () => {
    // Create test user first
    await db.insert(usersTable)
      .values(testUser)
      .execute();

    const result = await login(validLoginInput);

    // Verify user data
    expect(result.user.email).toEqual('test@example.com');
    expect(result.user.name).toEqual('Test User');
    expect(result.user.role).toEqual('USER');
    expect(result.user.tier).toEqual('BASIC');
    expect(result.user.verified).toEqual(true);
    expect(result.user.id).toBeDefined();
    expect(result.user.created_at).toBeInstanceOf(Date);
    
    // Verify token is provided
    expect(result.token).toBeDefined();
    expect(typeof result.token).toBe('string');
    expect(result.token).toMatch(/^mock-jwt-\d+-\d+$/);
  });

  it('should return correct user data for different user types', async () => {
    // Create admin user
    const adminUser = {
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'ADMIN' as const,
      tier: 'PRO' as const,
      verified: false
    };

    await db.insert(usersTable)
      .values(adminUser)
      .execute();

    const adminLogin: LoginInput = {
      email: 'admin@example.com',
      password: 'adminpass'
    };

    const result = await login(adminLogin);

    expect(result.user.email).toEqual('admin@example.com');
    expect(result.user.name).toEqual('Admin User');
    expect(result.user.role).toEqual('ADMIN');
    expect(result.user.tier).toEqual('PRO');
    expect(result.user.verified).toEqual(false);
    expect(result.token).toBeDefined();
  });

  it('should fail with non-existent email', async () => {
    const invalidLogin: LoginInput = {
      email: 'nonexistent@example.com',
      password: 'password123'
    };

    await expect(login(invalidLogin)).rejects.toThrow(/invalid email or password/i);
  });

  it('should fail with invalid password length', async () => {
    // Create test user
    await db.insert(usersTable)
      .values(testUser)
      .execute();

    const shortPasswordLogin: LoginInput = {
      email: 'test@example.com',
      password: '123' // Too short
    };

    await expect(login(shortPasswordLogin)).rejects.toThrow(/invalid email or password/i);
  });

  it('should not return sensitive information', async () => {
    // Create test user
    await db.insert(usersTable)
      .values(testUser)
      .execute();

    const result = await login(validLoginInput);

    // Ensure no password or other sensitive data is returned
    expect(result.user).not.toHaveProperty('password');
    expect(Object.keys(result.user)).toEqual([
      'id', 'email', 'name', 'role', 'tier', 'verified', 'created_at'
    ]);
  });

  it('should work with case-sensitive email matching', async () => {
    // Create user with lowercase email
    await db.insert(usersTable)
      .values({
        ...testUser,
        email: 'test@example.com'
      })
      .execute();

    // Try logging in with different case
    const upperCaseLogin: LoginInput = {
      email: 'TEST@EXAMPLE.COM',
      password: 'password123'
    };

    // Should fail because email matching is case-sensitive
    await expect(login(upperCaseLogin)).rejects.toThrow(/invalid email or password/i);
  });

  it('should handle multiple users correctly', async () => {
    // Create multiple users
    await db.insert(usersTable)
      .values([
        {
          email: 'user1@example.com',
          name: 'User One',
          role: 'USER' as const,
          tier: 'BASIC' as const,
          verified: true
        },
        {
          email: 'user2@example.com',
          name: 'User Two',
          role: 'ADMIN' as const,
          tier: 'PRO' as const,
          verified: false
        }
      ])
      .execute();

    // Login as first user
    const login1 = await login({
      email: 'user1@example.com',
      password: 'password123'
    });

    expect(login1.user.email).toEqual('user1@example.com');
    expect(login1.user.name).toEqual('User One');
    expect(login1.user.role).toEqual('USER');

    // Login as second user
    const login2 = await login({
      email: 'user2@example.com',
      password: 'password123'
    });

    expect(login2.user.email).toEqual('user2@example.com');
    expect(login2.user.name).toEqual('User Two');
    expect(login2.user.role).toEqual('ADMIN');

    // Tokens should be different
    expect(login1.token).not.toEqual(login2.token);
  });

  it('should authenticate user and save to database correctly', async () => {
    // Create user
    const insertResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const createdUser = insertResult[0];
    
    // Login
    const loginResult = await login(validLoginInput);

    // Verify database state hasn't changed
    const usersInDb = await db.select()
      .from(usersTable)
      .where(eq(usersTable.email, 'test@example.com'))
      .execute();

    expect(usersInDb).toHaveLength(1);
    expect(usersInDb[0].id).toEqual(createdUser.id);
    expect(usersInDb[0].email).toEqual('test@example.com');
    
    // Login result should match database user
    expect(loginResult.user.id).toEqual(usersInDb[0].id);
    expect(loginResult.user.created_at).toEqual(usersInDb[0].created_at);
  });
});