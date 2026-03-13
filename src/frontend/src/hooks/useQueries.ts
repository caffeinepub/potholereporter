import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Severity, Status } from "../backend";
import type { ReportInput, ReportUpdate } from "../backend";
import { useActor } from "./useActor";

export function useGetAllReports() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["reports"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllReports();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetReport(reportId: string) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["report", reportId],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getReport(reportId);
    },
    enabled: !!actor && !isFetching && !!reportId,
  });
}

export function useGetCountBySeverity(severity: Severity) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["count-severity", severity],
    queryFn: async () => {
      if (!actor) return 0n;
      return actor.getCountBySeverity(severity);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetCountByStatus(status: Status) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["count-status", status],
    queryFn: async () => {
      if (!actor) return 0n;
      return actor.getCountByStatus(status);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useIsCallerAdmin() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["is-admin"],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isCallerAdmin();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateReport() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ReportInput) => {
      if (!actor) throw new Error("Not connected");
      return actor.createReport(input);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}

export function useUpdateReportStatus() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (update: ReportUpdate) => {
      if (!actor) throw new Error("Not connected");
      return actor.updateReportStatus(update);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}

export function useInitializeAccessControl() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (token: string) => {
      if (!actor) throw new Error("Not connected");
      return actor._initializeAccessControlWithSecret(token);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["is-admin"] });
    },
  });
}
