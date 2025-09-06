import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { getAuthUserId } from "@convex-dev/auth/server";

const videoWithDetails = {
  _id: v.id("videos"),
  _creationTime: v.number(),
  title: v.string(),
  description: v.string(),
  fileId: v.id("_storage"),
  thumbnailId: v.optional(v.id("_storage")),
  thumbnailUrl: v.union(v.string(), v.null()),
  uploader: v.id("users"),
  views: v.number(),
  likes: v.number(),
  categoryId: v.id("categories"),
  tags: v.array(v.id("tags")),
  isDeleted: v.optional(v.boolean()),
  deletedAt: v.optional(v.number()),
  deletedBy: v.optional(v.id("users")),
  deleteReason: v.optional(v.string()),
  category: v.object({
    _id: v.id("categories"),
    _creationTime: v.number(),
    name: v.string(),
  }),
  tagNames: v.array(v.string()),
  duration: v.optional(v.number()),
};

export const getVideosByRecent = query({
  args: {},
  handler: async (ctx) => {
    const videos = await ctx.db
      .query("videos")
      .filter((q) => q.neq(q.field("isDeleted"), true))
      .order("desc")
      .take(50);

    return Promise.all(
      videos.map(async (video) => ({
        ...video,
        thumbnailUrl: video.thumbnailId
          ? await ctx.storage.getUrl(video.thumbnailId)
          : null,
        category: (await ctx.db.get(video.categoryId))!,
        tagNames: await Promise.all(
          video.tags.map(async (tagId: Id<"tags">) => (await ctx.db.get(tagId))!.name)
        ),
      }))
    );
  },
});

export const getVideosByViews = query({
  args: {},
  handler: async (ctx) => {
    const videos = await ctx.db
      .query("videos")
      .withIndex("by_views")
      .filter((q) => q.neq(q.field("isDeleted"), true))
      .order("desc")
      .take(50);

    return Promise.all(
      videos.map(async (video) => ({
        ...video,
        thumbnailUrl: video.thumbnailId
          ? await ctx.storage.getUrl(video.thumbnailId)
          : null,
        category: (await ctx.db.get(video.categoryId))!,
        tagNames: await Promise.all(
          video.tags.map(async (tagId: Id<"tags">) => (await ctx.db.get(tagId))!.name)
        ),
      }))
    );
  },
});

export const getVideosByLikes = query({
  args: {},
  handler: async (ctx) => {
    const videos = await ctx.db
      .query("videos")
      .withIndex("by_likes")
      .order("desc")
      .filter((q) => q.neq(q.field("isDeleted"), true))
      .take(50);

    return Promise.all(
      videos.map(async (video) => ({
        ...video,
        thumbnailUrl: video.thumbnailId
          ? await ctx.storage.getUrl(video.thumbnailId)
          : null,
        category: (await ctx.db.get(video.categoryId))!,
        tagNames: await Promise.all(
          video.tags.map(async (tagId: Id<"tags">) => (await ctx.db.get(tagId))!.name)
        ),
      }))
    );
  },
});

export const getVideosByCategory = query({
  args: { categoryId: v.id("categories") },
  handler: async (ctx, args) => {
    const videos = await ctx.db
      .query("videos")
      .withIndex("by_category", (q) => q.eq("categoryId", args.categoryId))
      .filter((q) => q.neq(q.field("isDeleted"), true))
      .take(50);

    return Promise.all(
      videos.map(async (video) => ({
        ...video,
        thumbnailUrl: video.thumbnailId
          ? await ctx.storage.getUrl(video.thumbnailId)
          : null,
        category: (await ctx.db.get(video.categoryId))!,
        tagNames: await Promise.all(
          video.tags.map(async (tagId: Id<"tags">) => (await ctx.db.get(tagId))!.name)
        ),
      }))
    );
  },
});

export const getVideosByTag = query({
  args: { tagId: v.id("tags") },
  handler: async (ctx, args) => {
    const videos = await ctx.db
      .query("videos")
      .filter((q) => q.neq(q.field("isDeleted"), true))
      .collect();

    const filteredVideos = videos.filter(video => 
      video.tags.includes(args.tagId)
    );

    return Promise.all(
      filteredVideos.slice(0, 50).map(async (video) => ({
        ...video,
        thumbnailUrl: video.thumbnailId
          ? await ctx.storage.getUrl(video.thumbnailId)
          : null,
        category: (await ctx.db.get(video.categoryId))!,
        tagNames: await Promise.all(
          video.tags.map(async (tagId: Id<"tags">) => (await ctx.db.get(tagId))!.name)
        ),
      }))
    );
  },
});

