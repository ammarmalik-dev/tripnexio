"use client";

import { LeadStatusBadge } from "./LeadStatusBadge";
import { ServiceStatusControl } from "./ServiceStatusControl";
import type { LeadStatus, ServiceType } from "../../generated/prisma/enums";

interface LeadStatusControlProps {
  leadId: string;
  status: LeadStatus;
  serviceType: ServiceType;
  onChanged: (status: LeadStatus) => void;
}

/** Lead Change Status — the lead's own per-service status list (P08), coarse badge alongside. */
export function LeadStatusControl({ leadId, status, serviceType, onChanged }: LeadStatusControlProps) {
  return (
    <ServiceStatusControl<LeadStatus>
      endpoint={`/api/leads/${leadId}/status`}
      badge={<LeadStatusBadge status={status} serviceType={serviceType} />}
      onChanged={onChanged}
      selectId="lead-status-select"
    />
  );
}
