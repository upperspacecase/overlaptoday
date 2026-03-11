import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import passport from "passport";
import { storage } from "./storage";
import { 
  insertTravelUpdateSchema,
  registerUserSchema,
  loginUserSchema,
  addFriendSchema,
  insertWaitlistSchema,
  updateUserProfileSchema,
  updatePasswordSchema,
  updateTravelUpdateSchema,
  requestPasswordResetSchema,
  resetPasswordSchema,
  type User
} from "@shared/schema";
import { setupAuth, hashPassword, verifyPassword } from "./auth";
import { z } from "zod";
import crypto from "crypto";
import { sendPasswordResetEmail } from "./email";

// Auth middleware
function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication
  setupAuth(app);

  // Authentication routes
  app.post("/api/register", async (req, res) => {
    try {
      const data = registerUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(data.email.toLowerCase());
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }

      // Hash password and create user
      const passwordHash = await hashPassword(data.password);
      const user = await storage.createUser({
        email: data.email.toLowerCase(),
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
      });

      // Log the user in automatically
      req.login(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Registration successful but login failed" });
        }
        res.status(201).json(user);
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Registration error:", error);
      res.status(500).json({ message: "Failed to register" });
    }
  });

  app.post("/api/login", (req, res, next) => {
    try {
      loginUserSchema.parse(req.body);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
    }

    passport.authenticate("local", (err: any, user: User | false, info: any) => {
      if (err) {
        return res.status(500).json({ message: "Authentication failed" });
      }
      if (!user) {
        return res.status(401).json({ message: info?.message || "Incorrect email or password" });
      }
      req.login(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Login failed" });
        }
        res.json(user);
      });
    })(req, res, next);
  });

  app.get("/api/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      req.session.destroy((err) => {
        if (err) {
          return res.status(500).json({ message: "Session destroy failed" });
        }
        res.clearCookie('connect.sid');
        res.redirect("/");
      });
    });
  });

  // Development-only helper endpoint to create password reset tokens for testing
  // This endpoint is only available in development mode
  if (process.env.NODE_ENV === 'development') {
    app.post("/api/dev/reset-token", async (req, res) => {
      try {
        const { email } = req.body;
        
        if (!email) {
          return res.status(400).json({ message: "Email is required" });
        }
        
        // Find user
        const user = await storage.getUserByEmail(email.toLowerCase());
        if (!user) {
          return res.status(404).json({ message: "User not found" });
        }
        
        // Generate token (plain text to return to test)
        const resetToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
        
        // Token expires in 1 hour
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
        
        // Create token in database
        await storage.createPasswordResetToken(user.id, tokenHash, expiresAt);
        
        // Return plain token for testing
        res.json({ 
          token: resetToken,
          expiresAt: expiresAt.toISOString(),
          userId: user.id
        });
      } catch (error) {
        console.error("Dev reset token error:", error);
        res.status(500).json({ message: "Failed to create reset token" });
      }
    });
  }

  // Password reset flow
  app.post("/api/auth/request-reset", async (req, res) => {
    try {
      const data = requestPasswordResetSchema.parse(req.body);
      
      // Always return success to prevent email enumeration
      // Find user by email
      const user = await storage.getUserByEmail(data.email.toLowerCase());
      
      if (user) {
        // Generate a cryptographically secure random token
        const resetToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
        
        // Token expires in 1 hour
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
        
        // Create token in database
        await storage.createPasswordResetToken(user.id, tokenHash, expiresAt);
        
        // Send email
        try {
          await sendPasswordResetEmail(user.email, resetToken);
        } catch (emailError) {
          console.error("Failed to send password reset email:", emailError);
          // Still return success to prevent email enumeration
        }
      }
      
      // Always return success message
      res.json({ message: "If an account exists with that email, a password reset link has been sent." });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Request reset error:", error);
      res.status(500).json({ message: "Failed to process request" });
    }
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const data = resetPasswordSchema.parse(req.body);
      
      // Hash the token to look it up
      const tokenHash = crypto.createHash('sha256').update(data.token).digest('hex');
      
      // Find valid token
      const resetToken = await storage.getValidPasswordResetToken(tokenHash);
      
      if (!resetToken) {
        return res.status(400).json({ message: "Invalid or expired reset token" });
      }
      
      // Hash new password
      const newPasswordHash = await hashPassword(data.newPassword);
      
      // Update password
      const updated = await storage.updateUserPassword(resetToken.userId, newPasswordHash);
      
      if (!updated) {
        return res.status(500).json({ message: "Failed to reset password" });
      }
      
      // Mark token as used
      await storage.markTokenAsUsed(resetToken.id);
      
      res.json({ message: "Password reset successfully" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Reset password error:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  app.get("/api/user", isAuthenticated, (req, res) => {
    res.json(req.user);
  });

  // Update user profile
  app.patch("/api/user/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const data = updateUserProfileSchema.parse(req.body);
      
      // Check if email is being changed and if it's already taken
      if (data.email && data.email.toLowerCase() !== (req.user as User).email) {
        const existingUser = await storage.getUserByEmail(data.email.toLowerCase());
        if (existingUser) {
          return res.status(400).json({ message: "Email already in use" });
        }
      }
      
      const updatedUser = await storage.updateUserProfile(userId, {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email?.toLowerCase(),
        homeLocation: data.homeLocation || null,
      });
      
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(updatedUser);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Update profile error:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Update user password
  app.patch("/api/user/password", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const data = updatePasswordSchema.parse(req.body);
      
      // Verify current password
      const user = await storage.getUserByEmail((req.user as User).email);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const isValidPassword = await verifyPassword(data.currentPassword, user.passwordHash);
      if (!isValidPassword) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
      
      // Hash new password and update
      const newPasswordHash = await hashPassword(data.newPassword);
      const updated = await storage.updateUserPassword(userId, newPasswordHash);
      
      if (!updated) {
        return res.status(500).json({ message: "Failed to update password" });
      }
      
      res.json({ message: "Password updated successfully" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Update password error:", error);
      res.status(500).json({ message: "Failed to update password" });
    }
  });

  // Waitlist endpoint (public - no auth required)
  app.post("/api/waitlist", async (req, res) => {
    try {
      const data = insertWaitlistSchema.parse(req.body);
      
      // Check if email already exists
      const existing = await storage.getWaitlistByEmail(data.email.toLowerCase());
      if (existing) {
        return res.status(200).json({ message: "Email already on waitlist", alreadyExists: true });
      }

      // Add to waitlist
      const waitlistEntry = await storage.addToWaitlist({
        email: data.email.toLowerCase(),
      });
      
      res.status(201).json({ message: "Successfully added to waitlist", waitlistEntry });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Waitlist error:", error);
      res.status(500).json({ message: "Failed to add to waitlist" });
    }
  });

  // Friendship endpoints (protected)
  app.post("/api/friends", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const data = addFriendSchema.parse(req.body);
      const friendship = await storage.addFriendByEmail(data.email, userId);
      
      if (!friendship) {
        return res.status(400).json({ message: "User not found, already friends, or cannot add yourself" });
      }
      
      res.status(201).json(friendship);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Add friend error:", error);
      res.status(500).json({ message: "Failed to add friend" });
    }
  });

  app.get("/api/friends", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const friends = await storage.getFriends(userId);
      res.json(friends);
    } catch (error) {
      console.error("Get friends error:", error);
      res.status(500).json({ message: "Failed to fetch friends" });
    }
  });

  app.get("/api/friend-requests", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const requests = await storage.getPendingRequests(userId);
      res.json(requests);
    } catch (error) {
      console.error("Get friend requests error:", error);
      res.status(500).json({ message: "Failed to fetch friend requests" });
    }
  });

  app.post("/api/friend-requests/:id/accept", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const accepted = await storage.acceptFriendRequest(req.params.id, userId);
      
      if (!accepted) {
        return res.status(404).json({ message: "Friend request not found" });
      }
      
      res.json({ message: "Friend request accepted" });
    } catch (error) {
      console.error("Accept friend request error:", error);
      res.status(500).json({ message: "Failed to accept friend request" });
    }
  });

  app.post("/api/friend-requests/:id/reject", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const rejected = await storage.rejectFriendRequest(req.params.id, userId);
      
      if (!rejected) {
        return res.status(404).json({ message: "Friend request not found" });
      }
      
      res.json({ message: "Friend request rejected" });
    } catch (error) {
      console.error("Reject friend request error:", error);
      res.status(500).json({ message: "Failed to reject friend request" });
    }
  });

  app.delete("/api/friends/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const removed = await storage.removeFriend(req.params.id, userId);
      
      if (!removed) {
        return res.status(404).json({ message: "Friend not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Remove friend error:", error);
      res.status(500).json({ message: "Failed to remove friend" });
    }
  });

  // Travel Updates endpoints (protected)
  app.get("/api/travel-updates", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const updates = await storage.getAllTravelUpdates(userId);
      res.json(updates);
    } catch (error) {
      console.error("Get travel updates error:", error);
      res.status(500).json({ message: "Failed to fetch travel updates" });
    }
  });

  app.post("/api/travel-updates", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const data = insertTravelUpdateSchema.parse(req.body);
      const update = await storage.createTravelUpdate(data, userId);
      res.status(201).json(update);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Create travel update error:", error);
      res.status(500).json({ message: "Failed to create travel update" });
    }
  });

  app.patch("/api/travel-updates/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const data = updateTravelUpdateSchema.parse(req.body);
      const update = await storage.updateTravelUpdate(req.params.id, userId, data);
      
      if (!update) {
        return res.status(404).json({ message: "Travel update not found" });
      }
      
      res.json(update);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Update travel update error:", error);
      res.status(500).json({ message: "Failed to update travel update" });
    }
  });

  app.delete("/api/travel-updates/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const deleted = await storage.deleteTravelUpdate(req.params.id, userId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Travel update not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Delete travel update error:", error);
      res.status(500).json({ message: "Failed to delete travel update" });
    }
  });

  // LocationIQ Geocoding autocomplete endpoint
  app.get("/api/geocode/autocomplete", isAuthenticated, async (req, res) => {
    try {
      const query = req.query.q as string;
      
      if (!query || query.length < 2) {
        return res.json([]);
      }

      const apiKey = process.env.LOCATIONIQ_API_KEY;
      if (!apiKey) {
        console.error("LOCATIONIQ_API_KEY not configured");
        return res.status(500).json({ message: "Geocoding service not configured" });
      }

      const response = await fetch(
        `https://us1.locationiq.com/v1/autocomplete?key=${apiKey}&q=${encodeURIComponent(query)}&limit=5&format=json&accept-language=en`
      );

      if (!response.ok) {
        console.error("LocationIQ API error:", response.status, response.statusText);
        return res.status(500).json({ message: "Failed to fetch location suggestions" });
      }

      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Geocoding autocomplete error:", error);
      res.status(500).json({ message: "Failed to fetch location suggestions" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
