import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthContext";
import { getServiceProvider } from "@/services/api/request";

// A business account with no service-provider profile sells products only.
// Their provider screens (listings, availability, payments) don't apply.
export function useIsProductVendor(): boolean {
  const { user } = useAuth();
  const isBusiness = user?.role === "businessOwner";
  const [isProductVendor, setIsProductVendor] = useState(false);

  useEffect(() => {
    if (!isBusiness) {
      setIsProductVendor(false);
      return;
    }
    let active = true;
    getServiceProvider()
      .then(() => active && setIsProductVendor(false))
      .catch((e: any) => {
        if (active) setIsProductVendor(e?.response?.status === 404);
      });
    return () => {
      active = false;
    };
  }, [isBusiness, user?.id]);

  return isProductVendor;
}
