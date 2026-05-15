import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { query, execute, getPool } from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'edlive-secret-key-change-in-production';
const SSO_API_URL = process.env.SSO_API_URL || 'https://digtri.com/api';
const SSO_API_KEY = process.env.SSO_API_KEY || '';

export interface User {
  id: number;
  username: string;
  email: string | null;
  role: 'admin' | 'host' | 'speaker' | 'viewer';
  avatar: string;
  sso_id: string | null;
  is_active: boolean;
  created_at: Date;
}

export interface TokenPayload {
  userId: number;
  username: string;
  role: string;
  iat: number;
  exp: number;
}

// ===================
// SSO INTEGRATION
// ===================

export async function verifySSOToken(token: string): Promise<{
  success: boolean;
  user?: {
    id: string;
    username: string;
    email: string;
  };
  error?: string;
}> {
  try {
    // Verify with digtri.com SSO
    const response = await fetch(`${SSO_API_URL}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SSO_API_KEY}`
      },
      body: JSON.stringify({ token })
    });

    if (!response.ok) {
      throw new Error('SSO verification failed');
    }

    const data = await response.json();
    return { success: true, user: data.user };
  } catch (error) {
    console.error('[Auth] SSO verification error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'SSO verification failed' 
    };
  }
}

export async function syncSSOUser(ssoUser: { id: string; username: string; email: string }): Promise<User> {
  // Check if user exists
  const existingUsers = await query<RowDataPacket[]>(
    'SELECT * FROM users WHERE sso_id = ? OR username = ?',
    [ssoUser.id, ssoUser.username]
  );

  if (existingUsers.length > 0) {
    // Update existing user
    await execute(
      'UPDATE users SET email = ?, sso_id = ?, updated_at = NOW() WHERE id = ?',
      [ssoUser.email, ssoUser.id, existingUsers[0].id]
    );
    return existingUsers[0] as User;
  }

  // Create new user
  const result = await execute(
    'INSERT INTO users (username, email, sso_id, role, avatar) VALUES (?, ?, ?, ?, ?)',
    [ssoUser.username, ssoUser.email, ssoUser.id, 'viewer', ssoUser.username.charAt(0).toUpperCase()]
  );

  const newUsers = await query<RowDataPacket[]>(
    'SELECT * FROM users WHERE id = ?',
    [result.insertId]
  );

  return newUsers[0] as User;
}

// ===================
// LOCAL AUTH (Fallback)
// ===================

export async function registerLocalUser(
  username: string, 
  email: string, 
  password: string
): Promise<{ success: boolean; user?: User; error?: string }> {
  try {
    // Check if user exists
    const existing = await query<RowDataPacket[]>(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username, email]
    );

    if (existing.length > 0) {
      return { success: false, error: 'Username or email already exists' };
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const result = await execute(
      'INSERT INTO users (username, email, password_hash, role, avatar) VALUES (?, ?, ?, ?, ?)',
      [username, email, passwordHash, 'viewer', username.charAt(0).toUpperCase()]
    );

    const newUsers = await query<RowDataPacket[]>(
      'SELECT * FROM users WHERE id = ?',
      [result.insertId]
    );

    return { success: true, user: newUsers[0] as User };
  } catch (error) {
    console.error('[Auth] Register error:', error);
    return { success: false, error: 'Registration failed' };
  }
}

export async function loginLocalUser(
  email: string, 
  password: string
): Promise<{ success: boolean; user?: User; error?: string }> {
  try {
    const users = await query<RowDataPacket[]>(
      'SELECT * FROM users WHERE email = ? OR username = ?',
      [email, email]
    );

    if (users.length === 0) {
      return { success: false, error: 'User not found' };
    }

    const user = users[0] as User;

    if (!user.password_hash) {
      return { success: false, error: 'Please use SSO login' };
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return { success: false, error: 'Invalid password' };
    }

    return { success: true, user };
  } catch (error) {
    console.error('[Auth] Login error:', error);
    return { success: false, error: 'Login failed' };
  }
}

// ===================
// JWT TOKEN
// ===================

export function generateToken(user: User): string {
  const payload = {
    userId: user.id,
    username: user.username,
    role: user.role
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;
    return decoded;
  } catch (error) {
    return null;
  }
}

// ===================
// COOKIE HELPERS
// ===================

export function setAuthCookie(res: Response, token: string): void {
  res.headers.set('Set-Cookie', `auth_token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`);
}

export function clearAuthCookie(res: Response): void {
  res.headers.set('Set-Cookie', 'auth_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
}

export function parseAuthCookie(cookies: string | undefined): string | null {
  if (!cookies) return null;
  
  const authCookie = cookies.split(';').find(c => c.trim().startsWith('auth_token='));
  if (!authCookie) return null;
  
  return authCookie.split('=')[1] || null;
}

// ===================
// USER HELPERS
// ===================

export async function getUserById(userId: number): Promise<User | null> {
  const users = await query<RowDataPacket[]>(
    'SELECT * FROM users WHERE id = ? AND is_active = 1',
    [userId]
  );
  return users.length > 0 ? users[0] as User : null;
}

export async function updateUserRole(userId: number, role: string): Promise<void> {
  await execute('UPDATE users SET role = ?, updated_at = NOW() WHERE id = ?', [role, userId]);
}

// RowDataPacket import for type safety
import { RowDataPacket } from 'mysql2/promise';