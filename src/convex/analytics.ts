import { query } from "./_generated/server";
import { ConvexError } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getAdminAnalytics = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("Not authenticated.");
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new ConvexError("User not found.");
    }
    
    // A user must have a role to access this.
    if (!user.role || (user.role !== 'admin' && user.role !== 'superadmin')) {
      throw new ConvexError("Not authorized.");
    }

    const videos = await ctx.db
      .query("videos")
      .withIndex("by_uploader", (q) => q.eq("uploader", userId))
      .collect();

    const totalVideos = videos.length;
    const totalViews = videos.reduce((sum, video) => sum + (video.views || 0), 0);
    const totalLikes = videos.reduce((sum, video) => sum + (video.likes || 0), 0);

    return {
      totalVideos,
      totalViews,
      totalLikes,
      credits: user.credits ?? 0,
    };
  },
});

export const getSuperAdminAnalytics = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("Not authenticated.");
    }

    const user = await ctx.db.get(userId);
    if (!user || user.role !== "superadmin") {
      throw new ConvexError("Not authorized to view super admin analytics.");
    }

    const allAdmins = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .collect();

    const allVideos = await ctx.db.query("videos").collect();

    const adminPerformance = allAdmins.map((admin) => {
      const adminVideos = allVideos.filter(
        (video) => video.uploader === admin._id
      );
      const totalVideos = adminVideos.length;
      const totalViews = adminVideos.reduce(
        (sum, video) => sum + (video.views || 0),
        0
      );
      const totalLikes = adminVideos.reduce(
        (sum, video) => sum + (video.likes || 0),
        0
      );
      return {
        ...admin,
        totalVideos,
        totalViews,
        totalLikes,
        credits: admin.credits ?? 0,
      };
    });

    const totalSiteVideos = allVideos.length;
    const totalSiteViews = allVideos.reduce((sum, v) => sum + (v.views || 0), 0);
    const totalSiteLikes = allVideos.reduce((sum, v) => sum + (v.likes || 0), 0);

    return {
      adminPerformance,
      totalSiteVideos,
      totalSiteViews,
      totalSiteLikes,
    };
  },
});