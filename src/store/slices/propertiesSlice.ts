import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { propertiesAPI } from "@/lib/api";

export interface Property {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  property_type?: string | null;
  listing_type?: string | null;
  status?: string | null;
  locality_id?: string | null;
  address?: string | null;
  locality?: { id: string; name: string }; // Created by JOIN, not a DB column
  locality_name?: string; // Created by JOIN
  latitude?: number | null;
  longitude?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  area_sqft?: number | null;
  floor_number?: number | null;
  total_floors?: number | null;
  property_age_years?: number | null;
  furnishing_status?: string | null;
  price?: number | string | null;
  rent_amount?: number | null;
  maintenance_charges?: number | null;
  security_deposit?: number | null;
  images?: string[] | null;
  featured_image?: string | null;
  amenities?: string[]; // text[] in database
  contact_name?: string | null;
  contact_phone?: string | null;
  contact_email?: string | null;
  landmark?: string | null;
  facing?: string | null;
  parking_available?: boolean;
  parking_count?: number | null;
  ownership_type?: string | null;
  rera_number?: string | null;
  available_from?: string | null; // date
  lease_duration_months?: number | null;
  is_featured?: boolean;
  is_active?: boolean;
  is_verified?: boolean;
  views?: number;
  views_count?: number;
  author_id?: string | null;
  verified_at?: string | null;
  verified_by?: string | null;
  enquiry_count?: number;
  last_enquiry_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface PropertiesState {
  properties: Property[];
  allProperties: Property[]; // Cached full list for client-side filtering
  currentProperty: Property | null;
  loading: boolean;
  error: string | null;
  filters: PropertyFilters; // Persisted in Redux - survives dialog close, remounts
  page: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const initialState: PropertiesState = {
  properties: [],
  allProperties: [],
  currentProperty: null,
  loading: false,
  error: null,
  filters: {},
  page: 1,
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  },
};

export const fetchProperties = createAsyncThunk(
  "properties/fetchAll",
  async () => {
    const response = await propertiesAPI.getAll();
    return response.data;
  }
);

export interface PropertyFilters {
  title?: string;
  property_type?: string;
  listing_type?: string;
  min_price?: number;
  max_price?: number;
  locality?: string;
  status?: "active" | "inactive";
  is_featured?: "yes" | "no";
}

export const fetchPropertiesPaginated = createAsyncThunk(
  "properties/fetchPaginated",
  async (
    params: {
      page?: number;
      limit?: number;
      filters?: PropertyFilters;
      [key: string]: any;
    },
    { rejectWithValue }
  ) => {
    const page = params.page || 1;
    const limit = params.limit || 10;
    const filters = params.filters || {};

    try {
      const response = await propertiesAPI.getPaginated(params);

      if (response.data?.success || response.data) {
        const rawData = Array.isArray(response.data?.data)
          ? response.data.data
          : Array.isArray(response.data)
            ? response.data
            : [];
        let allProperties = [...rawData];

        // Apply client-side filters
        const hasFilters = Object.keys(filters).some(
          (k) => filters[k as keyof PropertyFilters] != null && filters[k as keyof PropertyFilters] !== ""
        );
        if (hasFilters) {
          allProperties = allProperties.filter((p: Property) => {
            if (filters.title) {
              const title = (p.title || "").toLowerCase();
              if (!title.includes(filters.title!.toLowerCase())) return false;
            }
            if (filters.property_type && p.property_type !== filters.property_type) return false;
            if (filters.listing_type && p.listing_type !== filters.listing_type) return false;
            if (filters.min_price != null && (Number(p.price) || 0) < filters.min_price!) return false;
            if (filters.max_price != null && (Number(p.price) || 0) > filters.max_price!) return false;
            if (filters.locality) {
              const locName =
                (p.locality && typeof p.locality === "object" && "name" in p.locality
                  ? (p.locality as { name?: string }).name
                  : (p as any).locality_name || "") || "";
              if (!locName.toLowerCase().includes(filters.locality!.toLowerCase())) return false;
            }
            if (filters.status) {
              const isActive = p.is_active ?? true;
              if (filters.status === "active" && !isActive) return false;
              if (filters.status === "inactive" && isActive) return false;
            }
            if (filters.is_featured) {
              const isFeatured = p.is_featured ?? false;
              if (filters.is_featured === "yes" && !isFeatured) return false;
              if (filters.is_featured === "no" && isFeatured) return false;
            }
            return true;
          });
        }

        const totalFiltered = allProperties.length;
        const totalPages = Math.ceil(totalFiltered / limit) || 1;
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const paginatedProperties = allProperties.slice(startIndex, endIndex);

        return {
          success: true,
          data: paginatedProperties,
          allData: rawData,
          pagination: {
            currentPage: page,
            totalPages,
            total: totalFiltered,
            limit,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
          },
        };
      } else {
        return rejectWithValue(response.data?.message || "Failed to fetch properties");
      }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message || "Failed to fetch properties");
    }
  }
);

export const createProperty = createAsyncThunk(
  "properties/create",
  async (data: FormData | Partial<Property>) => {
    const response = await propertiesAPI.create(data);
    return response.data;
  }
);

export const updateProperty = createAsyncThunk(
  "properties/update",
  async (data: FormData | (Partial<Property> & { id: string }), { rejectWithValue }) => {
    try {
      const response = await propertiesAPI.update(data);

      if (response.data?.success) {
        return response.data;
      } else {
        const errorMsg = response.data?.message || "Failed to update property";
        return rejectWithValue(errorMsg);
      }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message || "Failed to update property");
    }
  }
);

