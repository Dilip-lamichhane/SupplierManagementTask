import { useState, useCallback } from "react";
import { getSuppliers } from "../api/supplierApi";

/**
 * Owns suppliers list state: { suppliers, isLoading, error, refetch }
 * refetch is the same function reference used for initial load — retry is identical.
 */
export function useSuppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getSuppliers();
      setSuppliers(data);
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { suppliers, isLoading, error, refetch };
}
