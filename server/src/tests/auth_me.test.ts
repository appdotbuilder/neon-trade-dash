import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { me } from '../handlers/auth_me';

describe('me', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return existing user when user exists', async () => {
    // Create test user
    const testUser = {
      email: 'test@example.com',
      name: 'Test User',
      role: 'USER' as const,
      tier: 'BASIC' as const,
      verified: true
    };

    await db.insert(usersTable)
      .values(testUser)
      .execute();

    // Call the handler
    const result = await me();

    // Verify the result
    expect(result.email).toEqual('test@example.com');
    expect(result.name).toEqual('Test User');
    expect(result.role).toEqual('USER');
    expect(result.tier).toEqual('BASIC');
    expect(result.verified).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should return admin user when admin exists', async () => {
    // Create admin user
    const adminUser = {
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'ADMIN' as const,
      tier: 'PRO' as const,
      verified: true
    };

    await db.insert(usersTable)
      .values(adminUser)
      .execute();

    // Call the handler
    const result = await me();

    // Verify admin-specific fields
    expect(result.role).toEqual('ADMIN');
    expect(result.tier).toEqual('PRO');
    expect(result.email).toEqual('admin@example.com');
    expect(result.name).toEqual('Admin User');
    expect(result.verified).toEqual(true);
  });

  it('should create and return default user when no users exist', async () => {
    // Ensure no users exist
    const existingUsers = await db.select().from(usersTable).execute();
    expect(existingUsers).toHaveLength(0);

    // Call the handler
    const result = await me();

    // Verify default user was created and returned
    expect(result.email).toEqual('user@example.com');
    expect(result.name).toEqual('Default User');
    expect(result.role).toEqual('USER');
    expect(result.tier).toEqual('BASIC');
    expect(result.verified).toEqual(false);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);

    // Verify user was actually saved to database
    const usersInDb = await db.select().from(usersTable).execute();
    expect(usersInDb).toHaveLength(1);
    expect(usersInDb[0].email).toEqual('user@example.com');
  });

  it('should return first user when multiple users exist', async () => {
    // Create multiple users
    const users = [
      {
        email: 'first@example.com',
        name: 'First User',
        role: 'USER' as const,
        tier: 'BASIC' as const,
        verified: false
      },
      {
        email: 'second@example.com',
        name: 'Second User',
        role: 'ADMIN' as const,
        tier: 'PRO' as const,
        verified: true
      }
    ];

    await db.insert(usersTable).values(users).execute();

    // Call the handler
    const result = await me();

    // Should return the first user (by insertion order/ID)
    expect(result.email).toEqual('first@example.com');
    expect(result.name).toEqual('First User');
    expect(result.role).toEqual('USER');
    expect(result.tier).toEqual('BASIC');
    expect(result.verified).toEqual(false);
  });

  it('should handle unverified user correctly', async () => {
    // Create unverified user (using default values)
    const unverifiedUser = {
      email: 'unverified@example.com',
      name: 'Unverified User'
      // role and tier will use defaults, verified defaults to false
    };

    await db.insert(usersTable)
      .values(unverifiedUser)
      .execute();

    // Call the handler
    const result = await me();

    // Verify default values are properly returned
    expect(result.role).toEqual('USER');
    expect(result.tier).toEqual('BASIC');
    expect(result.verified).toEqual(false);
    expect(result.email).toEqual('unverified@example.com');
    expect(result.name).toEqual('Unverified User');
  });

  it('should have consistent user data structure', async () => {
    // Test that the returned user has all required fields
    const result = await me();

    // Check all required properties exist
    expect(typeof result.id).toEqual('number');
    expect(typeof result.email).toEqual('string');
    expect(typeof result.name).toEqual('string');
    expect(['USER', 'ADMIN']).toContain(result.role);
    expect(['BASIC', 'PRO']).toContain(result.tier);
    expect(typeof result.verified).toEqual('boolean');
    expect(result.created_at).toBeInstanceOf(Date);

    // Verify email format is valid
    expect(result.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
    
    // Verify name is not empty
    expect(result.name.length).toBeGreaterThan(0);
  });
});