export const searchVideos = query({
  args: { query: v.string() },
  handler: async (ctx, args) => {
    const videos = await ctx.db
      .query("videos")
      .filter((q) => q.neq(q.field("isDeleted"), true))
      .collect();

    const filteredVideos = videos.filter(video => 
      video.title.toLowerCase().includes(args.query.toLowerCase())
    );

    const videosWithDetails = await Promise.all(
      filteredVideos.slice(0, 50).map(async (video) => ({
        ...video,
        thumbnailUrl: video.thumbnailId
          ? await ctx.storage.getUrl(video.thumbnailId)
          : null,
        category: (await ctx.db.get(video.categoryId))!,
        tagNames: await Promise.all(
          video.tags.map(async (tagId: Id<"tags">) => (await ctx.db.get(tagId))!.name)
        ),
      }))
    );

    return videosWithDetails;
  },
});

export const getDeletedVideos = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("Not authenticated");
    }

    const user = await ctx.db.get(userId);
    if (!user || user.role !== "superadmin") {
      throw new ConvexError("Not authorized");
    }

    const deletedVideos = await ctx.db
      .query("videos")
      .filter((q) => q.eq(q.field("isDeleted"), true))
      .collect();

    return await Promise.all(
      deletedVideos.map(async (video) => ({
        ...video,
        thumbnailUrl: video.thumbnailId
          ? await ctx.storage.getUrl(video.thumbnailId)
          : null,
        category: (await ctx.db.get(video.categoryId))!,
        tagNames: await Promise.all(
          video.tags.map(async (tagId: Id<"tags">) => (await ctx.db.get(tagId))!.name)
        ),
        deletedByName: video.deletedBy ? (await ctx.db.get(video.deletedBy))?.name ?? "Unknown" : "Unknown"
      }))
    );
  },
});

export const generateUploadUrl = mutation(async (ctx) => {
  return await ctx.storage.generateUploadUrl();
});

// Helper function to generate URL-friendly slug
async function generateUniqueSlug(ctx: any, title: string): Promise<string> {
  let slug = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .trim();

  let isUnique = false;
  let counter = 1;
  let originalSlug = slug;

  while (!isUnique) {
    const existingVideo = await ctx.db
      .query("videos")
      .withIndex("by_slug", (q: any) => q.eq("slug", slug))
      .unique();
    if (!existingVideo) {
      isUnique = true;
    } else {
      slug = `${originalSlug}-${counter}`;
      counter++;
    }
  }
  return slug;
}

export const uploadVideo = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    fileId: v.id("_storage"),
    thumbnailId: v.optional(v.id("_storage")),
    categoryId: v.id("categories"),
    tags: v.array(v.id("tags")),
    duration: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("Not authenticated");
    }

    const slug = await generateUniqueSlug(ctx, args.title);

    await ctx.db.insert("videos", {
      title: args.title,
      description: args.description,
      fileId: args.fileId,
      thumbnailId: args.thumbnailId,
      uploader: userId,
      views: 0,
      likes: 0,
      categoryId: args.categoryId,
      tags: args.tags,
      duration: args.duration,
      isDeleted: false,
      slug: slug,
    });
  },
});

export const softDeleteVideo = mutation({
    args: { videoId: v.id("videos"), reason: v.string() },
    handler: async (ctx, args) => {
        const userId = await getAuthUserId(ctx);
        if (!userId) {
            throw new ConvexError("Not authenticated");
        }
        const user = await ctx.db.get(userId);
        if (!user || (user.role !== "admin" && user.role !== "superadmin")) {
            throw new ConvexError("Not authorized");
        }

        await ctx.db.patch(args.videoId, {
            isDeleted: true,
            deletedAt: Date.now(),
            deletedBy: user._id,
            deleteReason: args.reason,
        });
    }
});

export const restoreVideo = mutation({
    args: { videoId: v.id("videos") },
    handler: async (ctx, args) => {
        const userId = await getAuthUserId(ctx);
        if (!userId) {
            throw new ConvexError("Not authenticated");
        }
        const user = await ctx.db.get(userId);
        if (!user || user.role !== "superadmin") {
            throw new ConvexError("Not authorized");
        }

        await ctx.db.patch(args.videoId, {
            isDeleted: false,
            deletedAt: undefined,
            deletedBy: undefined,
            deleteReason: undefined,
        });
    }
});

