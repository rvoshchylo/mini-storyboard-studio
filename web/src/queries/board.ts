import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BoardState, ShotPatch } from '../../../shared/types';
import { api } from '../api';

const BOARD_KEY = ['board'];
const POLL_MS = 1500;

export const useBoardQuery = () =>
  useQuery({
    queryKey: BOARD_KEY,
    queryFn: ({ signal }) => api.state(signal),
    refetchInterval: POLL_MS,
  });

function useBoardMutation<TVariables = void>(mutationFn: (variables: TVariables) => Promise<BoardState>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (board) => {
      // A poll already in flight may carry the state from before this action.
      await queryClient.cancelQueries({ queryKey: BOARD_KEY });
      queryClient.setQueryData(BOARD_KEY, board);
    },
  });
}

export const useCreateScene = () => useBoardMutation((text: string) => api.createScene(text));

export const useGenerateAll = () => useBoardMutation(() => api.generateAll());

export const useRetryFailed = () => useBoardMutation(() => api.retryFailed());

export const useGenerateShot = (shotId: string) => useBoardMutation(() => api.generate(shotId));

export const useEditShot = (shotId: string) =>
  useBoardMutation((patch: ShotPatch) => api.editShot(shotId, patch));

export const useApproveTake = (shotId: string) =>
  useBoardMutation((takeId: string) => api.approve(shotId, takeId));

export const useUnapproveShot = (shotId: string) => useBoardMutation(() => api.unapprove(shotId));
