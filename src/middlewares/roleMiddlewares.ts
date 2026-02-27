import { requireRole } from "./requireRole";

export const managerOnly = requireRole(["MANAGER"]);
export const guardOnly = requireRole(["GUARD"]);
export const subscriberOnly = requireRole(["SUBSCRIBER"]);
export const guardOrManager = requireRole(["GUARD", "MANAGER"]);
