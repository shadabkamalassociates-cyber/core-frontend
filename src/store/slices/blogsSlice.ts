import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { blogsAPI, getApiErrorMessage } from "@/lib/api";

export interface Blog {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  featured_image?: string;
  content: string;
  views_count?: number;
  category_id?: string;
  category?: {
    id: string;
    name: string;
  };
  is_published?: boolean;
  is_featured?: boolean;
  published_at?: string;
  meta_title?: string;
  meta_description?: string;
  meta_tags?: string[]; // text[] array
  reading_time?: number;
  domain?: string[]; // text[] array
  author?: string;
  created_at?: string;
  updated_at?: string;
}

export interface BlogCategory {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface BlogFilters {
  page?: number;
  limit?: number;
  domain?: string;
  author?: string;
  category_id?: string;
  is_featured?: boolean;
  is_published?: boolean;
  sort_by?: "created_at" | "published_at" | "views_count" | "reading_time";
  sort_order?: "ASC" | "DESC";
}

interface BlogsState {
  blogs: Blog[];
  categories: BlogCategory[];
  currentBlog: Blog | null;
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filterOptions: {
    domains: string[];
    authors: string[];
  };
}

const initialState: BlogsState = {
  blogs: [],
  categories: [],
  currentBlog: null,
  loading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  },
  filterOptions: {
    domains: [],
    authors: [],
  },
};

export const fetchBlogs = createAsyncThunk(
  "blogs/fetchAll",
  async (params?: { id?: string; slug?: string }) => {
    const response = await blogsAPI.getAll(params);
    return response.data;
  }
);

export const fetchBlogsPaginated = createAsyncThunk(
  "blogs/fetchPaginated",
  async (params: BlogFilters) => {
    const response = await blogsAPI.getPaginated(params);
    return response.data;
  }
);

export const createBlog = createAsyncThunk(
  "blogs/create",
  async (data: FormData | Partial<Blog>) => {
    try {
      const response = await blogsAPI.create(data);
      return response.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, "Failed to create blog"));
    }
  }
);

export const updateBlog = createAsyncThunk(
  "blogs/update",
  async ({ id, data }: { id: string; data: FormData | Partial<Blog> }) => {
    try {
      const response = await blogsAPI.update(id, data);
      return response.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, "Failed to update blog"));
    }
  }
);

export const deleteBlog = createAsyncThunk(
  "blogs/delete",
  async (id: string) => {
    await blogsAPI.delete(id);
    return id;
  }
);

export const fetchBlogCategories = createAsyncThunk(
  "blogs/fetchCategories",
  async () => {
    const response = await blogsAPI.getCategories();
    return response.data;
  }
);

export const createBlogCategory = createAsyncThunk(
  "blogs/createCategory",
  async (data: Partial<BlogCategory>) => {
    const response = await blogsAPI.createCategory(data);
    return response.data;
  }
);

export const updateBlogCategory = createAsyncThunk(
  "blogs/updateCategory",
  async ({ id, data }: { id: string; data: Partial<BlogCategory> }) => {
    const response = await blogsAPI.updateCategory(id, data);
    return response.data;
  }
);

export const deleteBlogCategory = createAsyncThunk(
  "blogs/deleteCategory",
  async (id: string) => {
    await blogsAPI.deleteCategory(id);
    return id;
  }
);

const blogsSlice = createSlice({
  name: "blogs",
  initialState,
  reducers: {
    setCurrentBlog: (state, action) => {
      state.currentBlog = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBlogs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBlogs.fulfilled, (state, action) => {
        state.loading = false;
        const data = action.payload.data || action.payload;
        const blogsArray = Array.isArray(data) ? data : [data];
        state.blogs = blogsArray;
        // Set pagination.total for dashboard (backend /blogs/get doesn't return pagination)
        state.pagination.total = blogsArray.length;
        state.pagination.totalPages = Math.ceil(blogsArray.length / state.pagination.limit) || 1;
      })
      .addCase(fetchBlogs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch blogs";
      })
      .addCase(fetchBlogsPaginated.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBlogsPaginated.fulfilled, (state, action) => {
        state.loading = false;
        const payload = action.payload;
        const data = payload.data ?? payload;
        state.blogs = Array.isArray(data) ? data : (data?.blogs ?? []);
        const pag = payload.pagination;
        if (pag) {
          state.pagination = {
            page: pag.currentPage ?? pag.page ?? 1,
            limit: pag.limit ?? 10,
            total: pag.total ?? 0,
            totalPages: pag.totalPages ?? 0,
          };
        }
        if (payload.filters) {
          state.filterOptions = {
            domains: payload.filters.domains ?? [],
            authors: payload.filters.authors ?? [],
          };
        }
      })
      .addCase(fetchBlogsPaginated.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch blogs";
      })
      .addCase(createBlog.rejected, (state, action) => {
        state.error = action.error.message || "Failed to create blog";
      })
      .addCase(createBlog.fulfilled, (state, action) => {
        state.error = null;
        const newBlog = action.payload?.data ?? action.payload;
        if (newBlog) state.blogs.unshift(newBlog);
      })
      .addCase(updateBlog.rejected, (state, action) => {
        state.error = action.error.message || "Failed to update blog";
      })
      .addCase(updateBlog.fulfilled, (state, action) => {
        state.error = null;
        const updatedBlog = action.payload?.data ?? action.payload;
        if (!updatedBlog) return;
        const index = state.blogs.findIndex((b) => b.id === updatedBlog.id);
        if (index !== -1) state.blogs[index] = updatedBlog;
        if (state.currentBlog?.id === updatedBlog.id) state.currentBlog = updatedBlog;
      })
      .addCase(deleteBlog.fulfilled, (state, action) => {
        state.blogs = state.blogs.filter((b) => b.id !== action.payload);
      })
      .addCase(fetchBlogCategories.fulfilled, (state, action) => {
        state.categories = action.payload.data || action.payload;
      })
      .addCase(createBlogCategory.fulfilled, (state, action) => {
        const newCategory = action.payload.data || action.payload;
        state.categories.unshift(newCategory);
      })
      .addCase(updateBlogCategory.fulfilled, (state, action) => {
        const updatedCategory = action.payload.data || action.payload;
        const index = state.categories.findIndex(
          (c) => c.id === updatedCategory.id
        );
        if (index !== -1) {
          state.categories[index] = updatedCategory;
        }
      })
      .addCase(deleteBlogCategory.fulfilled, (state, action) => {
        state.categories = state.categories.filter(
          (c) => c.id !== action.payload
        );
      });
  },
});

export const { setCurrentBlog, clearError } = blogsSlice.actions;
export default blogsSlice.reducer;
