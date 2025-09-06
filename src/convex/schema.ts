import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

// default user roles. can add / remove based on the project as needed
export const ROLES = {
  SUPERADMIN: "superadmin",
  ADMIN: "admin",
  USER: "user",
  MEMBER: "member",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.SUPERADMIN),
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
);
export type Role = Infer<typeof roleValidator>;

const schema = defineSchema(
  {
    // default auth tables using convex auth.
    ...authTables, // do not remove or modify

    // the users table is the default users table that is brought in by the authTables
    users: defineTable({
      name: v.optional(v.string()), // name of the user. do not remove
      image: v.optional(v.string()), // image of the user. do not remove
      email: v.optional(v.string()), // email of the user. do not remove
      emailVerificationTime: v.optional(v.number()), // email verification time. do not remove
      isAnonymous: v.optional(v.boolean()), // is the user anonymous. do not remove

      role: v.optional(roleValidator), // role of the user. do not remove
      credits: v.optional(v.number()), // Add credits field for admins
    })
      .index("email", ["email"]) // index for the email. do not remove or modify
      .index("by_role", ["role"]),

    videos: defineTable({
      title: v.string(),
      description: v.string(),
      fileId: v.id("_storage"),
      thumbnailId: v.optional(v.id("_storage")), // Add this line
      duration: v.optional(v.number()),
      categoryId: v.id("categories"),
      tags: v.array(v.id("tags")),
      views: v.number(),
      likes: v.number(),
      uploader: v.id("users"),
      // Add deletion tracking fields
      isDeleted: v.optional(v.boolean()),
      deletedBy: v.optional(v.id("users")),
      deletedAt: v.optional(v.number()),
      deleteReason: v.optional(v.string()),
      slug: v.string(), // Add the slug field
    })
      .index("by_slug", ["slug"])
      .index("by_views", ["views"])
      .index("by_likes", ["likes"])
      .index("by_category", ["categoryId"])
      .index("by_tag", ["tags"])
      .searchIndex("by_title", {
        searchField: "title",
      })
      .index("by_uploader", ["uploader"]),

    categories: defineTable({
      name: v.string(),
    }),

    tags: defineTable({
      name: v.string(),
    }),

    videoLikes: defineTable({
      userId: v.id("users"),
      videoId: v.id("videos"),
    }).index("by_video_user", ["videoId", "userId"]),

    creditAssignments: defineTable({
      superAdminId: v.id("users"),
      adminId: v.id("users"),
      credits: v.number(),
    })
      .index("by_admin", ["adminId"])
      .index("by_superAdmin", ["superAdminId"]),

    withdrawalRequests: defineTable({
      adminId: v.id("users"),
      credits: v.number(),
      paymentInfo: v.string(),
      status: v.union(
        v.literal("pending"),
        v.literal("completed"),
        v.literal("rejected"),
      ),
    }).index("by_admin", ["adminId"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;