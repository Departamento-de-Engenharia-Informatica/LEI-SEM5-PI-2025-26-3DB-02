export interface VesselTypeDto {
  id: string;
  name: string;
}

export type VesselPriority = 'High' | 'Normal' | 'Low';

export interface VesselDto {
  id: string;
  name: string;
  description: string;
  vesselType: VesselTypeDto;
  priority: VesselPriority;
  operator: string;
  ownerId: string; // Tax number (ShippingAgentOrg)
}
