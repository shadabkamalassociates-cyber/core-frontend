"use client";

import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { createBlog, updateBlog, fetchBlogCategories } from "@/store/slices/blogsSlice";
import { getApiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { TipTapEditor } from "./TipTapEditor";
import { Blog } from "@/store/slices/blogsSlice";

const blogSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().min(1, "Slug is required"),
  excerpt: z.string().optional(),
  featured_image: z.string().optional(),
  content: z.string().min(1, "Content is required"),
  category_id: z.string().optional(),
  is_published: z.boolean().optional(),
  is_featured: z.boolean().optional(),
  meta_title: z.string().optional(),
  meta_description: z.string().optional(),
  meta_tags: z.array(z.string()).optional(),
  domain: z.array(z.string()).optional(),
  author: z.string().optional(),
  published_at: z.string().optional(),
  reading_time: z.string().optional(),
});

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE_MB = 20;

const META_TITLE_MAX = 60;
const META_DESCRIPTION_MAX = 160;

const DOMAIN_OPTIONS = [
  { value: "real_estate", label: "Real Estate" },
  { value: "legal_services", label: "kamal_housing" },
  { value: "documentation_services", label: "Documentation Services" },
  { value: "homestay", label: "Homestay" },
  { value: "delhi_property_bazar", label: "Delhi Property Bazar" },
] as const;

const DOMAIN_VALUES = DOMAIN_OPTIONS.map((o) => o.value);

/** Only domain values that exist in DOMAIN_OPTIONS (clears any previous/stale values) */
function domainOnlySelected(domain: string[] | undefined | null): string[] {
  if (!domain || !Array.isArray(domain)) return [];
  return domain.filter((d): d is string => DOMAIN_VALUES.includes(d as (typeof DOMAIN_VALUES)[number]));
}

// Current backend update query passes these fields directly to PostgreSQL text[] columns.
// For multipart/form-data, send PostgreSQL array literal format instead of JSON.
function toPgTextArrayLiteral(values: string[] | undefined | null): string {
  if (!values || values.length === 0) return "{}";
  const escaped = values.map((value) =>
    `"${String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`
  );
  return `{${escaped.join(",")}}`;
}

function titleToSlug(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-_]/g, "");
}

function titleToMetaTitle(title: string): string {
  const t = title.trim();
  return t.length > META_TITLE_MAX ? t.slice(0, META_TITLE_MAX) : t;
}

function excerptToMetaDescription(excerpt: string): string {
  const e = excerpt.trim();
  return e.length > META_DESCRIPTION_MAX ? e.slice(0, META_DESCRIPTION_MAX) : e;
}

type BlogFormValues = z.infer<typeof blogSchema>;

interface BlogFormProps {
  blog?: Blog | null;
  onSuccess: () => void;
}

