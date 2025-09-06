import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

// Get all tags
export const getTags = query({
  args: {},
  returns: v.array(v.object({
    _id: v.id("tags"),
    _creationTime: v.number(),
    name: v.string(),
  })),
  handler: async (ctx) => {
    return await ctx.db.query("tags").collect();
  },
});

// Create tag (admin only)
export const createTag = mutation({
  args: { name: v.string() },
  returns: v.id("tags"),
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.role !== "admin") {
      throw new Error("Only admins can create tags");
    }

    return await ctx.db.insert("tags", {
      name: args.name,
    });
  },
});

// Delete tag (admin only)
export const deleteTag = mutation({
  args: { tagId: v.id("tags") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.role !== "admin") {
      throw new Error("Only admins can delete tags");
    }

    // Check if any video is using this tag
    const videos = await ctx.db.query("videos").collect();
    const videoUsingTag = videos.find(video => video.tags.includes(args.tagId));

    if (videoUsingTag) {
      throw new Error(
        "Cannot delete tag as it is being used by one or more videos.",
      );
    }

    await ctx.db.delete(args.tagId);
  },
});