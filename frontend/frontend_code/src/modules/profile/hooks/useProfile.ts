import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getProfile, updateProfile, changePassword } from "../api";
import type { UpdateProfileRequest, ChangePasswordRequest, UserProfile } from "../types";
import { useAuth } from "@/context/AuthContext";

export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: getProfile,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { updateUser } = useAuth();

  return useMutation({
    mutationFn: (request: UpdateProfileRequest) => updateProfile(request),

    // Optimistic Update: Update React Query Cache & AuthContext immediately
    onMutate: async (newProfileData: UpdateProfileRequest) => {
      // 1. Cancel any outgoing refetches so they don't overwrite optimistic update
      await queryClient.cancelQueries({ queryKey: ["profile"] });
      await queryClient.cancelQueries({ queryKey: ["me"] });

      // 2. Snapshot previous value
      const previousProfileResponse = queryClient.getQueryData<{ data: UserProfile }>(["profile"]);

      // 3. Optimistically update React Query cache
      if (previousProfileResponse?.data) {
        queryClient.setQueryData(["profile"], {
          ...previousProfileResponse,
          data: {
            ...previousProfileResponse.data,
            ...newProfileData,
          },
        });
      }

      // 4. Update AuthContext state & LocalStorage immediately
      updateUser(newProfileData);

      // Return context with snapshotted previous profile for rollback
      return { previousProfileResponse };
    },

    // If mutation fails, rollback to previous values
    onError: (_err, _newProfileData, context) => {
      if (context?.previousProfileResponse) {
        queryClient.setQueryData(["profile"], context.previousProfileResponse);
        if (context.previousProfileResponse.data) {
          updateUser(context.previousProfileResponse.data);
        }
      }
    },

    // Always refetch / settle after error or success to ensure server sync
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["user"] });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (request: ChangePasswordRequest) => changePassword(request),
  });
}
