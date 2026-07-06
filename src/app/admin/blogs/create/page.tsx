"use client";

import { useRouter } from "next/navigation";
import { BlogForm } from "@/components/admin/BlogForm";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function CreateBlogPage() {
  const router = useRouter();

  const handleSuccess = () => router.push("/admin/blogs");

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
          <h1 className="text-3xl font-bold">Create New Blog</h1>
          <p className="text-muted-foreground">
            Fill in the details to create a new blog post
          </p>
        </div>
      </div>

      <div className="max-w-5xl">
        <BlogForm blog={null} onSuccess={handleSuccess} />
      </div>
    </div>
  );
}