export const deleteProperty = createAsyncThunk(
  "properties/delete",
  async (id: string) => {
    // Note: Backend doesn't have delete endpoint, so we'll handle this differently
    // For now, we'll just remove from state
    return id;
  }
);

function applyFiltersToProperties(properties: Property[], filters: PropertyFilters): Property[] {
  const hasFilters = Object.keys(filters).some(
    (k) => filters[k as keyof PropertyFilters] != null && filters[k as keyof PropertyFilters] !== ""
  );
  if (!hasFilters) return properties;
  return properties.filter((p: Property) => {
    if (filters.title) {
      const title = (p.title || "").toLowerCase();
      if (!title.includes(filters.title!.toLowerCase())) return false;
    }
    if (filters.property_type && p.property_type !== filters.property_type) return false;
    if (filters.listing_type && p.listing_type !== filters.listing_type) return false;
    if (filters.min_price != null && (Number(p.price) || 0) < filters.min_price!) return false;
    if (filters.max_price != null && (Number(p.price) || 0) > filters.max_price!) return false;
    if (filters.locality) {
      const locName =
        (p.locality && typeof p.locality === "object" && "name" in p.locality
          ? (p.locality as { name?: string }).name
          : (p as any).locality_name || "") || "";
      if (!locName.toLowerCase().includes(filters.locality!.toLowerCase())) return false;
    }
    if (filters.status) {
      const isActive = p.is_active ?? true;
      if (filters.status === "active" && !isActive) return false;
      if (filters.status === "inactive" && isActive) return false;
    }
    if (filters.is_featured) {
      const isFeatured = p.is_featured ?? false;
      if (filters.is_featured === "yes" && !isFeatured) return false;
      if (filters.is_featured === "no" && isFeatured) return false;
    }
    return true;
  });
}

const propertiesSlice = createSlice({
  name: "properties",
  initialState,
  reducers: {
    setCurrentProperty: (state, action: PayloadAction<Property | null>) => {
      state.currentProperty = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    setPropertyFilter: (state, action: PayloadAction<{ key: keyof PropertyFilters; value: string | number | undefined }>) => {
      const { key, value } = action.payload;
      if (value === undefined || value === "" || value === "all") {
        delete (state.filters as any)[key];
      } else {
        (state.filters as any)[key] = value;
      }
      state.page = 1;
    },
    setPropertyPage: (state, action: PayloadAction<number>) => {
      state.page = action.payload;
    },
    clearPropertyFilters: (state) => {
      state.filters = {};
      state.page = 1;
    },
    applyFiltersAndPaginate: (
      state,
      action: PayloadAction<{ filters?: PropertyFilters; page?: number; limit?: number }>
    ) => {
      const { filters = state.filters, page = state.page, limit = 10 } = action.payload;
      state.filters = filters;
      state.page = page;
      const filtered = applyFiltersToProperties(state.allProperties, filters);
      const totalPages = Math.ceil(filtered.length / limit) || 1;
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      state.properties = filtered.slice(startIndex, endIndex);
      state.pagination = {
        page,
        limit,
        total: filtered.length,
        totalPages,
      };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProperties.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProperties.fulfilled, (state, action) => {
        state.loading = false;
        state.properties = action.payload.data || action.payload;
      })
      .addCase(fetchProperties.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch properties";
      })
      .addCase(fetchPropertiesPaginated.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPropertiesPaginated.fulfilled, (state, action) => {
        state.loading = false;
        const payload = action.payload as any;
        if (payload.allData && Array.isArray(payload.allData)) {
          state.allProperties = payload.allData;
        }
        // Apply persisted filters and pagination - keeps user's filter state after refetch
        const limit = 10;
        const filters = state.filters;
        const page = state.page;
        const filtered = applyFiltersToProperties(state.allProperties, filters);
        const totalPages = Math.ceil(filtered.length / limit) || 1;
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        state.properties = filtered.slice(startIndex, endIndex);
        state.pagination = {
          page,
          limit,
          total: filtered.length,
          totalPages,
        };
      })
      .addCase(fetchPropertiesPaginated.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || action.error.message || "Failed to fetch properties";
      })
      .addCase(createProperty.fulfilled, (state, action) => {
        const newProperty = action.payload.data || action.payload;
        state.properties.unshift(newProperty);
      })
      .addCase(updateProperty.fulfilled, (state, action) => {
        const updatedProperty = action.payload.data || action.payload;

        if (updatedProperty.locality_id && !updatedProperty.locality) {
          updatedProperty.locality = {
            id: updatedProperty.locality_id,
            name: updatedProperty.locality_name || "",
          };
        }

        const index = state.properties.findIndex(
          (p) => p.id === updatedProperty.id
        );

        if (index !== -1) {
          state.properties[index] = updatedProperty as Property;
        }

        const allIndex = state.allProperties.findIndex(
          (p) => p.id === updatedProperty.id
        );
        if (allIndex !== -1) {
          state.allProperties[allIndex] = updatedProperty as Property;
        }

        if (state.currentProperty?.id === updatedProperty.id) {
          state.currentProperty = updatedProperty as Property;
        }
      })
      .addCase(updateProperty.rejected, (state, action) => {
        state.error = (action.payload as string) || action.error.message || "Failed to update property";
      });
  },
});

export const {
  setCurrentProperty,
  clearError,
  applyFiltersAndPaginate,
  setPropertyFilter,
  setPropertyPage,
  clearPropertyFilters,
} = propertiesSlice.actions;
export default propertiesSlice.reducer;
