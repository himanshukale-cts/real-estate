import { Badge, type Tone } from "@/components/ui/badge";
import {
  CONSTRUCTION_STATUS_LABELS,
  PUBLICATION_STATUS_LABELS,
  type ConstructionStatus,
  type PublicationStatus,
} from "@/lib/projects/types";
import { VISIT_STATUS_LABELS, type VisitStatus } from "@/lib/visits/types";

const visitTones: Record<VisitStatus, Tone> = {
  requested: "info",
  confirmed: "brand",
  reschedule_proposed: "warning",
  declined: "danger",
  cancelled: "neutral",
  completed: "accent",
};

export function VisitStatusBadge({ status }: { status: VisitStatus }) {
  return <Badge tone={visitTones[status]}>{VISIT_STATUS_LABELS[status]}</Badge>;
}

const publicationTones: Record<PublicationStatus, Tone> = {
  draft: "neutral",
  published: "brand",
  unpublished: "warning",
  archived: "accent",
};

export function PublicationBadge({ status }: { status: PublicationStatus }) {
  return <Badge tone={publicationTones[status]}>{PUBLICATION_STATUS_LABELS[status]}</Badge>;
}

export function ConstructionBadge({ status }: { status: ConstructionStatus }) {
  return <Badge tone="info">{CONSTRUCTION_STATUS_LABELS[status]}</Badge>;
}