export function BlogForm({ blog, onSuccess }: BlogFormProps) {
  const dispatch = useAppDispatch();
  const { categories } = useAppSelector((state) => state.blogs);
  const [loading, setLoading] = useState(false);
  const [featuredImageFile, setFeaturedImageFile] = useState<File | null>(null);
  const [featuredImagePreview, setFeaturedImagePreview] = useState<string | null>(null);
  const lastResetBlogIdRef = useRef<string | null>(null);

  useEffect(() => {
    dispatch(fetchBlogCategories());
  }, [dispatch]);

  const form = useForm<BlogFormValues>({
    resolver: zodResolver(blogSchema),
    defaultValues: {
      title: blog?.title || "",
      slug: blog?.slug || "",
      excerpt: blog?.excerpt || "",
      featured_image: blog?.featured_image || "",
      content: blog?.content || "",
      category_id: blog?.category_id || "none",
      is_published: blog?.is_published ?? false,
      is_featured: blog?.is_featured ?? false,
      meta_title: blog?.meta_title || "",
      meta_description: blog?.meta_description || "",
      meta_tags: Array.isArray(blog?.meta_tags) ? blog.meta_tags : [],
      domain: domainOnlySelected(blog?.domain),
      author: blog?.author || "",
      published_at: blog?.published_at ? new Date(blog.published_at).toISOString().split('T')[0] : "",
      reading_time: blog?.reading_time?.toString() || "",
    },
  });

  // Reset form and file state only when we switch to a different blog (by id), not on every re-render.
  // Dependency array length must stay constant (React rule) – use 3 elements always.
  const blogId = blog?.id ?? null;
  useEffect(() => {
    if (!blogId || !blog) return;
    if (lastResetBlogIdRef.current === blogId) return;
    lastResetBlogIdRef.current = blogId;
    setFeaturedImageFile(null);
    setFeaturedImagePreview(null);
    form.reset({
      title: blog.title || "",
      slug: blog.slug || "",
      excerpt: blog.excerpt || "",
      featured_image: blog.featured_image || "",
      content: blog.content || "",
      category_id: blog.category_id || "none",
      is_published: blog.is_published ?? false,
      is_featured: blog.is_featured ?? false,
      meta_title: blog.meta_title || "",
      meta_description: blog.meta_description || "",
      meta_tags: Array.isArray(blog.meta_tags) ? blog.meta_tags : [],
      domain: domainOnlySelected(blog.domain),
      author: blog.author || "",
      published_at: blog.published_at ? new Date(blog.published_at).toISOString().split('T')[0] : "",
      reading_time: blog.reading_time?.toString() || "",
    });
  }, [blogId, blog, form]);

  const watchedTitle = form.watch("title");
  const watchedExcerpt = form.watch("excerpt");

  // Auto-generate slug and meta_title from title when they are empty
  useEffect(() => {
    if (watchedTitle == null || watchedTitle === "") return;
    const slug = form.getValues("slug");
    const meta_title = form.getValues("meta_title");
    const newSlug = titleToSlug(watchedTitle);
    const newMetaTitle = titleToMetaTitle(watchedTitle);
    if (newSlug && (!slug || slug === "")) form.setValue("slug", newSlug, { shouldValidate: false });
    if (newMetaTitle && (!meta_title || meta_title === "")) form.setValue("meta_title", newMetaTitle, { shouldValidate: false });
  }, [watchedTitle, form]);

  // Auto-generate meta_description from excerpt when it is empty
  useEffect(() => {
    if (watchedExcerpt == null) return;
    const meta_description = form.getValues("meta_description");
    const newMetaDesc = excerptToMetaDescription(watchedExcerpt);
    if (newMetaDesc && (!meta_description || meta_description === "")) form.setValue("meta_description", newMetaDesc, { shouldValidate: false });
  }, [watchedExcerpt, form]);

  const buildFormData = (data: BlogFormValues): FormData => {
    const formData = new FormData();
    formData.append("title", data.title);
    formData.append("slug", data.slug);
    if (data.excerpt) formData.append("excerpt", data.excerpt);
    formData.append("content", data.content);
    if (data.category_id && data.category_id !== "none") formData.append("category_id", data.category_id);
    formData.append("is_published", String(!!data.is_published));
    formData.append("is_featured", String(!!data.is_featured));
    if (data.meta_title) formData.append("meta_title", data.meta_title);
    if (data.meta_description) formData.append("meta_description", data.meta_description);
    if (data.author) formData.append("author", data.author);
    if (data.published_at) formData.append("published_at", data.published_at);
    if (data.reading_time) formData.append("reading_time", data.reading_time);
    const metaTags = Array.isArray(data.meta_tags) ? data.meta_tags : [];
    const domainList = Array.isArray(data.domain) ? data.domain : [];
    formData.append("meta_tags", toPgTextArrayLiteral(metaTags));
    formData.append("domain", toPgTextArrayLiteral(domainList));
    if (featuredImageFile) {
      formData.append("featured_image", featuredImageFile, featuredImageFile.name);
    } else {
      formData.append("featured_image", data.featured_image ?? "");
    }
    return formData;
  };

  const onSubmit = async (data: BlogFormValues) => {
    setLoading(true);
    try {
      const isUpdate = !!blog?.id;
      const hasFile = !!featuredImageFile;
      const useFormData = hasFile || isUpdate;
      const payload = useFormData
        ? buildFormData(data)
        : {
            ...data,
            category_id: data.category_id === "none" ? null : data.category_id || null,
            published_at: data.published_at || undefined,
            reading_time: data.reading_time ? parseInt(data.reading_time, 10) : undefined,
            meta_tags: data.meta_tags?.length ? data.meta_tags : undefined,
            domain: data.domain?.length ? data.domain : undefined,
          } as Record<string, unknown>;

      if (blog?.id) {
        await dispatch(updateBlog({ id: blog.id, data: payload })).unwrap();
        toast.success("Blog updated successfully");
      } else {
        await dispatch(createBlog(payload)).unwrap();
        toast.success("Blog created successfully");
      }
      onSuccess();
    } catch (error) {
      const message = getApiErrorMessage(error, "Failed to save blog. Please try again.");
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = form.handleSubmit((data) => onSubmit(data));

  return (
    <Form {...form}>
      <form
        onSubmit={(e) => handleFormSubmit(e)}
        className="space-y-6"
      >
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title *</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="slug"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Slug *</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="excerpt"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Excerpt</FormLabel>
              <FormControl>
                <Textarea {...field} rows={3} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="featured_image"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Featured Image</FormLabel>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2 items-center">
                  <Input
                    type="file"
                    accept={ACCEPTED_IMAGE_TYPES.join(",")}
                    className="max-w-xs"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
                          toast.error(`Image must be under ${MAX_IMAGE_MB}MB`);
                          return;
                        }
                        setFeaturedImageFile(file);
                        setFeaturedImagePreview(URL.createObjectURL(file));
                        field.onChange("");
                      }
                    }}
                  />
                  <span className="text-muted-foreground text-sm">or paste URL below</span>
                </div>
                <Input
                  {...field}
                  placeholder="https://... (optional if uploading file)"
                  onChange={(e) => {
                    field.onChange(e.target.value);
                    if (e.target.value) {
                      setFeaturedImageFile(null);
                      setFeaturedImagePreview(null);
                    }
                  }}
                />
                {(featuredImagePreview || field.value) && (
                  <div className="relative w-48 h-28 rounded border overflow-hidden bg-muted">
                    <img
                      src={featuredImagePreview || field.value}
                      alt="Featured preview"
                      className="object-cover w-full h-full"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="absolute top-1 right-1"
                      onClick={() => {
                        setFeaturedImageFile(null);
                        setFeaturedImagePreview(null);
                        field.onChange("");
                      }}
                    >
                      Clear
                    </Button>
                  </div>
                )}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="category_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={field.value}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="none">Uncategorized</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Content *</FormLabel>
              <FormControl>
                <TipTapEditor
                  content={field.value}
                  onChange={field.onChange}
                  placeholder="Write your blog content here..."
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="meta_title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Meta Title</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="meta_description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Meta Description</FormLabel>
                <FormControl>
                  <Textarea {...field} rows={2} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="author"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Author</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="reading_time"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Reading Time (minutes)</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="published_at"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Published At</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="meta_tags"
          render={({ field }) => {
            const [inputValue, setInputValue] = useState("");
            const tags = field.value || [];

            const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
              if ((e.key === "," || e.key === "Enter") && inputValue.trim()) {
                e.preventDefault();
                const trimmedValue = inputValue.trim();
                if (trimmedValue && !tags.includes(trimmedValue)) {
                  field.onChange([...tags, trimmedValue]);
                  setInputValue("");
                } else if (trimmedValue) {
                  setInputValue("");
                }
              } else if (e.key === "Backspace" && inputValue === "" && tags.length > 0) {
                field.onChange(tags.slice(0, -1));
              }
            };

            const removeTag = (tagToRemove: string) => {
              field.onChange(tags.filter((t) => t !== tagToRemove));
            };

            return (
              <FormItem>
                <FormLabel>Meta Tags</FormLabel>
                <FormControl>
                  <div className="border rounded-lg p-3 min-h-[80px] bg-background">
                    {tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-2">
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-secondary text-secondary-foreground rounded-md text-sm"
                          >
                            {tag}
                            <button
                              type="button"
                              onClick={() => removeTag(tag)}
                              className="ml-1 hover:text-destructive"
                              onMouseDown={(e) => e.preventDefault()}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <Input
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Type and press comma or enter to add tag"
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            );
          }}
        />

        <FormField
          control={form.control}
          name="domain"
          render={({ field }) => {
            const domains = field.value || [];

            const toggleDomain = (value: string) => {
              if (domains.includes(value)) {
                field.onChange(domains.filter((d) => d !== value));
              } else {
                field.onChange([...domains, value]);
              }
            };

            return (
              <FormItem>
                <FormLabel>Domain</FormLabel>
                <FormControl>
                  <div className="border rounded-lg p-3 bg-background">
                    <div className="flex flex-wrap gap-4">
                      {DOMAIN_OPTIONS.map((option) => (
                        <label
                          key={option.value}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={domains.includes(option.value)}
                            onChange={() => toggleDomain(option.value)}
                            className="h-4 w-4 rounded border-input"
                          />
                          <span className="text-sm">{option.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            );
          }}
        />

        <div className="flex gap-4">
          <FormField
            control={form.control}
            name="is_published"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                <FormControl>
                  <input
                    type="checkbox"
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                  />
                </FormControl>
                <FormLabel>Published</FormLabel>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="is_featured"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                <FormControl>
                  <input
                    type="checkbox"
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                  />
                </FormControl>
                <FormLabel>Featured</FormLabel>
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onSuccess}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Saving..." : blog ? "Update" : "Create"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
