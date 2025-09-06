import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import { motion } from "framer-motion";
import { PlaySquare, Search, X, Menu, ChevronDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link } from "react-router";
import { Id } from "@/convex/_generated/dataModel";

interface HeaderProps {
  onSearch?: (query: string) => void;
}

export function Header({ onSearch }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const categories = useQuery(api.categories.getCategories);
  const tags = useQuery(api.tags.getTags);

  const sortedCategories =
    categories?.slice().sort((a, b) => a.name.localeCompare(b.name)) || [];

  const sortedTags =
    tags?.slice().sort((a, b) => a.name.localeCompare(b.name)) || [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(searchQuery);
    }
    setSearchOpen(false);
  };

  const handleClearSearch = () => {
    setSearchOpen(false);
    setSearchQuery("");
    if (onSearch) {
      onSearch("");
    }
  }

  return (
    <motion.header
      className="w-full py-2 border-b border-border bg-secondary"
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="container mx-auto px-4 flex justify-between items-center">
        {searchOpen ? (
          <form onSubmit={handleSearchSubmit} className="w-full flex items-center gap-2">
            <Input
              placeholder="Search for videos..."
              className="bg-background"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />
            <Button variant="ghost" size="icon" type="button" onClick={handleClearSearch}>
              <X className="h-5 w-5" />
            </Button>
          </form>
        ) : (
          <>
            <Link to="/" className="flex items-center gap-2">
              <PlaySquare className="h-8 w-8 text-primary" />
              <h1 className="text-xl font-bold tracking-tight hidden sm:block">
                HorizonTV
              </h1>
            </Link>
            <div className="hidden md:flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => setSearchOpen(true)}>
                <Search className="h-5 w-5" />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="hidden md:inline-flex items-center">
                    Categories <ChevronDown className="h-4 w-4 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem asChild>
                    <Link to="/">All Categories</Link>
                  </DropdownMenuItem>
                  {sortedCategories.map((category) => (
                    <DropdownMenuItem key={category._id} asChild>
                      <Link to={`/?category=${category._id}`}>{category.name}</Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="hidden md:inline-flex items-center">
                    Tags <ChevronDown className="h-4 w-4 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem asChild>
                    <Link to="/">All Tags</Link>
                  </DropdownMenuItem>
                  {sortedTags.map((tag) => (
                    <DropdownMenuItem key={tag._id} asChild>
                      <Link to={`/?tag=${tag._id}`}>{tag.name}</Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className="md:hidden flex items-center">
              <Button variant="ghost" size="icon" onClick={() => setSearchOpen(true)}>
                <Search className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMenuOpen(!menuOpen)}
              >
                <Menu className="h-5 w-5" />
              </Button>
            </div>
          </>
        )}
      </div>
      {menuOpen && !searchOpen && (
        <motion.div
          className="md:hidden"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="container mx-auto px-4 pb-4 flex flex-col items-start gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start">
                  Categories
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem asChild>
                  <Link to="/">All Categories</Link>
                </DropdownMenuItem>
                {sortedCategories.map((category) => (
                  <DropdownMenuItem key={category._id} asChild>
                    <Link to={`/?category=${category._id}`}>{category.name}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start">
                  Tags
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem asChild>
                  <Link to="/">All Tags</Link>
                </DropdownMenuItem>
                {sortedTags.map((tag) => (
                  <DropdownMenuItem key={tag._id} asChild>
                    <Link to={`/?tag=${tag._id}`}>{tag.name}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </motion.div>
      )}
    </motion.header>
  );
}