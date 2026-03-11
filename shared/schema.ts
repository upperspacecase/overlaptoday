import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, real, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (for email/password authentication)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  passwordHash: varchar("password_hash").notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  homeLocation: varchar("home_location"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Friendships table - tracks user-to-user relationships
export const friendships = pgTable("friendships", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(), // User who sent the request
  friendId: varchar("friend_id").notNull(), // User who received the request
  status: text("status").notNull().default("pending"), // "pending", "accepted", "rejected"
  createdAt: timestamp("created_at").defaultNow(),
});

// Travel updates - users post where they're traveling
export const travelUpdates = pgTable("travel_updates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(), // User who posted this travel update
  location: text("location").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Waitlist - early access email signups
export const waitlist = pgTable("waitlist", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Password reset tokens - for forgot password flow
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  tokenHash: varchar("token_hash").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("IDX_password_reset_tokens_user_id").on(table.userId),
  index("IDX_password_reset_tokens_token_hash").on(table.tokenHash),
]);

// Insert schemas
export const insertWaitlistSchema = createInsertSchema(waitlist).omit({
  id: true,
  createdAt: true,
});

export const insertFriendshipSchema = createInsertSchema(friendships).omit({
  id: true,
  userId: true, // Will be set from authenticated user
  createdAt: true,
});

export const insertTravelUpdateSchema = createInsertSchema(travelUpdates).omit({
  id: true,
  userId: true, // Will be set from authenticated user
  createdAt: true,
});

// Schema for adding a friend by email
export const addFriendSchema = z.object({
  email: z.string().email("Invalid email address"),
});

// User insert/register schema (excludes password hash from type)
export const insertUserSchema = createInsertSchema(users, {
  email: z.string().email("Invalid email address"),
  passwordHash: z.string().min(1),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const registerUserSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
});

export const loginUserSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const updateUserProfileSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email("Invalid email address"),
  homeLocation: z.string().transform(val => {
    const trimmed = val?.trim();
    return trimmed === "" || trimmed === undefined ? undefined : trimmed;
  }).optional(),
});

export const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
});

export const updateTravelUpdateSchema = insertTravelUpdateSchema;

// Password reset schemas
export const requestPasswordResetSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token is required"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

// User types (exclude passwordHash from public User type)
export type InsertUser = z.infer<typeof insertUserSchema>;
export type RegisterUser = z.infer<typeof registerUserSchema>;
export type LoginUser = z.infer<typeof loginUserSchema>;
export type UpdateUserProfile = z.infer<typeof updateUserProfileSchema>;
export type UpdatePassword = z.infer<typeof updatePasswordSchema>;
export type RequestPasswordReset = z.infer<typeof requestPasswordResetSchema>;
export type ResetPassword = z.infer<typeof resetPasswordSchema>;
export type User = Omit<typeof users.$inferSelect, 'passwordHash'>;
export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;

// Friendship types
export type InsertFriendship = z.infer<typeof insertFriendshipSchema>;
export type Friendship = typeof friendships.$inferSelect;
export type AddFriend = z.infer<typeof addFriendSchema>;

// Travel update types
export type InsertTravelUpdate = z.infer<typeof insertTravelUpdateSchema>;
export type UpdateTravelUpdate = z.infer<typeof updateTravelUpdateSchema>;
export type TravelUpdate = typeof travelUpdates.$inferSelect;

// Friend with user details (for display)
export type FriendWithUser = {
  friendshipId: string;
  user: User;
  status: string;
};

// Travel update with user details (for display)
export type TravelUpdateWithUser = TravelUpdate & {
  user: User;
};

// Overlap detection type
export type LocationOverlap = {
  users: User[];
  location: string;
  lat: number;
  lng: number;
  dates: { start: string; end: string };
};

// Waitlist types
export type InsertWaitlist = z.infer<typeof insertWaitlistSchema>;
export type Waitlist = typeof waitlist.$inferSelect;
