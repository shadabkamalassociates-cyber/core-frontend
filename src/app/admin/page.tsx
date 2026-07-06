"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchPropertiesPaginated } from "@/store/slices/propertiesSlice";
import { fetchInquiriesPaginated } from "@/store/slices/inquiriesSlice";
import { fetchBlogs } from "@/store/slices/blogsSlice";
import { fetchLocalitiesPaginated } from "@/store/slices/localitiesSlice";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Home,
  MessageSquare,
  FileText,
  MapPin,
  Eye,
  TrendingUp,
  Clock3,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-IN").format(value);
}

function formatDate(date?: string): string {
  if (!date) return "N/A";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "N/A";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminDashboard() {
  const dispatch = useAppDispatch();
  const properties = useAppSelector((state) => state.properties);
  const inquiries = useAppSelector((state) => state.inquiries);
  const blogs = useAppSelector((state) => state.blogs);
  const localities = useAppSelector((state) => state.localities);

  useEffect(() => {
    dispatch(fetchPropertiesPaginated({ page: 1, limit: 1 }));
    dispatch(fetchInquiriesPaginated({ page: 1 }));
    // Use fetchBlogs (get all) for dashboard count - backend pagination doesn't return total
    dispatch(fetchBlogs());
    dispatch(fetchLocalitiesPaginated({ page: 1, limit: 1 }));
  }, [dispatch]);

  const allBlogs = blogs.blogs ?? [];
  const publishedBlogs = allBlogs.filter((blog) => blog.is_published).length;
  const draftBlogs = allBlogs.filter((blog) => !blog.is_published).length;
  const featuredBlogs = allBlogs.filter((blog) => blog.is_featured).length;
  const totalBlogViews = allBlogs.reduce(
    (sum, blog) => sum + (blog.views_count ?? 0),
    0
  );

  const topBlogsByViews = [...allBlogs]
    .sort((a, b) => (b.views_count ?? 0) - (a.views_count ?? 0))
    .slice(0, 5);

  const recentBlogs = [...allBlogs]
    .sort((a, b) => {
      const aTime = new Date(a.updated_at || a.created_at || 0).getTime();
      const bTime = new Date(b.updated_at || b.created_at || 0).getTime();
      return bTime - aTime;
    })
    .slice(0, 5);

  const recentInquiries = [...(inquiries.inquiries ?? [])]
    .sort((a, b) => {
      const aTime = new Date(a.created_at || 0).getTime();
      const bTime = new Date(b.created_at || 0).getTime();
      return bTime - aTime;
    })
    .slice(0, 5);

  const domainCounts = allBlogs.reduce<Record<string, number>>((acc, blog) => {
    (blog.domain ?? []).forEach((domain) => {
      acc[domain] = (acc[domain] ?? 0) + 1;
    });
    return acc;
  }, {});
  const topDomains = Object.entries(domainCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 6);

  const stats = [
    {
      title: "Total Properties",
      value: properties.pagination?.total ?? 0,
      icon: Home,
      color: "text-blue-600",
    },
    {
      title: "Total Inquiries",
      value: inquiries.pagination?.total ?? 0,
      icon: MessageSquare,
      color: "text-green-600",
    },
    {
      title: "Blogs",
      value: blogs.blogs?.length ?? blogs.pagination?.total ?? 0,
      icon: FileText,
      color: "text-purple-600",
    },
    {
      title: "Localities",
      value: localities.pagination?.total ?? 0,
      icon: MapPin,
      color: "text-orange-600",
    },
    {
      title: "Published Blogs",
      value: publishedBlogs,
      icon: TrendingUp,
      color: "text-emerald-600",
    },
    {
      title: "Draft Blogs",
      value: draftBlogs,
      icon: Clock3,
      color: "text-amber-600",
    },
    {
      title: "Blog Views",
      value: totalBlogViews,
      icon: Eye,
      color: "text-indigo-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome to the admin panel. Manage your content from here.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <Icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatNumber(stat.value)}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-600" />
              Top Blogs By Views
            </CardTitle>
            <Button asChild size="sm" variant="outline">
              <Link href="/admin/blogs">
                Open Blogs
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {topBlogsByViews.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No blog insights yet.
              </p>
            ) : (
              <div className="space-y-3">
                {topBlogsByViews.map((blog, index) => (
                  <div
                    key={blog.id}
                    className="flex items-center justify-between rounded-md border p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        #{index + 1} {blog.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Updated: {formatDate(blog.updated_at || blog.created_at)}
                      </p>
                    </div>
                    <Badge variant="secondary">
                      {formatNumber(blog.views_count ?? 0)} views
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Publishing Health</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-md border p-3">
              <span className="text-sm">Published</span>
              <Badge>{formatNumber(publishedBlogs)}</Badge>
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <span className="text-sm">Draft</span>
              <Badge variant="secondary">{formatNumber(draftBlogs)}</Badge>
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <span className="text-sm">Featured</span>
              <Badge variant="outline">{formatNumber(featuredBlogs)}</Badge>
            </div>
            <div className="pt-1 text-xs text-muted-foreground">
              Track publication readiness and content quality at a glance.
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Top Domains</CardTitle>
            <Button asChild size="sm" variant="ghost">
              <Link href="/admin/blogs">
                Filter Blogs
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {topDomains.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No domain-tagged blogs yet.
              </p>
            ) : (
              <div className="space-y-2">
                {topDomains.map(([domain, count]) => (
                  <div
                    key={domain}
                    className="flex items-center justify-between rounded-md border px-3 py-2"
                  >
                    <span className="text-sm">{domain}</span>
                    <Badge variant="secondary">{count}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Blogs</CardTitle>
            <Button asChild size="sm" variant="ghost">
              <Link href="/admin/blogs/create">
                Create
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentBlogs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent blog activity.</p>
            ) : (
              <div className="space-y-3">
                {recentBlogs.map((blog) => (
                  <div key={blog.id} className="rounded-md border p-3">
                    <p className="line-clamp-1 text-sm font-medium">{blog.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {blog.is_published ? "Published" : "Draft"} •{" "}
                      {formatDate(blog.updated_at || blog.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Inquiries</CardTitle>
            <Button asChild size="sm" variant="ghost">
              <Link href="/admin/inquiries">
                Open
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentInquiries.length === 0 ? (
              <p className="text-sm text-muted-foreground">No inquiry activity yet.</p>
            ) : (
              <div className="space-y-3">
                {recentInquiries.map((inquiry) => (
                  <div key={inquiry.id} className="rounded-md border p-3">
                    <p className="line-clamp-1 text-sm font-medium">
                      {inquiry.full_name || "Unknown"}
                    </p>
                    <p className="line-clamp-1 text-xs text-muted-foreground">
                      {inquiry.subject || "No subject"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(inquiry.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
