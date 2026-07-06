import { configureStore } from "@reduxjs/toolkit";
import propertiesReducer from "./slices/propertiesSlice";
import localitiesReducer from "./slices/localitiesSlice";
import blogsReducer from "./slices/blogsSlice";
import inquiriesReducer from "./slices/inquiriesSlice";
import authReducer from "./slices/authSlice";

export const store = configureStore({
  reducer: {
    properties: propertiesReducer,
    localities: localitiesReducer,
    blogs: blogsReducer,
    inquiries: inquiriesReducer,
    auth: authReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
