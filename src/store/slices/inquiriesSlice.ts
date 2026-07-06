import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { inquiriesAPI } from "@/lib/api";

export interface Inquiry {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  domain?: string;
  created_at?: string;
  updated_at?: string;
}

interface InquiriesState {
  inquiries: Inquiry[];
  currentInquiry: Inquiry | null;
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const initialState: InquiriesState = {
  inquiries: [],
  currentInquiry: null,
  loading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  },
};

export const fetchInquiries = createAsyncThunk(
  "inquiries/fetchAll",
  async () => {
    const response = await inquiriesAPI.getAll();
    return response.data;
  }
);

export const fetchInquiriesPaginated = createAsyncThunk(
  "inquiries/fetchPaginated",
  async (params: { page?: number; domain?: string }, { rejectWithValue }) => {
    try {
      const response = await inquiriesAPI.getPaginated(params);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message || "Failed to fetch inquiries");
    }
  }
);

export const deleteInquiry = createAsyncThunk(
  "inquiries/delete",
  async (id: string, { rejectWithValue }) => {
    try {
      await inquiriesAPI.delete(id);
      return id;
    } catch (error: any) {
      return rejectWithValue(
        error?.response?.data?.message || error?.message || "Failed to delete inquiry"
      );
    }
  }
);

const inquiriesSlice = createSlice({
  name: "inquiries",
  initialState,
  reducers: {
    setCurrentInquiry: (state, action) => {
      state.currentInquiry = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInquiries.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInquiries.fulfilled, (state, action) => {
        state.loading = false;
        state.inquiries = action.payload.data || action.payload;
      })
      .addCase(fetchInquiries.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch inquiries";
      })
      .addCase(fetchInquiriesPaginated.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInquiriesPaginated.fulfilled, (state, action) => {
        state.loading = false;
        const payload = action.payload;
        const data = payload.data ?? payload;
        state.inquiries = Array.isArray(data) ? data : (data?.inquiries ?? []);
        const pag = payload.pagination;
        if (pag) {
          state.pagination = {
            page: pag.currentPage ?? pag.page ?? 1,
            limit: pag.limit ?? 10,
            total: pag.total ?? pag.totalRows ?? 0,
            totalPages: pag.totalPages ?? 0,
          };
        }
      })
      .addCase(fetchInquiriesPaginated.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch inquiries";
      })
      .addCase(deleteInquiry.fulfilled, (state, action) => {
        state.inquiries = state.inquiries.filter(
          (i) => i.id !== action.payload
        );
      })
      .addCase(deleteInquiry.rejected, (state, action) => {
        state.error =
          (action.payload as string) ||
          action.error.message ||
          "Failed to delete inquiry";
      });
  },
});

export const { setCurrentInquiry, clearError } = inquiriesSlice.actions;
export default inquiriesSlice.reducer;
