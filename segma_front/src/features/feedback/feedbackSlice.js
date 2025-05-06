import { createSlice } from '@reduxjs/toolkit';

const feedbackSlice = createSlice({
  name: 'feedback',
  initialState: {
    message: '',
    type: null, // 'success' | 'error' | 'info'
    visible: false,
  },
  reducers: {
    showFeedback: (state, action) => {
      state.message = action.payload.message;
      state.type = action.payload.type || 'info';
      state.visible = true;
    },
    hideFeedback: (state) => {
      state.visible = false;
      state.message = '';
      state.type = null;
    },
  },
});

export const { showFeedback, hideFeedback } = feedbackSlice.actions;

export default feedbackSlice.reducer;
