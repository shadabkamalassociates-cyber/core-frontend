"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchBlogsPaginated,
  deleteBlog,
  fetchBlogCategories,
} from "@/store/slices/blogsSlice";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Eye, Calendar } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BlogCategoryForm } from "@/components/admin/BlogCategoryForm";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const BLOGS_FILTERS_STORAGE_KEY = "adminBlogsPageFilters";

const isValidSortBy = (
  value: unknown
): value is "created_at" | "published_at" | "views_count" | "reading_time" =>
  ["created_at", "published_at", "views_count", "reading_time"].includes(
    value as string
  );

export default function BlogsPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { blogs, categories, loading, pagination, filterOptions } = useAppSelector(
    (state) => state.blogs
  );
  const [page, setPage] = useState(1);
  const [isFiltersHydrated, setIsFiltersHydrated] = useState(false);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("blogs");
  const [selectedDomain, setSelectedDomain] = useState("all");
  const [selectedAuthor, setSelectedAuthor] = useState("all");
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [selectedFeatured, setSelectedFeatured] = useState("all");
  const [selectedPublished, setSelectedPublished] = useState("all");
  const [sortBy, setSortBy] = useState<
    "created_at" | "published_at" | "views_count" | "reading_time" | undefined
  >("created_at");
  const [sortOrder, setSortOrder] = useState<"ASC" | "DESC">("DESC");

  useEffect(() => {
    try {
      const rawFilters = sessionStorage.getItem(BLOGS_FILTERS_STORAGE_KEY);
      if (!rawFilters) return;

      const savedFilters = JSON.parse(rawFilters);

      setPage(
        typeof savedFilters.page === "number" && savedFilters.page > 0
          ? savedFilters.page
          : 1
      );
      setSelectedDomain(savedFilters.selectedDomain || "all");
      setSelectedAuthor(savedFilters.selectedAuthor || "all");
      setSelectedCategoryId(savedFilters.selectedCategoryId || "all");
      setSelectedFeatured(savedFilters.selectedFeatured || "all");
      setSelectedPublished(savedFilters.selectedPublished || "all");
      setSortBy(isValidSortBy(savedFilters.sortBy) ? savedFilters.sortBy : undefined);
      setSortOrder(savedFilters.sortOrder === "ASC" ? "ASC" : "DESC");
    } catch {
      sessionStorage.removeItem(BLOGS_FILTERS_STORAGE_KEY);
    } finally {
      setIsFiltersHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isFiltersHydrated) return;

    sessionStorage.setItem(
      BLOGS_FILTERS_STORAGE_KEY,
      JSON.stringify({
        page,
        selectedDomain,
        selectedAuthor,
        selectedCategoryId,
        selectedFeatured,
        selectedPublished,
        sortBy,
        sortOrder,
      })
    );
  }, [
    isFiltersHydrated,
    page,
    selectedDomain,
    selectedAuthor,
    selectedCategoryId,
    selectedFeatured,
    selectedPublished,
    sortBy,
    sortOrder,
  ]);

  const toggleSortField = (
    field: "created_at" | "published_at" | "views_count" | "reading_time"
  ) => {
    // Click cycle:
    // inactive -> DESC, DESC -> ASC, ASC -> inactive (fallback default sort)
    if (sortBy !== field) {
      setSortBy(field);
      setSortOrder("DESC");
      setPage(1);
      return;
    }
    if (sortOrder === "DESC") {
      setSortOrder("ASC");
      setPage(1);
      return;
    }
    setSortBy(undefined);
    setSortOrder("DESC");
    setPage(1);
  };

  const buildBlogQueryParams = () => ({
    page,
    limit: 10,
    domain: selectedDomain === "all" ? undefined : selectedDomain,
    author: selectedAuthor === "all" ? undefined : selectedAuthor,
    category_id: selectedCategoryId === "all" ? undefined : selectedCategoryId,
    is_featured:
      selectedFeatured === "all" ? undefined : selectedFeatured === "true",
    is_published:
      selectedPublished === "all" ? undefined : selectedPublished === "true",
    sort_by: sortBy,
    sort_order: sortBy ? sortOrder : undefined,
  });

  const domainOptions = useMemo(() => {
    if (filterOptions.domains.length > 0) return filterOptions.domains;
    const defaults = [
      "homestay",
      "real_estate",
      "legal_services",
      "kamalassociates.com",
      "kamaldocumentation.com",
      "kamallawfirm.com",
    ];
    const fromBlogs = blogs.flatMap((blog) => blog.domain || []);
    return Array.from(new Set([...defaults, ...fromBlogs])).sort();
  }, [filterOptions.domains, blogs]);

  const authorOptions = useMemo(() => {
    if (filterOptions.authors.length > 0) return filterOptions.authors;
    return Array.from(
      new Set(
        blogs
          .map((blog) => blog.author)
          .filter((author): author is string => Boolean(author && author.trim()))
      )
    ).sort();
  }, [filterOptions.authors, blogs]);

  useEffect(() => {
    if (!isFiltersHydrated) return;

    if (activeTab === "blogs") {
      dispatch(fetchBlogsPaginated(buildBlogQueryParams())).catch((error: any) => {
        toast.error(error.message || "Failed to fetch blogs");
      });
      dispatch(fetchBlogCategories());
    } else {
      dispatch(fetchBlogCategories()).catch((error: any) => {
        toast.error(error.message || "Failed to fetch categories");
      });
    }
  }, [
    dispatch,
    page,
    activeTab,
    selectedDomain,
    selectedAuthor,
    selectedCategoryId,
    selectedFeatured,
    selectedPublished,
    sortBy,
    sortOrder,
    isFiltersHydrated,
  ]);

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this blog?")) {
      try {
        await dispatch(deleteBlog(id));
        toast.success("Blog deleted successfully");
        dispatch(fetchBlogsPaginated(buildBlogQueryParams()));
      } catch (error: any) {
        toast.error(error.message || "Failed to delete blog");
      }
    }
  };

  const handleEdit = (blogId: string) => {
    router.push(`/admin/blogs/edit/${blogId}`);
  };

  const handleCreate = () => {
    router.push("/admin/blogs/create");
  };

  const handleCategoryEdit = (category: any) => {
    setEditingCategory(category);
    setIsCategoryDialogOpen(true);
  };

  const handleCategoryCreate = () => {
    setEditingCategory(null);
    setIsCategoryDialogOpen(true);
  };


  const handleCategoryDialogClose = () => {
    setIsCategoryDialogOpen(false);
    setEditingCategory(null);
    dispatch(fetchBlogCategories());
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Blogs</h1>
          <p className="text-muted-foreground">
            Manage all your blogs and categories from here
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="blogs">Blogs</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="blogs" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Add Blog
            </Button>
          </div>

          <div className="flex flex-nowrap items-center gap-3 overflow-x-auto pb-1">
            <Select
              value={selectedDomain}
              onValueChange={(value) => {
                setSelectedDomain(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[190px] shrink-0">
                <SelectValue placeholder="Filter by domain" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Domains</SelectItem>
                {domainOptions.map((domain) => (
                  <SelectItem key={domain} value={domain}>
                    {domain}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={selectedAuthor}
              onValueChange={(value) => {
                setSelectedAuthor(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[190px] shrink-0">
                <SelectValue placeholder="Filter by author" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Authors</SelectItem>
                {authorOptions.map((author) => (
                  <SelectItem key={author} value={author}>
                    {author}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={selectedCategoryId}
              onValueChange={(value) => {
                setSelectedCategoryId(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[190px] shrink-0">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={selectedFeatured}
              onValueChange={(value) => {
                setSelectedFeatured(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[170px] shrink-0">
                <SelectValue placeholder="Featured status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Featured</SelectItem>
                <SelectItem value="true">Featured</SelectItem>
                <SelectItem value="false">Not Featured</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={selectedPublished}
              onValueChange={(value) => {
                setSelectedPublished(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[170px] shrink-0">
                <SelectValue placeholder="Publish status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Published</SelectItem>
                <SelectItem value="true">Published</SelectItem>
                <SelectItem value="false">Draft</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              className="shrink-0"
              onClick={() => {
                setSelectedDomain("all");
                setSelectedAuthor("all");
                setSelectedCategoryId("all");
                setSelectedFeatured("all");
                setSelectedPublished("all");
                setSortBy(undefined);
                setSortOrder("DESC");
                setPage(1);
              }}
            >
              Reset Filters
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={sortBy === "created_at" ? "default" : "outline"}
              onClick={() => toggleSortField("created_at")}
            >
              Created At{" "}
              {sortBy === "created_at"
                ? sortOrder === "DESC"
                  ? "↓"
                  : "↑"
                : ""}
            </Button>
            <Button
              size="sm"
              variant={sortBy === "published_at" ? "default" : "outline"}
              onClick={() => toggleSortField("published_at")}
            >
              Published At{" "}
              {sortBy === "published_at"
                ? sortOrder === "DESC"
                  ? "↓"
                  : "↑"
                : ""}
            </Button>
            <Button
              size="sm"
              variant={sortBy === "views_count" ? "default" : "outline"}
              onClick={() => toggleSortField("views_count")}
            >
              Views{" "}
              {sortBy === "views_count"
                ? sortOrder === "DESC"
                  ? "↓"
                  : "↑"
                : ""}
            </Button>
            <Button
              size="sm"
              variant={sortBy === "reading_time" ? "default" : "outline"}
              onClick={() => toggleSortField("reading_time")}
            >
              Reading Time{" "}
              {sortBy === "reading_time"
                ? sortOrder === "DESC"
                  ? "↓"
                  : "↑"
                : ""}
            </Button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center min-h-[400px]">
              <p className="text-muted-foreground">Loading blogs...</p>
            </div>
          ) : blogs.length === 0 ? (
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="text-center space-y-4">
                <p className="text-muted-foreground">No blogs found</p>
                <Button onClick={handleCreate}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Your First Blog
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {blogs.map((blog) => (
                <Card key={blog.id} className="flex flex-col">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="line-clamp-2">{blog.title}</CardTitle>
                        <CardDescription className="mt-2 line-clamp-2">
                          {blog.excerpt || "No excerpt available"}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <div className="space-y-3">
                      {blog.featured_image && (
                        <div className="aspect-video w-full overflow-hidden rounded-md bg-muted">
                          <img
                            src={blog.featured_image}
                            alt={blog.title}
                            className="h-full w-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = "none";
                            }}
                          />
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <Badge
                          variant={blog.is_published ? "default" : "secondary"}
                        >
                          {blog.is_published ? "Published" : "Draft"}
                        </Badge>
                        {blog.is_featured && (
                          <Badge variant="outline">Featured</Badge>
                        )}
                        {blog.category && (
                          <Badge variant="secondary">
                            {blog.category.name}
                          </Badge>
                        )}
                      </div>
                      {blog.created_at && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          <span>
                            {new Date(blog.created_at).toLocaleDateString()}
                          </span>
                          {blog.views_count !== undefined && (
                            <>
                              <span>•</span>
                              <div className="flex items-center gap-1">
                                <Eye className="h-4 w-4" />
                                <span>{blog.views_count}</span>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-end gap-2 pt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(blog.id)}
                    >
                      <Pencil className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(blog.id)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-4">
              <div className="text-sm text-muted-foreground">
                Page {page} of {pagination.totalPages}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  disabled={page === pagination.totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <div className="flex justify-end">
            <Dialog
              open={isCategoryDialogOpen}
              onOpenChange={setIsCategoryDialogOpen}
            >
              <DialogTrigger asChild>
                <Button onClick={handleCategoryCreate}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Category
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingCategory
                      ? "Edit Category"
                      : "Create New Category"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingCategory
                      ? "Update the category details below"
                      : "Fill in the details to create a new category"}
                  </DialogDescription>
                </DialogHeader>
                <BlogCategoryForm
                  category={editingCategory}
                  onSuccess={handleCategoryDialogClose}
                />
              </DialogContent>
            </Dialog>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center">
                      No categories found
                    </TableCell>
                  </TableRow>
                ) : (
                  categories.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell className="font-medium">
                        {category.name}
                      </TableCell>
                      <TableCell>{category.slug || "N/A"}</TableCell>
                      <TableCell>
                        <Badge
                          variant={category.is_active ? "default" : "destructive"}
                        >
                          {category.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleCategoryEdit(category)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
