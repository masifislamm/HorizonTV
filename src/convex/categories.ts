import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

// Get all categories
export const getCategories = query({
  args: {},
  returns: v.array(v.object({
    _id: v.id("categories"),
    _creationTime: v.number(),
    name: v.string(),
  })),
  handler: async (ctx) => {
    return await ctx.db.query("categories").collect();
  },
});

// Create category (admin only)
export const createCategory = mutation({
  args: { name: v.string() },
  returns: v.id("categories"),
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.role !== "admin") {
      throw new Error("Only admins can create categories");
    }

    return await ctx.db.insert("categories", {
      name: args.name,
    });
  },
});

// Delete category (admin only)
export const deleteCategory = mutation({
  args: { categoryId: v.id("categories") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.role !== "admin") {
      throw new Error("Only admins can delete categories");
    }

    // Check if any video is using this category
    const videoUsingCategory = await ctx.db
      .query("videos")
      .withIndex("by_category", (q) => q.eq("categoryId", args.categoryId))
      .first();

    if (videoUsingCategory) {
      throw new Error(
        "Cannot delete category as it is being used by one or more videos.",
      );
    }

    await ctx.db.delete(args.categoryId);
  },
});