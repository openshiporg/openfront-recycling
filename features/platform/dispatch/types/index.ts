export type RequestRow = {
  id: string; number: number | null; kind: string; status: string; feeCents: number; quoteNote: string; quoteAcceptedAt: string | null; chargeToAccount: boolean;
  preferredDate: string | null; preferredWindow: string; accessNotes: string; itemsDescription: string; decisionReason: string; createdAt: string;
  account: { id: string; name: string } | null; seller: { firstName: string; lastName: string; phone: string } | null;
  site: { name: string; addressLine1: string; city: string; contactName: string; contactPhone: string } | null;
  containerType: { id: string; name: string } | null; container: { number: string } | null; material: { name: string } | null; job: { id: string; number: number | null; status: string } | null;
};
export type JobCard = {
  jobId: string; number: number | null; kind: string; status: string; scheduledDate: string | null; sequence: number; yardName: string; timezone: string | null;
  driverId: string | null; driverName: string | null; truckId: string | null; truckName: string | null; dropContainerNumber: string | null; pickContainerNumber: string | null;
  containerTypeId: string | null; containerTypeName: string | null; customerName: string | null; requestNumber: number | null; address: string; contact: string; notes: string;
  startedAt: string | null; arrivedAt: string | null; completedAt: string | null; failureReason: string; driverNotes: string; signedName: string;
};
export type ContainerRow = { id: string; number: string; status: string; daysOnSite: number | null; placedOn: string | null; notes: string; type: { id: string; name: string } | null; account: { id: string; name: string } | null; site: { name: string; addressLine1: string; city: string } | null };
export type TruckRow = { id: string; name: string; plate: string; kind: string; isActive: boolean };
export type Choice = { id: string; name: string };
