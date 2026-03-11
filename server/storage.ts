import {
  type Friendship,
  type InsertFriendship,
  type TravelUpdate,
  type InsertTravelUpdate,
  type User,
  type InsertUser,
  type FriendWithUser,
  type TravelUpdateWithUser,
  type Waitlist,
  type InsertWaitlist,
  type PasswordResetToken,
  users,
  friendships,
  travelUpdates,
  waitlist,
  passwordResetTokens,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, gt, isNull, sql as dsql } from "drizzle-orm";

export interface IStorage {
  // Users (for email/password authentication)
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<(User & { passwordHash: string }) | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserProfile(userId: string, updates: Partial<Pick<InsertUser, 'firstName' | 'lastName' | 'email' | 'homeLocation'>>): Promise<User | null>;
  updateUserPassword(userId: string, newPasswordHash: string): Promise<boolean>;

  // Password reset tokens
  createPasswordResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<PasswordResetToken>;
  getValidPasswordResetToken(tokenHash: string): Promise<PasswordResetToken | undefined>;
  markTokenAsUsed(tokenId: string): Promise<void>;
  cleanupExpiredTokens(): Promise<void>;

  // Waitlist
  getWaitlistByEmail(email: string): Promise<Waitlist | undefined>;
  addToWaitlist(entry: InsertWaitlist): Promise<Waitlist>;

  // Friendships
  addFriendByEmail(email: string, userId: string): Promise<Friendship | null>;
  getFriends(userId: string): Promise<FriendWithUser[]>;
  getPendingRequests(userId: string): Promise<FriendWithUser[]>;
  acceptFriendRequest(friendshipId: string, userId: string): Promise<boolean>;
  rejectFriendRequest(friendshipId: string, userId: string): Promise<boolean>;
  removeFriend(friendshipId: string, userId: string): Promise<boolean>;

