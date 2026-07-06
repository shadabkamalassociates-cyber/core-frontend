import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { authAPI, setAuthCookie, clearAuthCookie } from "@/lib/api";

/**
 * Auth: token is stored in a first-party cookie on the frontend domain so it persists on refresh.
 * API requests send it via Authorization header (backend accepts cookie or Bearer).
 */

export interface User {
  name?: string;
  uuid?: string;
  email?: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  loading: false,
  error: null,
};

export const login = createAsyncThunk(
  "auth/login",
  async (
    credentials: { email: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      const res = await authAPI.signIn(credentials);
      if (res.data?.success) return res.data;
      return rejectWithValue(
        (res.data as { message?: string })?.message || "Login failed"
      );
    } catch (e: any) {
      const msg =
        e.response?.data?.message || e.message || "Login failed";
      return rejectWithValue(msg);
    }
  }
);

export const checkAuth = createAsyncThunk(
  "auth/checkAuth",
  async (_, { rejectWithValue }) => {
    try {
      const res = await authAPI.checkAuth();
      if (res.data?.success && res.data?.user) {
        return res.data as { success: true; user: User };
      }
      return rejectWithValue("Not authenticated");
    } catch {
      return rejectWithValue("Not authenticated");
    }
  }
);

export const logoutUser = createAsyncThunk(
  "auth/logoutUser",
  async (_, { rejectWithValue }) => {
    try {
      await authAPI.logout();
      return true;
    } catch (error) {
      // Even if logout API fails, clear local state
      return true;
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.error = null;
      clearAuthCookie();
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.error = null;
        const token = (action.payload as { token?: string })?.token;
        if (token) setAuthCookie(token);
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.isAuthenticated = false;
        state.error = (action.payload as string) || "Login failed";
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.isAuthenticated = true;
      })
      .addCase(checkAuth.rejected, (state) => {
        state.user = null;
        state.isAuthenticated = false;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.error = null;
        clearAuthCookie();
      });
  },
});

export const { clearError, logout } = authSlice.actions;
export default authSlice.reducer;
