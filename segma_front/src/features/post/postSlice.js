import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getGalleryPosts } from "../../services/postApi";
import { logger } from "../../utils/loggingService";

export const fetchLastPosts = createAsyncThunk(
  "post/fetchLastPosts",
  async (_, thunkAPI) => {
    try {
      const response = await getGalleryPosts(1, 10);
      const postsData = response.data.data || response.data;
      return {
        posts: Array.isArray(postsData) ? postsData : [],
        hasMore: response.data.next_page_url ? true : false,
        currentPage: 1,
      };
    } catch (error) {
      logger.error("Failed to fetch posts", error.message);
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch posts"
      );
    }
  }
);

export const fetchMorePosts = createAsyncThunk(
  "post/fetchMorePosts",
  async (page, thunkAPI) => {
    try {
      const response = await getGalleryPosts(page, 10);
      const postsData = response.data.data || response.data;
      return {
        posts: Array.isArray(postsData) ? postsData : [],
        hasMore: response.data.next_page_url ? true : false,
        currentPage: page,
      };
    } catch (error) {
      logger.error("Failed to fetch more posts", error.message);
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch posts"
      );
    }
  }
);

const postSlice = createSlice({
  name: "post",
  initialState: {
    posts: [],
    loading: true,
    error: null,
    hasFetched: false,
    hasMore: false,
    currentPage: 1,
    isLoadingMore: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchLastPosts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLastPosts.fulfilled, (state, action) => {
        state.posts = action.payload.posts;
        state.loading = false;
        state.hasFetched = true;
        state.hasMore = action.payload.hasMore;
        state.currentPage = action.payload.currentPage;
      })
      .addCase(fetchLastPosts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      })
      .addCase(fetchMorePosts.pending, (state) => {
        state.isLoadingMore = true;
      })
      .addCase(fetchMorePosts.fulfilled, (state, action) => {
        state.posts = [...state.posts, ...action.payload.posts];
        state.isLoadingMore = false;
        state.hasMore = action.payload.hasMore;
        state.currentPage = action.payload.currentPage;
      })
      .addCase(fetchMorePosts.rejected, (state, action) => {
        state.isLoadingMore = false;
        state.error = action.payload || "Something went wrong";
      });
  },
});

export const {} = postSlice.actions;
export default postSlice.reducer;
