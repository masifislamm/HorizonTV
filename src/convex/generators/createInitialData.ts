import { internalMutation } from "../_generated/server";
import { v } from "convex/values";

export const createInitialData = internalMutation({
  args: {},
  returns: v.object({
    categoryIds: v.array(v.id("categories")),
    tagIds: v.array(v.id("tags")),
  }),
  handler: async (ctx) => {
    // Check if data already exists
    const existingCategories = await ctx.db.query("categories").collect();
    const existingTags = await ctx.db.query("tags").collect();

    let categoryIds: any[] = [];
    let tagIds: any[] = [];

    if (existingCategories.length === 0) {
      // Create initial categories
      const categories = [
        "Entertainment",
        "Education",
        "Music",
        "Gaming",
        "Technology",
        "Sports",
        "News",
        "Comedy"
      ];

      for (const categoryName of categories) {
        const categoryId = await ctx.db.insert("categories", {
          name: categoryName,
        });
        categoryIds.push(categoryId);
      }
    } else {
      categoryIds = existingCategories.map(c => c._id);
    }

    if (existingTags.length === 0) {
      // Create initial tags
      const tags = [
        "trending",
        "viral",
        "tutorial",
        "review",
        "funny",
        "educational",
        "live",
        "new",
        "popular",
        "featured"
      ];

      for (const tagName of tags) {
        const tagId = await ctx.db.insert("tags", {
          name: tagName,
        });
        tagIds.push(tagId);
      }
    } else {
      tagIds = existingTags.map(t => t._id);
    }

    return {
      categoryIds,
      tagIds,
    };
  },
});
