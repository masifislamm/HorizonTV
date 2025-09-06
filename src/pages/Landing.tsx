import { Header } from "@/components/layout/Header";
import { motion } from "framer-motion";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Link, useLocation } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Play, Video, Eye, ThumbsUp, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useState } from "react";
import { Id } from "@/convex/_generated/dataModel";
import { Footer } from "@/components/layout/Footer";

export default function Landing() {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const categoryParam = searchParams.get("category");
  const tagParam = searchParams.get("tag");
  const searchParam = searchParams.get("search");

  const videos = useQuery(api.videos.getVideosByRecent, {});
  const categories = useQuery(api.categories.getCategories);
  const tags = useQuery(api.tags.getTags);

  const [currentPage, setCurrentPage] = useState(1);
  const videosPerPage = 20;
  const [hoveredVideoId, setHoveredVideoId] = useState<Id<"videos"> | null>(null);

  const filteredVideos = videos?.filter((video: any) => {
    if (categoryParam && video.category._id !== categoryParam) return false;
    if (tagParam && !video.tagNames.some((tagName: string) => {
      const tag = tags?.find(t => t.name === tagName);
      return tag?._id === tagParam;
    })) return false;
    if (searchParam && !video.title.toLowerCase().includes(searchParam.toLowerCase())) return false;
    return true;
  });

  const totalPages = Math.ceil((filteredVideos?.length || 0) / videosPerPage);
  const paginatedVideos = filteredVideos?.slice(
    (currentPage - 1) * videosPerPage,
    currentPage * videosPerPage
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const formatDuration = (seconds: number | undefined) => {
    if (seconds === undefined || seconds === null) return "--:--";
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const getVideoUrl = (fileId: Id<"_storage">) => {
    return `${import.meta.env.VITE_CONVEX_URL}/api/storage/${fileId}`;
  };

  const isLoading = videos === undefined || categories === undefined || tags === undefined;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <motion.aside
            className="w-full lg:w-64"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="space-y-6">
              <div className="bg-secondary rounded-lg p-4">
                <h2 className="text-lg font-bold mb-4">Categories</h2>
                <div className="flex flex-col gap-1">
                  <Link to="/">
                    <Button
                      variant={!categoryParam && !tagParam && !searchParam ? "secondary" : "ghost"}
                      className="justify-start text-left h-auto py-1.5 w-full"
                    >
                      All
                    </Button>
                  </Link>
                  {categories?.map((category) => (
                    <Link to={`/?category=${category._id}`} key={category._id}>
                      <Button
                        variant={categoryParam === category._id ? "secondary" : "ghost"}
                        className="justify-start text-left h-auto py-1.5 w-full"
                      >
                        {category.name}
                      </Button>
                    </Link>
                  ))}
                </div>
              </div>
              {/* Ad Placeholder */}
              <div className="bg-secondary rounded-lg p-4">
                <div className="bg-muted h-64 w-full flex items-center justify-center rounded-md">
                  <p className="text-muted-foreground">Ad Placeholder</p>
                </div>
              </div>
            </div>
          </motion.aside>

          {/* Main Content */}
          <main className="flex-1">
            {(categoryParam || tagParam || searchParam) && (
              <div className="flex items-center gap-2 mb-4">
                <span className="font-semibold">Filtering by:</span>
                {categoryParam && <Badge variant="outline">{categories?.find(c => c._id === categoryParam)?.name}</Badge>}
                {tagParam && <Badge variant="outline">{tags?.find(t => t._id === tagParam)?.name}</Badge>}
                {searchParam && <Badge variant="outline">Search: "{searchParam}"</Badge>}
                <Link to="/">
                  <Button variant="ghost" size="icon" className="h-6 w-6">
                    <X className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            )}
            {/* Videos Grid */}
            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {Array.from({ length: 15 }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-md overflow-hidden bg-secondary animate-pulse"
                  >
                    <div className="aspect-[16/9] bg-muted" />
                    <div className="p-2">
                      <div className="h-4 bg-muted rounded mb-2" />
                      <div className="h-3 bg-muted rounded w-2/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : paginatedVideos && paginatedVideos.length === 0 ? (
              <motion.div
                className="text-center py-16"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
              >
                <Video className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-2xl font-semibold mb-2">No videos found</h2>
                <p className="text-muted-foreground">
                  Try adjusting your filters or check back later for new content!
                </p>
              </motion.div>
            ) : (
              <>
                <motion.div
                  className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
                  initial="hidden"
                  animate="visible"
                  variants={{
                    visible: {
                      transition: {
                        staggerChildren: 0.05,
                      },
                    },
                  }}
                >
                  {paginatedVideos?.map((video: any) => {
                    const videoContent = (
                      <motion.div
                        onMouseEnter={() => !video.isDeleted && setHoveredVideoId(video._id)}
                        onMouseLeave={() => !video.isDeleted && setHoveredVideoId(null)}
                        variants={{
                          hidden: { opacity: 0, y: 20 },
                          visible: { opacity: 1, y: 0 },
                        }}
                        className="rounded-md overflow-hidden group bg-secondary relative"
                      >
                        {video.isDeleted && (
                          <div className="absolute top-2 right-2 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded z-10">
                            DELETED
                          </div>
                        )}
                        <div className={`relative w-full aspect-[16/9] bg-muted overflow-hidden ${video.isDeleted ? 'opacity-50' : ''}`}>
                          {hoveredVideoId === video._id && video.fileId ? (
                             <video
                              key={video._id}
                              src={getVideoUrl(video.fileId)}
                              className="w-full h-full object-cover"
                              autoPlay
                              muted
                              loop
                              playsInline
                            />
                          ) : video.thumbnailUrl ? (
                            <img
                              src={video.thumbnailUrl}
                              alt={video.title}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Video className="h-10 w-10 text-muted-foreground" />
                            </div>
                          )}
                        </div>
                        <div className="p-2">
                          <h3 className="font-semibold text-sm line-clamp-2 h-10">
                            {video.title}
                          </h3>
                          <div className="flex items-center justify-between text-xs mt-1 text-muted-foreground">
                            <div className="flex items-center gap-1.5">
                              <Eye className="h-3.5 w-3.5" />
                              <span>{video.views}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <ThumbsUp className="h-3.5 w-3.5" />
                              <span>{video.likes}</span>
                            </div>
                            <div className="font-mono text-xs">{formatDuration(video.duration)}</div>
                          </div>
                        </div>
                      </motion.div>
                    );

                    return video.isDeleted ? (
                      <div key={video._id} className="cursor-not-allowed">
                        {videoContent}
                      </div>
                    ) : (
                      <Link to={`/watch/${video.slug}`} key={video._id}>
                        {videoContent}
                      </Link>
                    );
                  })}
                </motion.div>
                {totalPages > 1 && (
                  <div className="flex justify-center items-center mt-8 space-x-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        size="icon"
                        onClick={() => handlePageChange(page)}
                      >
                        {page}
                      </Button>
                    ))}
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </main>
      <Footer />
    </div>
  );
}