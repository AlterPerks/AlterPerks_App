import { TFL_CONFIG } from '@/config/tfl';

const TFL_API_KEY = process.env.EXPO_PUBLIC_TFL_API_KEY;

// Narrow, local TfL response types. The real TfL schema is huge; these cover what the app reads.
export interface TfLLineStatus {
  id: string;
  name: string;
  lineStatuses: Array<{
    statusSeverity: number;
    statusSeverityDescription: string;
    reason?: string;
  }>;
}

export interface TfLArrival {
  id: string;
  stationName: string;
  lineName: string;
  platformName: string;
  timeToStation: number;
  destinationName: string;
  expectedArrival: string;
}

export interface TfLCrowding {
  naptan: string;
  percentageOfBaseline?: number;
  timeBands?: Array<{
    timeBand: string;
    percentageOfBaseLine: number;
  }>;
}

export interface TfLJourney {
  startDateTime: string;
  duration: number;
  arrivalDateTime: string;
  legs: Array<{
    duration: number;
    instruction: { summary: string; detailed: string };
    mode: { name: string };
  }>;
}

export interface TfLJourneyPlan {
  journeys: TfLJourney[];
}

async function tflFetch<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(`${TFL_CONFIG.BASE_URL}${endpoint}`);
  if (TFL_API_KEY) url.searchParams.set('app_key', TFL_API_KEY);
  if (params) {
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  }

  const response = await fetch(url.toString());
  if (!response.ok) throw new Error(`TfL API error: ${response.status}`);
  return response.json() as Promise<T>;
}

export const tflService = {
  getLineStatus() {
    return tflFetch<TfLLineStatus[]>(TFL_CONFIG.ENDPOINTS.LINE_STATUS);
  },

  getArrivals(stopId: string) {
    return tflFetch<TfLArrival[]>(
      TFL_CONFIG.ENDPOINTS.ARRIVALS.replace('{stopId}', stopId),
    );
  },

  getCrowding(naptan: string, dayOfWeek?: string, hour?: number) {
    const params: Record<string, string> = {};
    if (dayOfWeek) params.dayOfWeek = dayOfWeek;
    if (hour !== undefined) params.hour = hour.toString();
    return tflFetch<TfLCrowding>(
      TFL_CONFIG.ENDPOINTS.CROWDING.replace('{naptan}', naptan),
      params,
    );
  },

  planJourney(from: string, to: string, dateTime?: Date) {
    const endpoint = TFL_CONFIG.ENDPOINTS.JOURNEY_PLANNER
      .replace('{from}', encodeURIComponent(from))
      .replace('{to}', encodeURIComponent(to));

    const params: Record<string, string> = {
      mode: 'tube,dlr,overground,elizabeth-line',
    };

    if (dateTime) {
      const iso = dateTime.toISOString();
      params.date = iso.split('T')[0];
      params.time = iso.split('T')[1].substring(0, 5);
    }

    return tflFetch<TfLJourneyPlan>(endpoint, params);
  },
};
