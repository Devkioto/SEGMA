import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getMessages } from "../../services/messageApi";


export const fetchMessages = createAsyncThunk(
    "message/fetchMessages",
    async (auctionId, thunkAPI) => {
        try {
            const response = await getMessages(auctionId);
            const messages = response.data?.data ?? response.data;
            if (!Array.isArray(messages)) {
                throw new Error("The messages response was invalid.");
            }
            return {
                messages,
            };
        } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch cart"
      );
    }
    }
);

const messageSlice= createSlice({
    name: "message",
    initialState: {
        messages: [],
        loading: false,
        error: null,
    },
    reducers:{
        pushMessage: (state, action) => {
            if (!state.messages.some((message) => message.id === action.payload.id)) {
                state.messages.push(action.payload);
            }
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchMessages.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchMessages.fulfilled, (state, action) => {
                state.loading = false;
                state.messages = action.payload.messages;
            })
            .addCase(fetchMessages.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || "Failed to fetch messages";
            });
    },

})

export const { pushMessage } = messageSlice.actions;
export default messageSlice.reducer;