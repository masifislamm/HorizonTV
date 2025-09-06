// TODO: THIS IS THE DEFAULT DASHBOARD PAGE THAT THE USER WILL SEE AFTER AUTHENTICATION. ADD MAIN FUNCTIONALITY HERE.
// This is the entry point for users who have just signed in

import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useAuth } from "@/hooks/use-auth";
import { Protected } from "@/lib/protected-page";
import { motion } from "framer-motion";
import { Plus, Upload, Video, X, Trash2, RotateCcw, AlertTriangle, Edit, BarChart2, Shield } from "lucide-react";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Link } from "react-router";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Footer } from "@/components/layout/Footer";

export default function Dashboard() {
  const { user, isLoading } = useAuth();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedVideoId, setSelectedVideoId] = useState<Id<"videos"> | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newTagName, setNewTagName] = useState("");
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [selectedVideoForUpdate, setSelectedVideoForUpdate] = useState<any>(null);
  const [updateTitle, setUpdateTitle] = useState("");
  const [updateDescription, setUpdateDescription] = useState("");
  const [updateCategory, setUpdateCategory] = useState<string>("");
  const [updateTags, setUpdateTags] = useState<Id<"tags">[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);

  // New state for withdrawal
  const [withdrawalAmount, setWithdrawalAmount] = useState<number>(0);
  const [paymentInfo, setPaymentInfo] = useState("");

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedTags, setSelectedTags] = useState<Id<"tags">[]>([]);

  const categories = useQuery(api.categories.getCategories);
  const tags = useQuery(api.tags.getTags);
  const recentVideos = useQuery(api.videos.getVideosByRecent, {});
  const deletedVideos = useQuery(api.videos.getDeletedVideos, user?.role === "superadmin" ? {} : "skip");
  const adminAnalytics = useQuery(api.analytics.getAdminAnalytics);
  const adminWithdrawalHistory = useQuery(api.credits.getAdminWithdrawalHistory);
  const requestWithdrawalMutation = useMutation(api.credits.requestWithdrawal);

  const generateUploadUrl = useMutation(api.videos.generateUploadUrl);
  const uploadVideo = useMutation(api.videos.uploadVideo);
  const createCategory = useMutation(api.categories.createCategory);
  const deleteCategory = useMutation(api.categories.deleteCategory);
  const createTag = useMutation(api.tags.createTag);
  const deleteTag = useMutation(api.tags.deleteTag);
  const softDeleteVideo = useMutation(api.videos.softDeleteVideo);
  const hardDeleteVideo = useMutation(api.videos.hardDeleteVideo);
  const restoreVideo = useMutation(api.videos.restoreVideo);
  const updateVideo = useMutation(api.videos.updateVideo);

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      await createCategory({ name: newCategoryName.trim() });
      setNewCategoryName("");
      toast.success("Category created successfully");
    } catch (error) {
      toast.error("Failed to create category");
    }
  };

  const handleDeleteCategory = async (categoryId: Id<"categories">) => {
    try {
      await deleteCategory({ categoryId });
      toast.success("Category deleted successfully");
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return;
    try {
      await createTag({ name: newTagName.trim() });
      setNewTagName("");
      toast.success("Tag created successfully");
    } catch (error) {
      toast.error("Failed to create tag");
    }
  };

  const handleDeleteTag = async (tagId: Id<"tags">) => {
    try {
      await deleteTag({ tagId });
      toast.success("Tag deleted successfully");
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const handleTagToggle = (tagId: Id<"tags">) => {
    setSelectedTags(prev => 
      prev.includes(tagId) 
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    );
  };

  const handleVideoUpload = async () => {
    if (!title.trim() || !description.trim() || !selectedCategory || !videoFile) {
      toast.error("Please fill in all fields and select a video file");
      return;
    }

    setIsUploading(true);
    try {
      // Generate upload URL for video
      const videoUploadUrl = await generateUploadUrl();
      
      // Upload video file to Convex storage
      const videoResult = await fetch(videoUploadUrl, {
        method: "POST",
        headers: { "Content-Type": videoFile.type },
        body: videoFile,
      });
      
      const { storageId: videoStorageId } = await videoResult.json();

      let thumbnailStorageId: Id<"_storage"> | undefined = undefined;
      if (thumbnailFile) {
        // Generate upload URL for thumbnail
        const thumbnailUploadUrl = await generateUploadUrl();
        
        // Upload thumbnail file to Convex storage
        const thumbnailResult = await fetch(thumbnailUploadUrl, {
          method: "POST",
          headers: { "Content-Type": thumbnailFile.type },
          body: thumbnailFile,
        });
        
        const { storageId } = await thumbnailResult.json();
        thumbnailStorageId = storageId;
      }

      // Create video record
      await uploadVideo({
        title: title.trim(),
        description: description.trim(),
        fileId: videoStorageId,
        thumbnailId: thumbnailStorageId,
        categoryId: selectedCategory as Id<"categories">,
        tags: selectedTags,
        duration: videoDuration,
      });

      // Reset form
      setTitle("");
      setDescription("");
      setSelectedCategory("");
      setSelectedTags([]);
      setVideoFile(null);
      setThumbnailFile(null);
      setVideoDuration(0);
      setUploadDialogOpen(false);
      
      toast.success("Video uploaded successfully!");
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload video");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSoftDeleteVideo = async () => {
    if (!selectedVideoId) return;
    if (!deleteReason) {
      toast.error("Please provide a reason for deletion.");
      return;
    }
    try {
      await softDeleteVideo({ videoId: selectedVideoId, reason: deleteReason });
      toast.success("Video has been marked for deletion.");
      setDeleteReason("");
      setDeleteDialogOpen(false);
    } catch (error) {
      toast.error((error as Error).message || "Failed to delete video.");
      console.error("Delete video error:", error);
      setDeleteDialogOpen(false);
    }
  };

  const handleHardDeleteVideo = async (videoId: Id<"videos">) => {
    try {
      await hardDeleteVideo({ videoId });
      toast.success("Video permanently deleted");
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const handleRestoreVideo = async (videoId: Id<"videos">) => {
    try {
      await restoreVideo({ videoId });
      toast.success("Video restored successfully");
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const handleUpdateVideo = async () => {
    if (!selectedVideoForUpdate) {
      toast.error("No video selected for update.");
      return;
    }
    if (!updateTitle.trim() || !updateDescription.trim() || !updateCategory) {
      toast.error("Please fill in all fields");
      return;
    }

    try {
      await updateVideo({
        videoId: selectedVideoForUpdate._id,
        title: updateTitle.trim(),
        description: updateDescription.trim(),
        categoryId: updateCategory as Id<"categories">,
        tags: updateTags,
      });

      setUpdateDialogOpen(false);
      setSelectedVideoForUpdate(null);
      setUpdateTitle("");
      setUpdateDescription("");
      setUpdateCategory("");
      setUpdateTags([]);
      
      toast.success("Video updated successfully!");
    } catch (error) {
      console.error("Update video error:", error);
    }
  };

  const handleRequestWithdrawal = async () => {
    if (withdrawalAmount <= 0) {
      toast.error("Please enter a positive withdrawal amount.");
      return;
    }
    if (!paymentInfo.trim()) {
      toast.error("Please provide your payment information.");
      return;
    }
    try {
      await requestWithdrawalMutation({
        credits: withdrawalAmount,
        paymentInfo: paymentInfo.trim(),
      });
      toast.success("Withdrawal request submitted successfully.");
      setWithdrawalAmount(0);
      setPaymentInfo("");
    } catch (error) {
      toast.error((error as Error).message || "Failed to submit withdrawal request.");
    }
  };

  const openUpdateDialog = (video: any) => {
    setSelectedVideoForUpdate(video);
    setUpdateTitle(video.title);
    setUpdateDescription(video.description);
    setUpdateCategory(video.categoryId);
    setUpdateTags(video.tags);
    setUpdateDialogOpen(true);
  };

  const userRole = user?.role;
  const isSuperAdmin = userRole === "superadmin";

  if (userRole !== "admin" && userRole !== "superadmin") {
    return (
      <Protected>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Video className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-2xl font-semibold mb-2">Access Denied</h2>
            <p className="text-muted-foreground">Only administrators can access this dashboard.</p>
          </div>
        </div>
      </Protected>
    );
  }

  return (
    <Protected>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="container mx-auto px-4 py-8"
      >
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {isSuperAdmin ? "Super Admin" : "Admin"} Dashboard
            </h1>
            <p className="text-muted-foreground">Manage your video content and view analytics</p>
          </div>
          <div className="flex gap-2">
            {isSuperAdmin && (
              <Link to="/super-admin">
                <Button variant="outline">
                  <Shield className="h-4 w-4 mr-2" />
                  Super Admin Panel
                </Button>
              </Link>
            )}
            <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  Upload Video
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg w-[90vw] rounded-md">
                <DialogHeader>
                  <DialogTitle>Upload New Video</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="title">Title</Label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Enter video title"
                    />
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Enter video description"
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label htmlFor="category">Category</Label>
                    <Select value={selectedCategory} onValueChange={(value) => setSelectedCategory(value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories?.map((category) => (
                          <SelectItem key={category._id} value={category._id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Tags</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {tags?.map((tag) => (
                        <Badge
                          key={tag._id}
                          variant={selectedTags.includes(tag._id) ? "default" : "outline"}
                          className="cursor-pointer"
                          onClick={() => handleTagToggle(tag._id)}
                        >
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="video">Video File</Label>
                    <Input
                      id="video"
                      type="file"
                      accept="video/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setVideoFile(file);
                        if (file) {
                          const video = document.createElement('video');
                          video.preload = 'metadata';
                          video.onloadedmetadata = () => {
                            setVideoDuration(Math.floor(video.duration));
                          };
                          video.src = URL.createObjectURL(file);
                        }
                      }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="thumbnail">Thumbnail Image</Label>
                    <Input
                      id="thumbnail"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
                    />
                  </div>
                  <Button
                    onClick={handleVideoUpload}
                    disabled={isUploading}
                    className="w-full"
                  >
                    {isUploading ? "Uploading..." : "Upload Video"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Tabs defaultValue="analytics" className="space-y-6">
          <TabsList>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="content">Content Management</TabsTrigger>
            <TabsTrigger value="credits">Credits & Withdrawals</TabsTrigger>
          </TabsList>

          <TabsContent value="analytics">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart2 className="h-5 w-5" />
                  Your Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                {adminAnalytics ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card>
                      <CardHeader>
                        <CardTitle>Total Videos</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-3xl font-bold">{adminAnalytics.totalVideos}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader>
                        <CardTitle>Total Views</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-3xl font-bold">{adminAnalytics.totalViews}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader>
                        <CardTitle>Total Likes</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-3xl font-bold">{adminAnalytics.totalLikes}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader>
                        <CardTitle>Your Credits</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-3xl font-bold">{adminAnalytics.credits}</p>
                      </CardContent>
                    </Card>
                  </div>
                ) : (
                  <p>Loading analytics...</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="content">
            <Tabs defaultValue="overview" className="space-y-6">
              <div className="overflow-x-auto pb-2">
                <TabsList>
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="videos">Videos</TabsTrigger>
                  {isSuperAdmin && (
                    <TabsTrigger value="deleted">Deleted Videos</TabsTrigger>
                  )}
                </TabsList>

                <TabsContent value="overview">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="space-y-8">
                      {/* Categories Management */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Plus className="h-5 w-5" />
                            Categories
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="flex gap-2">
                            <Input
                              value={newCategoryName}
                              onChange={(e) => setNewCategoryName(e.target.value)}
                              placeholder="Category name"
                            />
                            <Button onClick={handleCreateCategory} size="sm">
                              Add
                            </Button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {categories?.map((category) => (
                              <AlertDialog key={category._id}>
                                <Badge variant="outline" className="flex items-center gap-1 pr-1">
                                  {category.name}
                                  <AlertDialogTrigger asChild>
                                    <button className="rounded-full hover:bg-muted p-0.5 transition-colors">
                                      <X className="h-3 w-3" />
                                    </button>
                                  </AlertDialogTrigger>
                                </Badge>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This action cannot be undone. This will permanently delete the "{category.name}" category.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeleteCategory(category._id)}>
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      {/* Tags Management */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Plus className="h-5 w-5" />
                            Tags
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="flex gap-2">
                            <Input
                              value={newTagName}
                              onChange={(e) => setNewTagName(e.target.value)}
                              placeholder="Tag name"
                            />
                            <Button onClick={handleCreateTag} size="sm">
                              Add
                            </Button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {tags?.map((tag) => (
                              <AlertDialog key={tag._id}>
                                <Badge variant="outline" className="flex items-center gap-1 pr-1">
                                  {tag.name}
                                  <AlertDialogTrigger asChild>
                                    <button className="rounded-full hover:bg-muted p-0.5 transition-colors">
                                      <X className="h-3 w-3" />
                                    </button>
                                  </AlertDialogTrigger>
                                </Badge>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This action cannot be undone. This will permanently delete the "{tag.name}" tag.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeleteTag(tag._id)}>
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="space-y-8">
                      {/* Recent Videos */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Video className="h-5 w-5" />
                            Recent Videos
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {recentVideos?.slice(0, 5).map((video: any) => (
                              <div key={video._id} className="flex items-center gap-3">
                                <div className="w-16 h-12 bg-muted rounded flex-shrink-0">
                                  {video.thumbnailUrl && <img src={video.thumbnailUrl} alt={video.title} className="w-full h-full object-cover rounded" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium truncate">{video.title}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {video.views} views • {video.likes} likes
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      {/* Ad Placeholder */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Advertisement</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="bg-muted h-64 w-full flex items-center justify-center rounded-md">
                            <p className="text-muted-foreground">Ad Placeholder</p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="videos">
                  <Card>
                    <CardHeader>
                      <CardTitle>All Videos</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {recentVideos?.map((video: any) => (
                          <div key={video._id} className="flex flex-col sm:flex-row items-start sm:items-center sm:justify-between p-4 border rounded-lg gap-4">
                            <div className="flex items-center gap-4 w-full">
                              <div className="w-20 h-14 bg-muted rounded flex-shrink-0">
                                {video.thumbnailUrl && (
                                  <img 
                                    src={video.thumbnailUrl} 
                                    alt={video.title} 
                                    className="w-full h-full object-cover rounded" 
                                  />
                                )}
                              </div>
                              <div>
                                <h3 className="font-medium">{video.title}</h3>
                                <p className="text-sm text-muted-foreground">
                                  {video.views} views • {video.likes} likes
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openUpdateDialog(video)}
                              >
                                <Edit className="h-4 w-4 mr-2" />
                                Update
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => {
                                  setSelectedVideoId(video._id);
                                  setDeleteDialogOpen(true);
                                }}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {isSuperAdmin && (
                  <TabsContent value="deleted">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <AlertTriangle className="h-5 w-5" />
                          Deleted Videos
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {deletedVideos?.map((video) => (
                            <div key={video._id} className="flex flex-col sm:flex-row items-start sm:items-center sm:justify-between p-4 border rounded-lg bg-red-50 dark:bg-red-950/20 gap-4">
                              <div className="flex items-center gap-4 w-full">
                                <div className="w-20 h-14 bg-muted rounded flex-shrink-0">
                                  {video.thumbnailUrl && (
                                    <img 
                                      src={video.thumbnailUrl} 
                                      alt={video.title} 
                                      className="w-full h-full object-cover rounded opacity-50" 
                                    />
                                  )}
                                </div>
                                <div>
                                  <h3 className="font-medium">{video.title}</h3>
                                  <p className="text-sm text-muted-foreground">
                                    Deleted by: {video.deletedBy || 'Unknown'}
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    Reason: {video.deleteReason}
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    Date: {new Date(video.deletedAt!).toLocaleDateString()}
                                  </p>
                                </div>
                              </div>
                              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleRestoreVideo(video._id)}
                                >
                                  <RotateCcw className="h-4 w-4 mr-2" />
                                  Restore
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="destructive" size="sm">
                                      <Trash2 className="h-4 w-4 mr-2" />
                                      Permanent Delete
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Permanently Delete Video?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        This action cannot be undone. This will permanently delete the video "{video.title}" and all associated files.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => handleHardDeleteVideo(video._id)}>
                                        Permanently Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </div>
                          ))}
                          {deletedVideos?.length === 0 && (
                            <p className="text-center text-muted-foreground py-8">
                              No deleted videos found.
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                )}
              </div>
            </Tabs>
          </TabsContent>

          <TabsContent value="credits">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card>
                <CardHeader>
                  <CardTitle>Request Withdrawal</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Your Credits</Label>
                    <p className="text-2xl font-bold">{adminAnalytics?.credits ?? 0}</p>
                  </div>
                  <div>
                    <Label htmlFor="withdrawal-amount">Amount to Withdraw</Label>
                    <Input
                      id="withdrawal-amount"
                      type="number"
                      min="1"
                      max={adminAnalytics?.credits ?? 0}
                      value={withdrawalAmount || ""}
                      onChange={(e) => setWithdrawalAmount(parseInt(e.target.value) || 0)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="payment-info">Payment Information</Label>
                    <Textarea
                      id="payment-info"
                      placeholder="e.g., PayPal email, bank account details..."
                      value={paymentInfo}
                      onChange={(e) => setPaymentInfo(e.target.value)}
                    />
                  </div>
                  <Button onClick={handleRequestWithdrawal}>Submit Request</Button>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Withdrawal History</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Credits</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {adminWithdrawalHistory?.map((request) => (
                        <TableRow key={request._id}>
                          <TableCell>{new Date(request._creationTime).toLocaleDateString()}</TableCell>
                          <TableCell>{request.credits}</TableCell>
                          <TableCell>
                            <Badge variant={
                              request.status === 'completed' ? 'default' :
                              request.status === 'rejected' ? 'destructive' :
                              'outline'
                            }>{request.status}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Delete Video Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure you want to mark this video for deletion?</AlertDialogTitle>
              <AlertDialogDescription>
                This will move the video to the deleted videos list for superadmin review. Please provide a reason.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-4">
              <Label htmlFor="delete-reason" className="mb-2 block">Reason for deletion</Label>
              <Input
                id="delete-reason"
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="e.g. Copyright claim, content violation..."
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setDeleteReason("")}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleSoftDeleteVideo}>Continue</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Update Video Dialog */}
        <Dialog open={updateDialogOpen} onOpenChange={setUpdateDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Update Video</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="updateTitle">Title</Label>
                <Input
                  id="updateTitle"
                  value={updateTitle}
                  onChange={(e) => setUpdateTitle(e.target.value)}
                  placeholder="Enter video title"
                />
              </div>
              <div>
                <Label htmlFor="updateDescription">Description</Label>
                <Textarea
                  id="updateDescription"
                  value={updateDescription}
                  onChange={(e) => setUpdateDescription(e.target.value)}
                  placeholder="Enter video description"
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="updateCategory">Category</Label>
                <Select value={updateCategory} onValueChange={(value) => setUpdateCategory(value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((category) => (
                      <SelectItem key={category._id} value={category._id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Tags</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {tags?.map((tag) => (
                    <Badge
                      key={tag._id}
                      variant={updateTags.includes(tag._id) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => {
                        setUpdateTags(prev => 
                          prev.includes(tag._id) 
                            ? prev.filter(id => id !== tag._id)
                            : [...prev, tag._id]
                        );
                      }}
                    >
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setUpdateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleUpdateVideo}>
                  Update Video
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>
      <Footer />
    </Protected>
  );
}