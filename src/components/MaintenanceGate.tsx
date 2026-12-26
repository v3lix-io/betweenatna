import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { maintenanceQueryKey, maintenanceRequest } from "@/lib/maintenance";
import Maintenance from "@/pages/Maintenance";

export default function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const client = useQueryClient();
  const { data, isPending, error } = useQuery({ queryKey: maintenanceQueryKey, queryFn: () => maintenanceRequest({ action: "status" }), refetchInterval: 3000, retry: 1 });
  useEffect(() => {
    const handle = () => {
      client.setQueryData(maintenanceQueryKey, { active: true, manual: false, automatic: true });
      void client.invalidateQueries({ queryKey: maintenanceQueryKey });
    };
    window.addEventListener("maintenance-required", handle);
    return () => window.removeEventListener("maintenance-required", handle);
  }, [client]);
  // Never lock the owner out of recovery.
  if (pathname === "/control" || pathname === "/maintenance") return children;
  if (isPending) return <main className="min-h-dvh flex items-center justify-center"><LoaderCircle className="animate-spin text-primary" aria-label="كنشوفو واش اللعبة واجدة" /></main>;
  if (data?.active || (!data && error)) return <Maintenance />;
  return children;
}