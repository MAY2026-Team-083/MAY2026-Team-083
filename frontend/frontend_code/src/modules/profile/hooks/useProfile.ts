import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getProfile,
  updateProfile,
  getMyStats,
  getMyActivity,
  submitFeedback,
  getMyPermissions,
} from "../api";
import type { UpdateProfileRequest, UserProfile, SystemFeedbackRequest } from "../types";
import { useAuth } from "@/context/AuthContext";

export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: getProfile,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { user, updateUser } = useAuth();

  return useMutation({
    mutationFn: (request: UpdateProfileRequest) => {
      if (!user?.userId) throw new Error("No authenticated user ID found.");
      return updateProfile(user.userId, request);
    },

    onMutate: async (newProfileData: UpdateProfileRequest) => {
      await queryClient.cancelQueries({ queryKey: ["profile"] });
      await queryClient.cancelQueries({ queryKey: ["me"] });

      const previousProfileResponse = queryClient.getQueryData<UserProfile>(["profile"]);

      if (previousProfileResponse) {
        queryClient.setQueryData(["profile"], {
          ...previousProfileResponse,
          ...newProfileData,
        });
      }

      updateUser(newProfileData);
      return { previousProfileResponse };
    },

    onError: (_err, _newProfileData, context) => {
      if (context?.previousProfileResponse) {
        queryClient.setQueryData(["profile"], context.previousProfileResponse);
        updateUser({
          fullName: context.previousProfileResponse.fullName ?? undefined,
          address: context.previousProfileResponse.address ?? undefined,
          phoneNumber: context.previousProfileResponse.phoneNumber ?? undefined,
        });
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["user"] });
    },
  });
}

export function useMyStats() {
  return useQuery({
    queryKey: ["my-stats"],
    queryFn: getMyStats,
    staleTime: 5000,
  });
}

export function useMyActivity() {
  return useQuery({
    queryKey: ["my-activity"],
    queryFn: getMyActivity,
    staleTime: 5000,
  });
}

export function useSubmitFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: SystemFeedbackRequest) => submitFeedback(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-activity"] });
    },
  });
}

export function useMyPermissions() {
  return useQuery({
    queryKey: ["my-permissions"],
    queryFn: getMyPermissions,
  });
}
