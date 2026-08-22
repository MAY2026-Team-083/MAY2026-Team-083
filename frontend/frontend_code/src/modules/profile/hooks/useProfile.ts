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
  const { user, updateUser } = useAuth();

  return useMutation({
    mutationFn: (request: UpdateProfileRequest) => {
      if (!user?.userId) throw new Error("No authenticated user ID found.");
      return updateProfile(user.userId, request);
    },

    // Optimistic Update: Update React Query Cache & AuthContext immediately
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
          ward: context.previousProfileResponse.ward ?? undefined,
          city: context.previousProfileResponse.city ?? undefined,
          state: context.previousProfileResponse.state ?? undefined,
          latitude: context.previousProfileResponse.latitude ?? undefined,
          longitude: context.previousProfileResponse.longitude ?? undefined,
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

export function useChangePassword() {
  const { user } = useAuth();
  return useMutation({
    mutationFn: (request: ChangePasswordRequest) => {
      if (!user?.userId) throw new Error("No authenticated user ID found.");
      return changePassword(user.userId, request);
    },
  });
}
