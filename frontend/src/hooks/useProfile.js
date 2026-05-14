// ============================================================
// hooks/useProfile.js — PROFILE HOOK
// Fetches and manages profile state for the Profile page
// ============================================================

import { useState, useEffect, useCallback } from "react";
import { profileService } from "../services/profileService";

const useProfile = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await profileService.getMe();
      setUser(res.data);
    } catch {
      setError("Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return { user, setUser, loading, error, refetch: fetchProfile };
};

export default useProfile;
