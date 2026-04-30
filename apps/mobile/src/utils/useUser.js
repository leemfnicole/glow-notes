import { useState, useEffect } from "react";
import { useAuth } from "./auth/useAuth";

export default function useUser() {
  const { auth, isReady } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isReady) {
      setLoading(true);
      return;
    }

    if (auth?.user) {
      setData(auth.user);
      setLoading(false);
    } else {
      setData(null);
      setLoading(false);
    }
  }, [auth, isReady]);

  const refetch = async () => {
    // Auth data is managed by the auth system
    // This is mainly for API compatibility with web
  };

  return { data, loading, refetch };
}
