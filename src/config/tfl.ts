export const TFL_CONFIG = {
  BASE_URL: 'https://api.tfl.gov.uk',
  ENDPOINTS: {
    LINE_STATUS: '/Line/Mode/tube/Status',
    ARRIVALS: '/StopPoint/{stopId}/Arrivals',
    CROWDING: '/crowding/{naptan}',
    JOURNEY_PLANNER: '/Journey/JourneyResults/{from}/to/{to}',
    STATIONS: '/StopPoint/Mode/tube',
  },
} as const;
