import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getGalleryPosts } from "../../services/postApi";

export const fetchLastPosts = createAsyncThunk(
  "post/fetchLastPosts",
  async (_, thunkAPI) => {
    try {
      const response = await getGalleryPosts();
      // Handle both paginated and non-paginated responses
      const postsData = response.data.data || response.data;
      return {
        posts: Array.isArray(postsData) ? postsData : [],
      };
    } catch (error) {
      console.error("Failed to fetch posts:", error);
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
      })
      .addCase(fetchLastPosts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      });
  },
});

export const {} = postSlice.actions;
export default postSlice.reducer;
