import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearAuth } from "@/redux/slices/authSlice";
import { logoutWithSessionCleanup } from "@/service/webPushService";
import {
  selectUser, selectIsAuthenticated, selectIsLoading, selectAuthError,
} from "@/store/selectors/authSelectors";

export const useAuth = () => {
  const dispatch = useAppDispatch();

  const clearSession = useCallback(() => {
    dispatch(clearAuth());
  }, [dispatch]);

  const logout = useCallback(async () => {
    await logoutWithSessionCleanup();
    dispatch(clearAuth());
  }, [dispatch]);

  return {
    user: useAppSelector(selectUser),
    isAuthenticated: useAppSelector(selectIsAuthenticated),
    isLoading: useAppSelector(selectIsLoading),
    error: useAppSelector(selectAuthError),
    logout,
    clearSession,
  };
};
