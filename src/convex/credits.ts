import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { Id } from "./_generated/dataModel";

export const requestWithdrawal = mutation({
  args: {
    credits: v.number(),
    paymentInfo: v.string(),
  },
  handler: async (ctx, args) => {
    const adminId = await getAuthUserId(ctx);
    if (!adminId) {
      throw new ConvexError("Not authenticated.");
    }

    const admin = await ctx.db.get(adminId);
    if (!admin || (admin.role !== "admin" && admin.role !== "superadmin")) {
      throw new ConvexError("Not authorized to request withdrawal.");
    }

    if (args.credits <= 0) {
      throw new ConvexError("Credits must be a positive number.");
    }

    const currentCredits = admin.credits ?? 0;
    if (args.credits > currentCredits) {
      throw new ConvexError("Insufficient credits.");
    }

    // Create withdrawal request
    await ctx.db.insert("withdrawalRequests", {
      adminId,
      credits: args.credits,
      paymentInfo: args.paymentInfo,
      status: "pending",
    });

    // Deduct credits from admin's balance
    await ctx.db.patch(adminId, {
      credits: currentCredits - args.credits,
    });
  },
});

export const getWithdrawalRequests = query({
  handler: async (ctx) => {
    const superAdminId = await getAuthUserId(ctx);
    if (!superAdminId) {
      throw new ConvexError("Not authenticated.");
    }

    const superAdmin = await ctx.db.get(superAdminId);
    if (!superAdmin || superAdmin.role !== "superadmin") {
      throw new ConvexError("Not authorized.");
    }

    const requests = await ctx.db.query("withdrawalRequests").collect();
    const requestsWithAdmin = await Promise.all(
      requests.map(async (request) => {
        const admin = await ctx.db.get(request.adminId);
        return {
          ...request,
          adminName: admin?.name ?? admin?.email ?? "Unknown User",
        };
      })
    );
    return requestsWithAdmin;
  },
});

export const getCreditAssignments = query({
    handler: async (ctx) => {
        const superAdminId = await getAuthUserId(ctx);
        if (!superAdminId) {
            throw new ConvexError("Not authenticated.");
        }

        const superAdmin = await ctx.db.get(superAdminId);
        if (!superAdmin || superAdmin.role !== "superadmin") {
            throw new ConvexError("Not authorized.");
        }

        const assignments = await ctx.db.query("creditAssignments").collect();

        const assignmentsWithNames = await Promise.all(
            assignments.map(async (assignment) => {
                const admin = await ctx.db.get(assignment.adminId);
                const superAdmin = await ctx.db.get(assignment.superAdminId);
                return {
                    ...assignment,
                    adminName: admin?.name ?? admin?.email ?? "Unknown Admin",
                    superAdminName: superAdmin?.name ?? superAdmin?.email ?? "Unknown Super Admin",
                };
            })
        );
        return assignmentsWithNames;
    }
});

export const updateWithdrawalStatus = mutation({
  args: {
    requestId: v.id("withdrawalRequests"),
    status: v.union(
      v.literal("completed"),
      v.literal("rejected"),
    ),
  },
  handler: async (ctx, args) => {
    const superAdminId = await getAuthUserId(ctx);
    if (!superAdminId) {
      throw new ConvexError("Not authenticated.");
    }

    const superAdmin = await ctx.db.get(superAdminId);
    if (!superAdmin || superAdmin.role !== "superadmin") {
      throw new ConvexError("Not authorized.");
    }

    const request = await ctx.db.get(args.requestId);
    if (!request) {
      throw new ConvexError("Request not found.");
    }

    if (args.status === "rejected") {
      // Refund credits to the admin
      const admin = await ctx.db.get(request.adminId);
      if (admin) {
        const currentCredits = admin.credits ?? 0;
        await ctx.db.patch(request.adminId, {
          credits: currentCredits + request.credits,
        });
      }
    }

    await ctx.db.patch(args.requestId, { status: args.status });
  },
});

export const getAdminWithdrawalHistory = query({
    handler: async (ctx) => {
        const adminId = await getAuthUserId(ctx);
        if (!adminId) {
            throw new ConvexError("Not authenticated.");
        }
        return await ctx.db.query("withdrawalRequests")
            .filter(q => q.eq(q.field("adminId"), adminId))
            .order("desc")
            .collect();
    }
});
