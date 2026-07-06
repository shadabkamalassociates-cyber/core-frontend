import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { localitiesAPI } from "@/lib/api";

export interface Locality {
  id: string;
  name: string;
  slug?: string;
  state?: string;
  city_id?: string;
  description?: string;
  featured_image?: string;
  is_active?: boolean;
  properties_count?: number;
  meta_title?: string;
  meta_description?: string;
  created_at?: string;
  updated_at?: string;
}

interface LocalitiesState {
  localities: Locality[];
  currentLocality: Locality | null;
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const initialState: LocalitiesState = {
  localities: [],
  currentLocality: null,
  loading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  },
};

export const fetchLocalities = createAsyncThunk(
  "localities/fetchAll",
  async () => {
    const response = await localitiesAPI.getAll();
    return response.data;
  }
);

export const fetchLocalitiesPaginated = createAsyncThunk(
  "localities/fetchPaginated",
  async (params: { page?: number; limit?: number }) => {
    const response = await localitiesAPI.getPaginated(params);
    return response.data;
  }
);

export const createLocality = createAsyncThunk(
  "localities/create",
  async (data: Partial<Locality>, { rejectWithValue }) => {
    try {
      const response = await localitiesAPI.create(data);
      
      if (response.data.success) {
        return response.data;
      } else {
        const errorMsg = response.data.message || "Failed to create locality";
        return rejectWithValue(errorMsg);
      }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message || "Failed to create locality");
    }
  }
);

export const updateLocality = createAsyncThunk(
  "localities/update",
  async (data: Partial<Locality> & { id: string }, { rejectWithValue }) => {
    try {
      const response = await localitiesAPI.update(data);
      
      if (response.data.success) {
        return response.data;
      } else {
        const errorMsg = response.data.message || "Failed to update locality";
        return rejectWithValue(errorMsg);
      }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message || "Failed to update locality");
    }
  }
);

export const deleteLocality = createAsyncThunk(
  "localities/delete",
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await localitiesAPI.delete(id);
      
      if (response.data.success) {
        return id;
      } else {
        const errorMsg = response.data.message || "Failed to delete locality";
        return rejectWithValue(errorMsg);
      }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message || "Failed to delete locality");
    }
  }
);

const localitiesSlice = createSlice({
  name: "localities",
  initialState,
  reducers: {
    setCurrentLocality: (state, action) => {
      state.currentLocality = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLocalities.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLocalities.fulfilled, (state, action) => {
        state.loading = false;
        state.localities = action.payload.data || action.payload;
      })
      .addCase(fetchLocalities.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch localities";
      })
      .addCase(fetchLocalitiesPaginated.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLocalitiesPaginated.fulfilled, (state, action) => {
        state.loading = false;
        const payload = action.payload;
        const data = payload.data ?? payload;
        state.localities = Array.isArray(data) ? data : (data?.localities ?? []);
        const pag = payload.pagination;
        if (pag) {
          state.pagination = {
            page: pag.currentPage ?? pag.page ?? 1,
            limit: pag.limit ?? 10,
            total: pag.total ?? 0,
            totalPages: pag.totalPages ?? 0,
          };
        }
      })
      .addCase(fetchLocalitiesPaginated.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch localities";
      })
      .addCase(createLocality.fulfilled, (state, action) => {
        const newLocality = action.payload.data || action.payload;
        state.localities.unshift(newLocality);
      })
      .addCase(updateLocality.fulfilled, (state, action) => {
        const updatedLocality = action.payload.data || action.payload;
        const index = state.localities.findIndex(
          (l) => l.id === updatedLocality.id
        );
        if (index !== -1) {
          state.localities[index] = updatedLocality;
        }
      })
      .addCase(deleteLocality.fulfilled, (state, action) => {
        state.localities = state.localities.filter(
          (l) => l.id !== action.payload
        );
      });
  },
});

export const { setCurrentLocality, clearError } = localitiesSlice.actions;
export default localitiesSlice.reducer;
