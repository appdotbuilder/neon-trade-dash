import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type RegisterInput } from '../schema';
import { register } from '../handlers/auth_register';
import { eq } from 'drizzle-orm';

// Test input data
const testInput: RegisterInput = {
  email: 'test@example.com',
  password: 'password123',
  name: 'Test User'
};

describe('register', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should register a new user', async () => {
    const result = await register(testInput);

    // Verify response structure
    expect(result.user).toBeDefined();
    expect(result.user.id).toBeDefined();
    expect(result.user.email).toBe('test@example.com');
    expect(result.user.name).toBe('Test User');
    expect(result.user.role).toBe('USER');
    expect(result.user.tier).toBe('BASIC');
    expect(result.user.verified).toBe(false);
    expect(result.user.created_at).toBeInstanceOf(Date);
    
    // Verify no token is returned in basic registration
    expect(result.token).toBeUndefined();
  });

  it('should save user to database', async () => {
    const result = await register(testInput);

    // Query database to verify user was saved
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.user.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].email).toBe('test@example.com');
    expect(users[0].name).toBe('Test User');
    expect(users[0].role).toBe('USER');
    expect(users[0].tier).toBe('BASIC');
    expect(users[0].verified).toBe(false);
    expect(users[0].created_at).toBeInstanceOf(Date);
  });

  it('should set default values correctly', async () => {
    const result = await register(testInput);

    // Verify default enum values are applied
    expect(result.user.role).toBe('USER');
    expect(result.user.tier).toBe('BASIC');
    expect(result.user.verified).toBe(false);

    // Verify in database as well
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.user.id))
      .execute();

    expect(users[0].role).toBe('USER');
    expect(users[0].tier).toBe('BASIC');
    expect(users[0].verified).toBe(false);
  });

  it('should prevent duplicate email registration', async () => {
    // Register first user
    await register(testInput);

    // Attempt to register with same email
    await expect(register(testInput)).rejects.toThrow(/already exists/i);
  });

  it('should handle different email addresses', async () => {
    const input1: RegisterInput = {
      email: 'user1@example.com',
      password: 'password1',
      name: 'User One'
    };

    const input2: RegisterInput = {
      email: 'user2@example.com',
      password: 'password2', 
      name: 'User Two'
    };

    // Register two users with different emails
    const result1 = await register(input1);
    const result2 = await register(input2);

    expect(result1.user.email).toBe('user1@example.com');
    expect(result1.user.name).toBe('User One');
    expect(result1.user.id).not.toBe(result2.user.id);

    expect(result2.user.email).toBe('user2@example.com');
    expect(result2.user.name).toBe('User Two');

    // Verify both users exist in database
    const users = await db.select()
      .from(usersTable)
      .execute();

    expect(users).toHaveLength(2);
    
    const emails = users.map(u => u.email).sort();
    expect(emails).toEqual(['user1@example.com', 'user2@example.com']);
  });

  it('should handle case sensitivity in email check', async () => {
    // Register with lowercase email
    await register({
      email: 'test@example.com',
      password: 'password1',
      name: 'Test User 1'
    });

    // Attempt to register with mixed case email - should succeed since 
    // PostgreSQL text comparison is case-sensitive by default
    const result = await register({
      email: 'Test@Example.Com',
      password: 'password2',
      name: 'Test User 2'
    });

    expect(result.user.email).toBe('Test@Example.Com');
    expect(result.user.name).toBe('Test User 2');

    // Verify both users exist in database with different case emails
    const users = await db.select()
      .from(usersTable)
      .execute();

    expect(users).toHaveLength(2);
    
    const emails = users.map(u => u.email).sort();
    expect(emails).toEqual(['Test@Example.Com', 'test@example.com']);
  });

  it('should generate unique user IDs', async () => {
    const input1: RegisterInput = {
      email: 'user1@test.com',
      password: 'pass1',
      name: 'User 1'
    };

    const input2: RegisterInput = {
      email: 'user2@test.com',
      password: 'pass2',
      name: 'User 2'
    };

    const result1 = await register(input1);
    const result2 = await register(input2);

    expect(result1.user.id).toBeDefined();
    expect(result2.user.id).toBeDefined();
    expect(result1.user.id).not.toBe(result2.user.id);
    expect(typeof result1.user.id).toBe('number');
    expect(typeof result2.user.id).toBe('number');
  });
});