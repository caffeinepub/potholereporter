import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  LayoutDashboard,
  Loader2,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { Severity, Status } from "../backend";
import type { Report } from "../backend";
import { useGetAllReports, useUpdateReportStatus } from "../hooks/useQueries";

const ADMIN_USER_ID = "kenny123";
const ADMIN_PASSWORD = "kenny321";

const SEVERITY_STYLES: Record<Severity, string> = {
  [Severity.Critical]: "bg-red-100 text-red-700 border-red-200",
  [Severity.Major]: "bg-orange-100 text-orange-700 border-orange-200",
  [Severity.Minor]: "bg-lime-100 text-lime-700 border-lime-200",
};

const STATUS_STYLES: Record<Status, string> = {
  [Status.Pending]: "bg-blue-100 text-blue-700 border-blue-200",
  [Status.InProgress]: "bg-orange-100 text-orange-700 border-orange-200",
  [Status.Resolved]: "bg-green-100 text-green-700 border-green-200",
};

const STATUS_LABELS: Record<Status, string> = {
  [Status.Pending]: "Pending",
  [Status.InProgress]: "In Progress",
  [Status.Resolved]: "Resolved",
};

function formatDate(ts: bigint): string {
  return new Date(Number(ts / 1_000_000n)).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function StatsCard({
  title,
  value,
  icon: Icon,
  color,
  loading,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  color: string;
  loading?: boolean;
}) {
  return (
    <Card className="shadow-card">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
              {title}
            </p>
            {loading ? (
              <Skeleton className="h-7 w-12 mt-1" />
            ) : (
              <p className="font-display text-2xl font-bold text-foreground mt-0.5">
                {value}
              </p>
            )}
          </div>
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}
          >
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ReportDetailDialog({
  report,
  open,
  onClose,
  onStatusUpdate,
}: {
  report: Report | null;
  open: boolean;
  onClose: () => void;
  onStatusUpdate: (id: string, status: Status) => void;
}) {
  const [newStatus, setNewStatus] = useState<Status | "">("");
  const updateStatus = useUpdateReportStatus();

  if (!report) return null;

  const handleSave = async () => {
    if (!newStatus) return;
    try {
      await updateStatus.mutateAsync({
        id: report.id,
        status: newStatus as Status,
      });
      onStatusUpdate(report.id, newStatus as Status);
      toast.success("Status updated successfully");
      onClose();
    } catch {
      toast.error("Failed to update status");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className="max-w-lg max-h-[90vh] overflow-y-auto"
        data-ocid="admin.detail.dialog"
      >
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            Report #{report.id.slice(0, 8)}
            <Badge
              className={`border text-xs ${SEVERITY_STYLES[report.severity]}`}
            >
              {report.severity}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Photo */}
          {report.imageBlob && (
            <div className="rounded-xl overflow-hidden aspect-video bg-muted">
              <img
                src={report.imageBlob.getDirectURL()}
                alt="Road damage"
                className="w-full h-full object-cover"
              />
            </div>
          )}
          {!report.imageBlob && (
            <div className="rounded-xl bg-muted aspect-video flex items-center justify-center">
              <p className="text-muted-foreground text-sm">
                No photo available
              </p>
            </div>
          )}

          {/* Details */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                <Calendar className="w-3 h-3" /> Date
              </p>
              <p className="font-medium">{formatDate(report.timestamp)}</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                <AlertTriangle className="w-3 h-3" /> Severity
              </p>
              <p className="font-medium">{report.severity}</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                <MapPin className="w-3 h-3" /> GPS
              </p>
              <p className="font-medium text-xs">
                {report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                <User className="w-3 h-3" /> Reporter
              </p>
              <p className="font-medium">
                {report.reporterName || "Anonymous"}
              </p>
            </div>
          </div>

          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">
              Location Description
            </p>
            <p className="text-sm font-medium">{report.locationDescription}</p>
          </div>

          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">AI Confidence</p>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 bg-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full"
                  style={{ width: `${Number(report.confidence)}%` }}
                />
              </div>
              <span className="text-sm font-bold">
                {Number(report.confidence)}%
              </span>
            </div>
          </div>

          {/* Status update */}
          <div className="border-t pt-4">
            <p className="text-sm font-semibold mb-3">Update Status</p>
            <div className="flex gap-2">
              <Select
                value={newStatus}
                onValueChange={(v) => setNewStatus(v as Status)}
              >
                <SelectTrigger data-ocid="admin.status.select.1">
                  <SelectValue
                    placeholder={`Current: ${STATUS_LABELS[report.status]}`}
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={Status.Pending}>Pending</SelectItem>
                  <SelectItem value={Status.InProgress}>In Progress</SelectItem>
                  <SelectItem value={Status.Resolved}>Resolved</SelectItem>
                </SelectContent>
              </Select>
              <Button
                onClick={handleSave}
                disabled={!newStatus || updateStatus.isPending}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
                data-ocid="admin.status.save_button"
              >
                {updateStatus.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Save"
                )}
              </Button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-1 hover:bg-muted transition-colors"
          data-ocid="admin.detail.close_button"
        >
          <X className="w-4 h-4" />
        </button>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const {
    data: reports = [],
    isLoading: reportsLoading,
    isError: reportsError,
    refetch,
  } = useGetAllReports();

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    // Small delay for UX
    await new Promise((r) => setTimeout(r, 400));
    if (userId === ADMIN_USER_ID && password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
    } else {
      toast.error("Invalid credentials");
    }
    setIsLoggingIn(false);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserId("");
    setPassword("");
  };

  // Derive stats
  const totalReports = reports.length;
  const pendingCount = reports.filter(
    (r) => r.status === Status.Pending,
  ).length;
  const inProgressCount = reports.filter(
    (r) => r.status === Status.InProgress,
  ).length;
  const resolvedCount = reports.filter(
    (r) => r.status === Status.Resolved,
  ).length;
  const criticalCount = reports.filter(
    (r) => r.severity === Severity.Critical,
  ).length;
  const majorCount = reports.filter(
    (r) => r.severity === Severity.Major,
  ).length;
  const minorCount = reports.filter(
    (r) => r.severity === Severity.Minor,
  ).length;

  // Filtered reports
  const filteredReports = reports.filter((r) => {
    const statusOk =
      statusFilter === "all"
        ? true
        : statusFilter === "pending"
          ? r.status === Status.Pending
          : statusFilter === "inprogress"
            ? r.status === Status.InProgress
            : r.status === Status.Resolved;
    const sevOk =
      severityFilter === "all"
        ? true
        : severityFilter === "critical"
          ? r.severity === Severity.Critical
          : severityFilter === "major"
            ? r.severity === Severity.Major
            : r.severity === Severity.Minor;
    return statusOk && sevOk;
  });

  // Not logged in — show login form
  if (!isAuthenticated) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-16">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="w-full max-w-sm"
        >
          <Card className="shadow-elevated border-border">
            <CardHeader className="pb-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                <ShieldCheck className="w-7 h-7 text-primary" />
              </div>
              <CardTitle className="font-display text-xl font-bold">
                Admin Dashboard
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Sign in to manage all pothole reports from your region.
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="admin-userid"
                    className="text-sm font-medium flex items-center gap-1.5"
                  >
                    <User className="w-3.5 h-3.5" />
                    User ID
                  </Label>
                  <Input
                    id="admin-userid"
                    type="text"
                    placeholder="Enter your user ID"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    disabled={isLoggingIn}
                    className="h-11"
                    autoComplete="username"
                    data-ocid="admin.userid.input"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="admin-password"
                    className="text-sm font-medium flex items-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Password
                  </Label>
                  <Input
                    id="admin-password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoggingIn}
                    className="h-11"
                    autoComplete="current-password"
                    data-ocid="admin.password.input"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={!userId.trim() || !password.trim() || isLoggingIn}
                  className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                  data-ocid="admin.login_button"
                >
                  {isLoggingIn ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4 mr-2" />
                      Sign In
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      {/* Header */}
      <motion.div
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex items-center justify-between mb-6 flex-wrap gap-3"
      >
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Authority Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Pothole reports from your region
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={reportsLoading}
          >
            <RefreshCw
              className={`w-4 h-4 mr-1.5 ${reportsLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            Sign Out
          </Button>
        </div>
      </motion.div>

      {/* Stats row */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6"
      >
        <StatsCard
          title="Total"
          value={totalReports}
          icon={LayoutDashboard}
          color="bg-foreground/8 text-foreground"
          loading={reportsLoading}
        />
        <StatsCard
          title="Pending"
          value={pendingCount}
          icon={Clock}
          color="bg-blue-100 text-blue-600"
          loading={reportsLoading}
        />
        <StatsCard
          title="In Progress"
          value={inProgressCount}
          icon={AlertTriangle}
          color="bg-orange-100 text-orange-600"
          loading={reportsLoading}
        />
        <StatsCard
          title="Resolved"
          value={resolvedCount}
          icon={CheckCircle2}
          color="bg-green-100 text-green-600"
          loading={reportsLoading}
        />
      </motion.div>

      {/* Severity summary */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="flex gap-3 flex-wrap mb-6"
      >
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
          <span className="text-sm font-semibold text-red-700">
            Critical: {criticalCount}
          </span>
        </div>
        <div className="flex items-center gap-2 bg-orange-50 border border-orange-200 rounded-lg px-3 py-2">
          <div className="w-2.5 h-2.5 rounded-full bg-orange-500" />
          <span className="text-sm font-semibold text-orange-700">
            Major: {majorCount}
          </span>
        </div>
        <div className="flex items-center gap-2 bg-lime-50 border border-lime-200 rounded-lg px-3 py-2">
          <div className="w-2.5 h-2.5 rounded-full bg-lime-500" />
          <span className="text-sm font-semibold text-lime-700">
            Minor: {minorCount}
          </span>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="flex flex-col sm:flex-row gap-3 mb-4"
      >
        <Tabs
          value={statusFilter}
          onValueChange={setStatusFilter}
          className="w-full sm:w-auto"
        >
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="all" data-ocid="admin.filter.tab">
              All
            </TabsTrigger>
            <TabsTrigger value="pending" data-ocid="admin.filter.tab">
              Pending
            </TabsTrigger>
            <TabsTrigger value="inprogress" data-ocid="admin.filter.tab">
              In Progress
            </TabsTrigger>
            <TabsTrigger value="resolved" data-ocid="admin.filter.tab">
              Resolved
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Tabs
          value={severityFilter}
          onValueChange={setSeverityFilter}
          className="w-full sm:w-auto"
        >
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="all" data-ocid="admin.severity_filter.tab">
              <Filter className="w-3 h-3 mr-1" />
              All
            </TabsTrigger>
            <TabsTrigger value="critical" data-ocid="admin.severity_filter.tab">
              Critical
            </TabsTrigger>
            <TabsTrigger value="major" data-ocid="admin.severity_filter.tab">
              Major
            </TabsTrigger>
            <TabsTrigger value="minor" data-ocid="admin.severity_filter.tab">
              Minor
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </motion.div>

      {/* Reports list */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25 }}
        data-ocid="admin.reports.table"
      >
        {reportsLoading ? (
          <div className="space-y-3" data-ocid="admin.loading_state">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-card border border-border rounded-xl p-4"
              >
                <Skeleton className="h-4 w-32 mb-2" />
                <Skeleton className="h-3 w-64 mb-3" />
                <div className="flex gap-2">
                  <Skeleton className="h-6 w-16 rounded-full" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : reportsError ? (
          <div
            className="text-center py-16 bg-card border border-red-200 rounded-2xl"
            data-ocid="admin.reports.error_state"
          >
            <AlertTriangle className="w-10 h-10 text-red-400 mx-auto mb-3" />
            <p className="font-display text-lg font-semibold text-foreground">
              Failed to load reports
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              There was a problem connecting to the server. Try refreshing.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="mt-4"
            >
              <RefreshCw className="w-4 h-4 mr-1.5" /> Try Again
            </Button>
          </div>
        ) : filteredReports.length === 0 ? (
          <div
            className="text-center py-16 bg-card border border-border rounded-2xl"
            data-ocid="admin.reports.empty_state"
          >
            <AlertTriangle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-display text-lg font-semibold text-foreground">
              No reports found
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Try adjusting your filters
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {filteredReports.map((report, idx) => (
                <motion.div
                  key={report.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ delay: idx * 0.04 }}
                  className="bg-card border border-border rounded-xl p-4 shadow-xs hover:shadow-card transition-shadow"
                  data-ocid={`admin.report.item.${idx + 1}`}
                >
                  <div className="flex items-start gap-3">
                    {/* Thumbnail */}
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                      {report.imageBlob ? (
                        <img
                          src={report.imageBlob.getDirectURL()}
                          alt="Pothole"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <AlertTriangle className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-display font-bold text-sm text-foreground">
                          #{report.id.slice(0, 8)}
                        </span>
                        <Badge
                          className={`border text-xs ${SEVERITY_STYLES[report.severity]}`}
                        >
                          {report.severity}
                        </Badge>
                        <Badge
                          className={`border text-xs ${STATUS_STYLES[report.status]}`}
                        >
                          {STATUS_LABELS[report.status]}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        <MapPin className="w-3 h-3 inline mr-0.5" />
                        {report.locationDescription}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        <Calendar className="w-3 h-3 inline mr-0.5" />
                        {formatDate(report.timestamp)}
                        {report.reporterName && (
                          <>
                            {" · "}
                            <User className="w-3 h-3 inline mx-0.5" />
                            {report.reporterName}
                          </>
                        )}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-1.5 flex-shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedReport(report);
                          setDetailOpen(true);
                        }}
                        className="text-xs h-8"
                        data-ocid={`admin.report.view_button.${idx + 1}`}
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        View
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </motion.div>

      {/* Detail Modal */}
      <ReportDetailDialog
        report={selectedReport}
        open={detailOpen}
        onClose={() => {
          setDetailOpen(false);
          setSelectedReport(null);
        }}
        onStatusUpdate={() => {
          refetch();
        }}
      />
    </div>
  );
}
