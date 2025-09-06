import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useAuth } from "@/hooks/use-auth";
import { motion } from "framer-motion";
import { Eye, Heart, Play, Video } from "lucide-react";
import { useQuery, useMutation } from "convex/react";
import { Badge } from "@/components/ui/badge";
import { useParams, Link } from "react-router";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { useEffect, useMemo, useRef } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export default function WatchVideo() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const lastIncrementedVideoId = useRef<Id<"videos"> | null>(null);

  const video = useQuery(api.videos.getVideoBySlug, slug ? { slug } : "skip");
  const suggestedVideos = useQuery(api.videos.getVideosByRecent, {});
  const tags = useQuery(api.tags.getTags);

  const incrementViews = useMutation(api.videos.incrementViews);
  const toggleLike = useMutation(api.videos.toggleLike);

  const tagsByName = useMemo(() => {
    if (!tags) return {};
    return Object.fromEntries(tags.map((tag) => [tag.name, tag._id]));
  }, [tags]);

  useEffect(() => {
    if (video && lastIncrementedVideoId.current !== video._id) {
      incrementViews({ videoId: video._id });
      lastIncrementedVideoId.current = video._id;
    }
  }, [video, incrementViews]);

  const handleLike = async () => {
    if (!user) {
      toast.error("Please sign in to like videos");
      return;
    }
    if (video) {
      await toggleLike({ videoId: video._id });
      toast.success(video?.isLiked ? "Video unliked" : "Video liked!");
    }
  };

  const getVideoUrl = (fileId: Id<"_storage">) => {
    return `${import.meta.env.VITE_CONVEX_URL}/api/storage/${fileId}`;
  };

  if (video === undefined) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-[500px] bg-muted rounded-lg mb-4" />
          <div className="h-8 bg-muted rounded w-3/4 mb-4" />
          <div className="h-4 bg-muted rounded w-1/2" />
        </div>
      </div>
    );
  }

  if (video === null) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h2 className="text-2xl font-semibold">Video not found</h2>
      </div>
    );
  }

  return (
    <>
    <Header />
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            {/* Ad Placeholder above video player */}
            <div className="mb-4">
                <div className="bg-muted h-16 w-full flex items-center justify-center rounded-md">
                    <p className="text-muted-foreground">Banner Ad Placeholder</p>
                </div>
            </div>
            <video
              className="w-full aspect-video rounded-lg bg-black"
              controls
              autoPlay
            >
              <source src={getVideoUrl(video.fileId)} type="video/mp4" />
              Your browser does not support the video tag.
            </video>
            <div className="mt-4">
              <h1 className="text-3xl font-bold tracking-tight">{video.title}</h1>
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Eye className="h-4 w-4" />
                    {video.views}
                  </div>
                  <button
                    onClick={handleLike}
                    className="flex items-center gap-1 hover:text-red-500 transition-colors"
                  >
                    <Heart className={`h-4 w-4 ${video.isLiked ? 'text-red-500 fill-current' : ''}`} />
                    {video.likes}
                  </button>
                </div>
                <Link to={`/?category=${video.category._id}`}>
                  <Badge className="cursor-pointer">{video.category.name}</Badge>
                </Link>
              </div>
              <p className="mt-4 text-muted-foreground">{video.description}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {video.tagNames.map((tagName: string) => {
                  const tagId = tagsByName[tagName];
                  if (!tagId) {
                    return (
                      <Badge key={tagName} variant="outline">
                        {tagName}
                      </Badge>
                    );
                  }
                  return (
                    <Link to={`/?tag=${tagId}`} key={tagName}>
                      <Badge variant="outline" className="cursor-pointer">
                        {tagName}
                      </Badge>
                    </Link>
                  );
                })}
              </div>
            </div>
            {/* Ad Placeholder under video player */}
            <div className="mt-8">
                <div className="bg-muted h-24 w-full flex items-center justify-center rounded-md">
                    <p className="text-muted-foreground">Ad Placeholder</p>
                </div>
            </div>
          </motion.div>
        </div>
        <div>
          <h2 className="text-2xl font-semibold mb-4">Suggested Videos</h2>
          <div className="space-y-4">
            {/* Ad Placeholder */}
            <Card>
              <CardContent className="p-0">
                <div className="bg-muted aspect-video w-full flex items-center justify-center rounded-md">
                  <p className="text-muted-foreground">Ad Placeholder</p>
                </div>
              </CardContent>
            </Card>

            {suggestedVideos?.filter((v: any) => v._id !== video._id).slice(0, 5).map((suggestedVideo: any) => (
              <Link to={`/watch/${suggestedVideo.slug}`} key={suggestedVideo._id}>
                <Card className="cursor-pointer hover:shadow-lg transition-shadow">
                  <CardContent className="p-0">
                    <div className="aspect-video relative overflow-hidden rounded-t-lg">
                      {suggestedVideo.thumbnailUrl ? (
                        <img src={suggestedVideo.thumbnailUrl} alt={suggestedVideo.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                      ) : (
                        <div className="w-full h-full bg-muted flex items-center justify-center">
                          <Video className="h-8 w-8 text-muted-foreground" />
                        </div>
                      )}
                       <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                        <Play className="h-12 w-12 text-white" />
                      </div>
                    </div>
                    <div className="p-3">
                      <h4 className="font-semibold truncate text-sm">{suggestedVideo.title}</h4>
                      <p className="text-sm text-muted-foreground">{suggestedVideo.category.name}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
    <Footer />
    </>
  );
}