import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

// Simple in-memory user storage for MVP
// TODO: Replace with database in future iterations
interface User {
  id: string;
  email: string;
  password: string; // Hashed
  role: 'THERAPIST' | 'PATIENT';
  name: string;
  createdAt: string;
}

// Mock users with hashed passwords for MVP
const users: User[] = [
  {
    id: '1',
    email: 'therapist@example.com',
    password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // "password"
    role: 'THERAPIST',
    name: 'Dr. Sarah Johnson',
    createdAt: new Date().toISOString(),
  },
  {
    id: '2',
    email: 'patient@example.com',
    password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // "password"
    role: 'PATIENT',
    name: 'John Doe',
    createdAt: new Date().toISOString(),
  },
];

// JWT secret - in production, use environment variable
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';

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
    const user = users.find(u => u.email === email);
    if (!user) {
      return null;
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return null;
    }

    return user;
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
    const existingUser = users.find(u => u.email === email);
    if (existingUser) {
      throw new Error('User already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser: User = {
      id: String(users.length + 1),
      email,
      password: hashedPassword,
      role,
      name,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    return newUser;
  }

  /**
   * Get user by ID
   */
  static getUserById(id: string): User | null {
    return users.find(u => u.id === id) || null;
  }

  /**
   * Get user by email
   */
  static getUserByEmail(email: string): User | null {
    return users.find(u => u.email === email) || null;
  }

  /**
   * Update user (for future use)
   */
  static updateUser(id: string, updates: Partial<Omit<User, 'id' | 'createdAt'>>): User | null {
    const userIndex = users.findIndex(u => u.id === id);
    if (userIndex === -1) {
      return null;
    }

    users[userIndex] = { ...users[userIndex], ...updates };
    return users[userIndex];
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
