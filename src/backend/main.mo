import Map "mo:core/Map";
import Text "mo:core/Text";
import Time "mo:core/Time";
import Runtime "mo:core/Runtime";
import Order "mo:core/Order";
import Principal "mo:core/Principal";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";
import MixinStorage "blob-storage/Mixin";
import Storage "blob-storage/Storage";

actor {
  type Report = {
    id : Text;
    reporterName : ?Text;
    latitude : Float;
    longitude : Float;
    locationDescription : Text;
    severity : Severity;
    confidence : Nat;
    status : Status;
    timestamp : Int;
    imageBlob : ?Storage.ExternalBlob;
  };

  type ReportInput = {
    reporterName : ?Text;
    latitude : Float;
    longitude : Float;
    locationDescription : Text;
    severity : Severity;
    confidence : Nat;
    imageBlob : ?Storage.ExternalBlob;
  };

  type ReportUpdate = {
    id : Text;
    status : Status;
  };

  type Severity = {
    #Minor;
    #Major;
    #Critical;
  };

  type Status = {
    #Pending;
    #InProgress;
    #Resolved;
  };

  public type UserProfile = {
    name : Text;
  };

  func compareReports(report1 : Report, report2 : Report) : Order.Order {
    Text.compare(report1.id, report2.id);
  };

  let reports = Map.empty<Text, Report>();
  var _nextReportId = 0;

  func getNextReportId() : Text {
    let id = _nextReportId;
    _nextReportId += 1;
    id.toText();
  };

  // Authorization
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // Storage
  include MixinStorage();

  // User profiles
  let userProfiles = Map.empty<Principal, UserProfile>();

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  public shared func createReport(reportInput : ReportInput) : async Text {
    let report : Report = {
      id = getNextReportId();
      reporterName = reportInput.reporterName;
      latitude = reportInput.latitude;
      longitude = reportInput.longitude;
      locationDescription = reportInput.locationDescription;
      severity = reportInput.severity;
      confidence = reportInput.confidence;
      status = #Pending;
      timestamp = Time.now();
      imageBlob = reportInput.imageBlob;
    };
    reports.add(report.id, report);
    report.id;
  };

  public shared ({ caller }) func updateReportImage(reportId : Text, imageBlob : Storage.ExternalBlob) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can update report images");
    };
    let report = switch (reports.get(reportId)) {
      case (null) { Runtime.trap("Report not found") };
      case (?r) { r };
    };
    reports.add(reportId, { report with imageBlob = ?imageBlob });
  };

  public query func getReport(reportId : Text) : async Report {
    switch (reports.get(reportId)) {
      case (null) { Runtime.trap("Report not found") };
      case (?report) { report };
    };
  };

  public query func getAllReports() : async [Report] {
    reports.values().toArray().sort(compareReports);
  };

  public query func getReportsBySeverity(severity : Severity) : async [Report] {
    let filtered = reports.values().toArray().filter(func(r) { r.severity == severity });
    filtered.sort(compareReports);
  };

  public query func getReportsByStatus(status : Status) : async [Report] {
    let filtered = reports.values().toArray().filter(func(r) { r.status == status });
    filtered.sort(compareReports);
  };

  public shared func updateReportStatus(reportUpdate : ReportUpdate) : async () {
    let report = switch (reports.get(reportUpdate.id)) {
      case (null) { Runtime.trap("Report not found") };
      case (?r) { r };
    };
    reports.add(reportUpdate.id, { report with status = reportUpdate.status });
  };

  public query func getCountBySeverity(severity : Severity) : async Nat {
    var count = 0;
    for (r in reports.values()) {
      if (r.severity == severity) { count += 1 };
    };
    count;
  };

  public query func getCountByStatus(status : Status) : async Nat {
    var count = 0;
    for (r in reports.values()) {
      if (r.status == status) { count += 1 };
    };
    count;
  };
};
