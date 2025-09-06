import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query, QueryCtx } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { Id } from "./_generated/dataModel";

/**
 * Get the current signed in user. Returns null if the user is not signed in.
 * Usage: const signedInUser = await ctx.runQuery(api.authHelpers.currentUser);
 * THIS FUNCTION IS READ-ONLY. DO NOT MODIFY.
 */
export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);

    if (user === null) {
      return null;
    }

    return user;
  },
});

/**
 * Use this function internally to get the current user data. Remember to handle the null user case.
 * @param ctx
 * @returns
 */
export const getCurrentUser = async (ctx: QueryCtx) => {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    return null;
  }
  return await ctx.db.get(userId);
};

export const assignCredits = mutation({
  args: {
    adminId: v.id("users"),
    credits: v.number(),
  },
  handler: async (ctx, args) => {
    const superAdminId = await getAuthUserId(ctx);
    if (!superAdminId) {
      throw new ConvexError("Not authenticated.");
    }

    const superAdmin = await ctx.db.get(superAdminId);
    if (!superAdmin || superAdmin.role !== "superadmin") {
      throw new ConvexError("Not authorized to assign credits.");
    }

    const admin = await ctx.db.get(args.adminId);
    if (!admin || admin.role !== "admin") {
      throw new ConvexError("Target user is not an admin.");
    }

    const currentCredits = admin.credits ?? 0;
    await ctx.db.patch(args.adminId, {
      credits: currentCredits + args.credits,
    });

    await ctx.db.insert("creditAssignments", {
      superAdminId,
      adminId: args.adminId,
      credits: args.credits,
    });
  },
});