import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  isStreaming?: boolean;
  inferenceLog?: {
    latencyMs: number | null;
    promptTokens: number | null;
    completionTokens: number | null;
    totalTokens: number | null;
    tokensPerSecond: number | null;
    requestStatus: string;
    errorMessage: string | null;
  } | null;
}

interface ChatState {
  currentConversationId: string | null;
  messages: Message[];
  isStreaming: boolean;
  selectedProvider: string;
  selectedModel: string;
  abortController: AbortController | null;
}

const initialState: ChatState = {
  currentConversationId: null,
  messages: [],
  isStreaming: false,
  selectedProvider: 'gemini',
  selectedModel: '',
  abortController: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setConversationId(state, action: PayloadAction<string | null>) {
      state.currentConversationId = action.payload;
    },
    setMessages(state, action: PayloadAction<Message[]>) {
      state.messages = action.payload;
    },
    addMessage(state, action: PayloadAction<Message>) {
      state.messages.push(action.payload);
    },
    appendToLastMessage(state, action: PayloadAction<string>) {
      const lastMsg = state.messages[state.messages.length - 1];
      if (lastMsg && lastMsg.role === 'assistant') {
        lastMsg.content += action.payload;
      }
    },
    finishStreaming(state) {
      state.isStreaming = false;
      const lastMsg = state.messages[state.messages.length - 1];
      if (lastMsg) {
        lastMsg.isStreaming = false;
      }
    },
    setIsStreaming(state, action: PayloadAction<boolean>) {
      state.isStreaming = action.payload;
    },
    setProvider(state, action: PayloadAction<string>) {
      state.selectedProvider = action.payload;
      state.selectedModel = '';
    },
    setModel(state, action: PayloadAction<string>) {
      state.selectedModel = action.payload;
    },
    clearChat(state) {
      state.currentConversationId = null;
      state.messages = [];
      state.isStreaming = false;
    },
  },
});

export const {
  setConversationId,
  setMessages,
  addMessage,
  appendToLastMessage,
  finishStreaming,
  setIsStreaming,
  setProvider,
  setModel,
  clearChat,
} = chatSlice.actions;

export default chatSlice.reducer;