export const hardDeleteVideo = mutation({
    args: { videoId: v.id("videos") },
    handler: async (ctx, args) => {
        const userId = await getAuthUserId(ctx);
        if (!userId) {
            throw new ConvexError("Not authenticated");
        }
        const user = await ctx.db.get(userId);
        if (!user || user.role !== "superadmin") {
            throw new ConvexError("Not authorized");
        }
        const video = await ctx.db.get(args.videoId);
        if(!video) {
            throw new ConvexError("Video not found");
        }
        await ctx.storage.delete(video.fileId);
        if(video.thumbnailId) {
            await ctx.storage.delete(video.thumbnailId);
        }

        await ctx.db.delete(args.videoId);
    }
});

export const updateVideo = mutation({
    args: {
        videoId: v.id("videos"),
        title: v.optional(v.string()),
        description: v.optional(v.string()),
        categoryId: v.optional(v.id("categories")),
        tags: v.optional(v.array(v.id("tags"))),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) {
            throw new ConvexError("Not authenticated");
        }
        const user = await ctx.db.query("users").withIndex("email", q => q.eq("email", identity.email!)).unique();
        if (!user || user.role !== "admin") {
            throw new ConvexError("Not authorized");
        }

        const { videoId, ...rest } = args;

        await ctx.db.patch(videoId, {
            ...rest
        });
    }
});

export const incrementViews = mutation({
    args: { videoId: v.id("videos") },
    handler: async (ctx, args) => {
        const video = await ctx.db.get(args.videoId);
        if (!video) {
            throw new ConvexError("Video not found");
        }
        await ctx.db.patch(args.videoId, {
            views: video.views + 1,
        });
    }
});

export const toggleLike = mutation({
    args: { videoId: v.id("videos") },
    handler: async (ctx, args) => {
        const userId = await getAuthUserId(ctx);

        if (!userId) {
            throw new ConvexError("Not authenticated");
        }

        const video = await ctx.db.get(args.videoId);
        if (!video) {
            throw new ConvexError("Video not found");
        }

        const existingLike = await ctx.db
            .query("videoLikes")
            .withIndex("by_video_user", (q) =>
                q.eq("videoId", args.videoId).eq("userId", userId)
            )
            .unique();

        if (existingLike) {
            // User has already liked the video, so unlike it
            await ctx.db.delete(existingLike._id);
            await ctx.db.patch(args.videoId, {
                likes: video.likes - 1,
            });
        } else {
            // User has not liked the video, so like it
            await ctx.db.insert("videoLikes", {
                userId: userId,
                videoId: args.videoId,
            });
            await ctx.db.patch(args.videoId, {
                likes: video.likes + 1,
            });
        }
    }
});

export const getVideo = query({
  args: { videoId: v.id("videos") },
  handler: async (ctx, args) => {
    const video = await ctx.db.get(args.videoId);
    if (!video || video.isDeleted) {
      return null;
    }

    const userId = await getAuthUserId(ctx);
    let isLiked = false;
    if (userId) {
        const like = await ctx.db
            .query("videoLikes")
            .withIndex("by_video_user", (q) =>
                q.eq("videoId", args.videoId).eq("userId", userId)
            )
            .unique();
        if (like) {
            isLiked = true;
        }
    }

    return {
      ...video,
      isLiked,
      thumbnailUrl: video.thumbnailId
        ? await ctx.storage.getUrl(video.thumbnailId)
        : null,
      videoUrl: await ctx.storage.getUrl(video.fileId),
      category: (await ctx.db.get(video.categoryId))!,
      tagNames: await Promise.all(
        video.tags.map(async (tagId: Id<"tags">) => (await ctx.db.get(tagId))!.name)
      ),
    };
  },
});

export const getVideoBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const video = await ctx.db
      .query("videos")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (!video || video.isDeleted) {
      return null;
    }

    const userId = await getAuthUserId(ctx);
    let isLiked = false;
    if (userId) {
      const like = await ctx.db
        .query("videoLikes")
        .withIndex("by_video_user", (q) =>
          q.eq("videoId", video._id).eq("userId", userId)
        )
        .unique();
      if (like) {
        isLiked = true;
      }
    }

    return {
      ...video,
      isLiked,
      thumbnailUrl: video.thumbnailId
        ? await ctx.storage.getUrl(video.thumbnailId)
        : null,
      videoUrl: await ctx.storage.getUrl(video.fileId),
      category: (await ctx.db.get(video.categoryId))!,
      tagNames: await Promise.all(
        video.tags.map(
          async (tagId: Id<"tags">) => (await ctx.db.get(tagId))!.name
        )
      ),
    };
  },
});