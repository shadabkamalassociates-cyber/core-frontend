"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchBlogs, setCurrentBlog } from "@/store/slices/blogsSlice";
import { BlogForm } from "@/components/admin/BlogForm";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export default function EditBlogPage() {
  const params = useParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { blogs, currentBlog, loading } = useAppSelector((state) => state.blogs);
  const blogId = params.id as string;

  useEffect(() => {
    // Find blog from existing blogs or fetch it
    const blog = blogs.find((b) => b.id === blogId);
    if (blog) {
      dispatch(setCurrentBlog(blog));
    } else {
      // Fetch all blogs to find the one we need
      dispatch(fetchBlogs({ id: blogId })).catch(() => {
        toast.error("Failed to load blog");
        router.push("/admin/blogs");
      });
    }
  }, [blogId, dispatch, router, blogs]);

  const handleSuccess = () => router.push("/admin/blogs");

  const blog = currentBlog || blogs.find((b) => b.id === blogId);

  if (loading && !blog) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-muted-foreground">Loading blog...</p>
        </div>
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <p className="text-muted-foreground">Blog not found</p>
          <Button onClick={() => router.push("/admin/blogs")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Blogs
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          onClick={() => router.push("/admin/blogs")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Edit Blog</h1>
          <p className="text-muted-foreground">
            Update blog details and content
          </p>
        </div>
      </div>

      <div className="max-w-5xl">
        <BlogForm blog={blog} onSuccess={handleSuccess} />
      </div>
    </div>
  );
}
