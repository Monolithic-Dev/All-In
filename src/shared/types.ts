/**
 * @file Core domain union types shared across server services, solver, and UI DTOs.
 * Usage: Import `OccasionMode`, `OccasionState`, `MemberRole`, and `FactCategory`
 * anywhere runtime mode/state enums are referenced.
 */
export type OccasionMode = "FIXTURE" | "STAGING" | "LIVE";

export type OccasionState =
  | "COLLECTING"
  | "READY_TO_PLAN"
  | "PLAN_PROPOSED"
  | "READY_SIM"
  | "SIMULATED"
  | "NEEDS_EVIDENCE"
  | "UNRESOLVED"
  | "STALE";

export type MemberRole = "HOST" | "MEMBER";
export type MemberStatus = "ACTIVE" | "WITHDRAWN";
export type ApprovalDecision = "ACCEPT" | "DECLINE";
export type FactCategory =
  | "MENU"
  | "CHARGE"
  | "ROUTE"
  | "SLOT"
  | "CAPACITY"
  | "DIET";
