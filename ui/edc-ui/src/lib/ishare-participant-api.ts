import { useQuery } from "@tanstack/react-query";

/**
 * Participant role in the iSHARE dataspace
 */
export interface ParticipantRole {
  role: string;
  start_date: string;
  end_date?: string;
}

/**
 * Dataspace agreement information
 */
export interface DataspaceAgreement {
  type: string;
  title: string;
  status: string;
  framework: string;
  sign_date: string;
  expiry_date?: string;
  hash_file?: string;
  dataspace_id?: string;
  dataspace_title?: string;
  complaiancy_verified?: string;
}

/**
 * Certificate information for a participant
 */
export interface Certificate {
  x5c: string;
  x5t_s256: string;
  subject_name: string;
  enabled_from: string;
  enabled_until: string;
}

/**
 * Adherence status for a participant
 */
export interface ParticipantAdherence {
  status: string;
  validUntil: string;
}

/**
 * Complete participant information from iSHARE registry
 */
export interface ParticipantInfo {
  participantId: string;
  name: string;
  status: "Active" | "Inactive";
  roles: ParticipantRole[];
  agreements: DataspaceAgreement[];
  adherence?: ParticipantAdherence;
  certificates?: Certificate[];
}

/**
 * Error response from the API
 */
export interface ApiError {
  error: string;
  message: string;
  statusCode: number;
}

/**
 * Fetch participant information from iSHARE Participant Registry
 * 
 * This function calls the local API route which proxies to the iSHARE registry
 * with proper authentication.
 * 
 * @param participantId - The EORI or identifier of the participant
 * @returns Promise resolving to participant information
 * @throws ApiError if the request fails
 */
export async function getParticipantInfo(
  participantId: string
): Promise<ParticipantInfo> {
  const url = `/api/ishare/participants?participantId=${encodeURIComponent(participantId)}`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        error: "API Error",
        message: `Failed to fetch participant info: ${response.statusText}`,
        statusCode: response.status,
      }));

      throw {
        error: errorData.error || "API Error",
        message: errorData.message || `HTTP ${response.status}`,
        statusCode: response.status,
      } as ApiError;
    }

    const data = await response.json();
    return data as ParticipantInfo;
  } catch (error) {
    if ((error as ApiError).statusCode) {
      throw error;
    }

    throw {
      error: "Network Error",
      message:
        error instanceof Error
          ? error.message
          : "Failed to connect to participant registry",
      statusCode: 0,
    } as ApiError;
  }
}

/**
 * React Query hook for fetching participant information with caching
 * 
 * Caches results for 5 minutes as participant information is relatively static
 * 
 * @param participantId - The EORI or identifier of the participant
 * @returns React Query result with participant data, loading state, and errors
 */
export function useParticipantInfo(participantId: string | null | undefined) {
  return useQuery({
    queryKey: ["participant", participantId],
    queryFn: () => {
      if (!participantId) {
        throw new Error("Participant ID is required");
      }
      return getParticipantInfo(participantId);
    },
    enabled: !!participantId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
}