  // Travel Updates
  getMyTravelUpdates(userId: string): Promise<TravelUpdate[]>;
  getFriendsTravelUpdates(userId: string): Promise<TravelUpdateWithUser[]>;
  getAllTravelUpdates(userId: string): Promise<TravelUpdateWithUser[]>;
  createTravelUpdate(update: InsertTravelUpdate, userId: string): Promise<TravelUpdate>;
  updateTravelUpdate(id: string, userId: string, updates: Partial<InsertTravelUpdate>): Promise<TravelUpdate | null>;
  deleteTravelUpdate(id: string, userId: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User operations (for email/password authentication)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      homeLocation: users.homeLocation,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    }).from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<(User & { passwordHash: string }) | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        homeLocation: users.homeLocation,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      });
    return user;
  }

  async updateUserProfile(userId: string, updates: Partial<Pick<InsertUser, 'firstName' | 'lastName' | 'email' | 'homeLocation'>>): Promise<User | null> {
    const [user] = await db
      .update(users)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        homeLocation: users.homeLocation,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      });
    return user || null;
  }

  async updateUserPassword(userId: string, newPasswordHash: string): Promise<boolean> {
    const [user] = await db
      .update(users)
      .set({
        passwordHash: newPasswordHash,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return !!user;
  }

  // Password reset token operations
  async createPasswordResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<PasswordResetToken> {
    const [token] = await db
      .insert(passwordResetTokens)
      .values({
        userId,
        tokenHash,
        expiresAt,
      })
      .returning();
    return token;
  }

  async getValidPasswordResetToken(tokenHash: string): Promise<PasswordResetToken | undefined> {
    const now = new Date();
    const [token] = await db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          gt(passwordResetTokens.expiresAt, now),
          isNull(passwordResetTokens.usedAt)
        )
      );
    return token || undefined;
  }

  async markTokenAsUsed(tokenId: string): Promise<void> {
    await db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, tokenId));
  }

  async cleanupExpiredTokens(): Promise<void> {
    const now = new Date();
    await db
      .delete(passwordResetTokens)
      .where(
        dsql`${passwordResetTokens.expiresAt} < ${now}`
      );
  }

  // Waitlist operations
  async getWaitlistByEmail(email: string): Promise<Waitlist | undefined> {
    const [entry] = await db.select().from(waitlist).where(eq(waitlist.email, email));
    return entry || undefined;
  }

  async addToWaitlist(entry: InsertWaitlist): Promise<Waitlist> {
    const [waitlistEntry] = await db
      .insert(waitlist)
      .values(entry)
      .returning();
    return waitlistEntry;
  }

  // Friendship methods
  async addFriendByEmail(email: string, userId: string): Promise<Friendship | null> {
    // Find user by email
    const friendUser = await this.getUserByEmail(email.toLowerCase());
    if (!friendUser) {
      return null;
    }

    // Can't add yourself
    if (friendUser.id === userId) {
      return null;
    }

    // Check if friendship already exists
    const [existing] = await db
      .select()
      .from(friendships)
      .where(
        or(
          and(eq(friendships.userId, userId), eq(friendships.friendId, friendUser.id)),
          and(eq(friendships.userId, friendUser.id), eq(friendships.friendId, userId))
        )
      );

    if (existing) {
      return null;
    }

    // Create friendship
    const [friendship] = await db
      .insert(friendships)
      .values({
        userId,
        friendId: friendUser.id,
        status: "pending",
      })
      .returning();

    return friendship;
  }

  async getFriends(userId: string): Promise<FriendWithUser[]> {
    // Get all accepted friendships where user is either sender or receiver
    const allFriendships = await db
      .select()
      .from(friendships)
      .where(
        and(
          or(
            eq(friendships.userId, userId),
            eq(friendships.friendId, userId)
          ),
          eq(friendships.status, "accepted")
        )
      );

    // Get user details for each friend
    const friendsWithUsers: FriendWithUser[] = [];
    for (const friendship of allFriendships) {
      const friendId = friendship.userId === userId ? friendship.friendId : friendship.userId;
      const friendUser = await this.getUser(friendId);
      if (friendUser) {
        friendsWithUsers.push({
          friendshipId: friendship.id,
          user: friendUser,
          status: friendship.status,
        });
      }
    }

    return friendsWithUsers;
  }

  async getPendingRequests(userId: string): Promise<FriendWithUser[]> {
    // Get pending requests where current user is the receiver (friendId)
    const requests = await db
      .select()
      .from(friendships)
      .where(
        and(
          eq(friendships.friendId, userId),
          eq(friendships.status, "pending")
        )
      );

    // Get user details for each requester
    const requestsWithUsers: FriendWithUser[] = [];
    for (const request of requests) {
      const requester = await this.getUser(request.userId);
      if (requester) {
        requestsWithUsers.push({
          friendshipId: request.id,
          user: requester,
          status: request.status,
        });
      }
    }

    return requestsWithUsers;
  }

  async acceptFriendRequest(friendshipId: string, userId: string): Promise<boolean> {
    const [updated] = await db
      .update(friendships)
      .set({ status: "accepted" })
      .where(
        and(
          eq(friendships.id, friendshipId),
          eq(friendships.friendId, userId), // Only receiver can accept
          eq(friendships.status, "pending")
        )
      )
      .returning();

    return !!updated;
  }

  async rejectFriendRequest(friendshipId: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(friendships)
      .where(
        and(
          eq(friendships.id, friendshipId),
          eq(friendships.friendId, userId), // Only receiver can reject
          eq(friendships.status, "pending")
        )
      )
      .returning();

    return result.length > 0;
  }

  async removeFriend(friendshipId: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(friendships)
      .where(
        and(
          eq(friendships.id, friendshipId),
          or(
            eq(friendships.userId, userId),
            eq(friendships.friendId, userId)
          )
        )
      )
      .returning();

    return result.length > 0;
  }

  // Travel Updates methods
  async getMyTravelUpdates(userId: string): Promise<TravelUpdate[]> {
    return await db
      .select()
      .from(travelUpdates)
      .where(eq(travelUpdates.userId, userId));
  }

  async getFriendsTravelUpdates(userId: string): Promise<TravelUpdateWithUser[]> {
    // Get all accepted friendships
    const friends = await this.getFriends(userId);
    const friendIds = friends.map(f => f.user.id);

    if (friendIds.length === 0) {
      return [];
    }

    // Get travel updates for all friends
    const updates = await db
      .select()
      .from(travelUpdates)
      .where(
        or(
          ...friendIds.map(id => eq(travelUpdates.userId, id))
        )
      );

    // Attach user details to each update
    const updatesWithUsers: TravelUpdateWithUser[] = [];
    for (const update of updates) {
      const user = await this.getUser(update.userId);
      if (user) {
        updatesWithUsers.push({
          ...update,
          user,
        });
      }
    }

    return updatesWithUsers;
  }

  async getAllTravelUpdates(userId: string): Promise<TravelUpdateWithUser[]> {
    // Get user's own updates
    const myUpdates = await this.getMyTravelUpdates(userId);
    const currentUser = await this.getUser(userId);

    const myUpdatesWithUser: TravelUpdateWithUser[] = myUpdates.map(update => ({
      ...update,
      user: currentUser!,
    }));

    // Get friends' updates
    const friendsUpdates = await this.getFriendsTravelUpdates(userId);

    // Combine and return
    return [...myUpdatesWithUser, ...friendsUpdates];
  }

  async createTravelUpdate(insertUpdate: InsertTravelUpdate, userId: string): Promise<TravelUpdate> {
    const [update] = await db
      .insert(travelUpdates)
      .values({ ...insertUpdate, userId })
      .returning();

    return update;
  }

  async updateTravelUpdate(id: string, userId: string, updates: Partial<InsertTravelUpdate>): Promise<TravelUpdate | null> {
    const [update] = await db
      .update(travelUpdates)
      .set(updates)
      .where(and(eq(travelUpdates.id, id), eq(travelUpdates.userId, userId)))
      .returning();
    return update || null;
  }

  async deleteTravelUpdate(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(travelUpdates)
      .where(and(eq(travelUpdates.id, id), eq(travelUpdates.userId, userId)))
      .returning();
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();
