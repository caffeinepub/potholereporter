import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export interface ReportInput {
    latitude: number;
    imageBlob?: ExternalBlob;
    reporterName?: string;
    locationDescription: string;
    longitude: number;
    severity: Severity;
    confidence: bigint;
}
export interface ReportUpdate {
    id: string;
    status: Status;
}
export interface Report {
    id: string;
    status: Status;
    latitude: number;
    imageBlob?: ExternalBlob;
    reporterName?: string;
    locationDescription: string;
    longitude: number;
    timestamp: bigint;
    severity: Severity;
    confidence: bigint;
}
export interface UserProfile {
    name: string;
}
export enum Severity {
    Critical = "Critical",
    Major = "Major",
    Minor = "Minor"
}
export enum Status {
    InProgress = "InProgress",
    Resolved = "Resolved",
    Pending = "Pending"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createReport(reportInput: ReportInput): Promise<string>;
    getAllReports(): Promise<Array<Report>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getCountBySeverity(severity: Severity): Promise<bigint>;
    getCountByStatus(status: Status): Promise<bigint>;
    getReport(reportId: string): Promise<Report>;
    getReportsBySeverity(severity: Severity): Promise<Array<Report>>;
    getReportsByStatus(status: Status): Promise<Array<Report>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    updateReportImage(reportId: string, imageBlob: ExternalBlob): Promise<void>;
    updateReportStatus(reportUpdate: ReportUpdate): Promise<void>;
}
