import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { UserRepository, User as DbUser } from './database/repositories';

// JWT secret - in production, use environment variable
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';

// User type for auth (without password_hash)
interface User {
  id: string;
  email: string;
  role: 'THERAPIST' | 'PATIENT';
  name: string;
  createdAt: string;
}

export interface AuthContext {
  user?: {
    id: string;
    email: string;
    role: 'THERAPIST' | 'PATIENT';
    name: string;
  };
}

export class AuthService {
  /**
   * Authenticate user with email and password
   */
  static async authenticate(email: string, password: string): Promise<User | null> {
    const dbUser = await UserRepository.findByEmail(email);
    if (!dbUser) {
      return null;
    }

    const isValidPassword = await bcrypt.compare(password, dbUser.password_hash);
    if (!isValidPassword) {
      return null;
    }

    // Return user without password hash
    return {
      id: dbUser.id,
      email: dbUser.email,
      role: dbUser.role,
      name: dbUser.name,
      createdAt: dbUser.created_at.toISOString(),
    };
  }

  /**
   * Generate JWT token for authenticated user
   */
  static generateToken(user: User): string {
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    };

    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: '24h', // Token expires in 24 hours
    });
  }

  /**
   * Verify JWT token and return user info
   */
  static verifyToken(token: string): AuthContext['user'] | null {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      return {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
        name: decoded.name,
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * Register new user (for MVP, simple validation)
   */
  static async register(email: string, password: string, name: string, role: 'THERAPIST' | 'PATIENT'): Promise<User | null> {
    // Check if user already exists
    const existingUser = await UserRepository.findByEmail(email);
    if (existingUser) {
      throw new Error('User already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user in database
    const dbUser = await UserRepository.create(email, hashedPassword, name, role);

    // Return user without password hash
    return {
      id: dbUser.id,
      email: dbUser.email,
      role: dbUser.role,
      name: dbUser.name,
      createdAt: dbUser.created_at.toISOString(),
    };
  }

  /**
   * Get user by ID
   */
  static async getUserById(id: string): Promise<User | null> {
    const dbUser = await UserRepository.findById(id);
    if (!dbUser) {
      return null;
    }

    return {
      id: dbUser.id,
      email: dbUser.email,
      role: dbUser.role,
      name: dbUser.name,
      createdAt: dbUser.created_at.toISOString(),
    };
  }

  /**
   * Get user by email
   */
  static async getUserByEmail(email: string): Promise<User | null> {
    const dbUser = await UserRepository.findByEmail(email);
    if (!dbUser) {
      return null;
    }

    return {
      id: dbUser.id,
      email: dbUser.email,
      role: dbUser.role,
      name: dbUser.name,
      createdAt: dbUser.created_at.toISOString(),
    };
  }

  /**
   * Update user (for future use)
   */
  static async updateUser(id: string, updates: Partial<Pick<User, 'name' | 'email'>>): Promise<User | null> {
    const dbUser = await UserRepository.update(id, updates);
    if (!dbUser) {
      return null;
    }

    return {
      id: dbUser.id,
      email: dbUser.email,
      role: dbUser.role,
      name: dbUser.name,
      createdAt: dbUser.created_at.toISOString(),
    };
  }
}

/**
 * Middleware to extract and verify JWT token from Authorization header
 */
export function createAuthMiddleware() {
  return (req: any, res: any, next: any) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    const user = AuthService.verifyToken(token);

    req.user = user;
    next();
  };
}

/**
 * GraphQL context function to extract user from request
 */
export function createGraphQLContext({ req }: { req: any }): Promise<AuthContext> {
  return Promise.resolve({
    user: req.user || null,
  });
}
