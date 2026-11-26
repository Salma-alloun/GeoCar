
export class CreateVehicleDto {
  agency_id: string;

  brand: string;

  model: string;

  registration_number: string;

  year?: number;

  daily_price: string;

  status?: string;

  current_location?: {
    type: 'Point';
    coordinates: [number, number];
  };
}
