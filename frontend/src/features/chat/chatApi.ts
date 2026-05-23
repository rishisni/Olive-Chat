import { apiSlice } from '../../store/api';

interface ProvidersConfig {
  available: string[];
  all: string[];
  models: Record<string, string[]>;
}

interface InferenceLogDetail {
  id: string;
  latencyMs: number | null;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  tokensPerSecond: number | null;
  timeToFirstTokenMs: number | null;
  requestStatus: string;
  errorMessage: string | null;
  requestPreview: string | null;
  responsePreview: string | null;
  startedAt: string;
  completedAt: string | null;
}

interface ConversationSummary {
  id: string;
  title: string | null;
  status: string;
  provider: string;
  model: string;
  messageCount: number;
  lastMessage: { content: string; role: string } | null;
  createdAt: string;
  updatedAt: string;
}

interface ConversationDetail {
  id: string;
  title: string | null;
  status: string;
  provider: string;
  model: string;
  messages: Array<{
    id: string;
    role: string;
    content: string;
    contentRedacted: string | null;
    sequenceNumber: number;
    isCancelled: boolean;
    createdAt: string;
    inferenceLog?: InferenceLogDetail | null;
  }>;
  createdAt: string;
  updatedAt: string;
}

interface PaginatedResponse<T> {
  success: boolean;
  data: {
    conversations: T[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  };
}

export const conversationApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getProviders: builder.query<ProvidersConfig, void>({
      query: () => '/config/providers',
      transformResponse: (res: any) => res.data,
    }),

    listConversations: builder.query<PaginatedResponse<ConversationSummary>['data'], { status?: string; page?: number }>({
      query: ({ status = 'all', page = 1 }) =>
        `/conversations?status=${status}&page=${page}&limit=20`,
      transformResponse: (res: any) => res.data,
      providesTags: ['Conversations'],
    }),

    getConversation: builder.query<ConversationDetail, string>({
      query: (id) => `/conversations/${id}`,
      transformResponse: (res: any) => res.data,
      providesTags: (_result, _err, id) => [{ type: 'Conversation', id }],
    }),

    cancelConversation: builder.mutation<{ status: string }, string>({
      query: (id) => ({ url: `/conversations/${id}/cancel`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => ['Conversations', { type: 'Conversation', id }],
    }),

    resumeConversation: builder.mutation<{ status: string }, string>({
      query: (id) => ({ url: `/conversations/${id}/resume`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => ['Conversations', { type: 'Conversation', id }],
    }),

    deleteConversation: builder.mutation<any, string>({
      query: (id) => ({ url: `/conversations/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Conversations'],
    }),
  }),
});

export const {
  useGetProvidersQuery,
  useListConversationsQuery,
  useGetConversationQuery,
  useCancelConversationMutation,
  useResumeConversationMutation,
  useDeleteConversationMutation,
} = conversationApi;

export type { ConversationDetail, InferenceLogDetail };
