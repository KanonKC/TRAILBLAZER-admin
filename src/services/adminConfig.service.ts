import { apiClient } from "@/lib/api-client";
import { ConfigChange, ConfigResponse, RevealedSecret } from "@/features/configs/types";

export const listConfigs = async (): Promise<ConfigResponse> => {
    const response = await apiClient.get<ConfigResponse>("/api/v1/admin/configs");
    return response.data;
};

/** `restartCron` also restarts the scheduled jobs, so that saved cron times start to apply. */
export const updateConfigs = async (changes: ConfigChange[], restartCron: boolean): Promise<ConfigResponse> => {
    const response = await apiClient.put<ConfigResponse>("/api/v1/admin/configs", { changes, restart_cron: restartCron });
    return response.data;
};

export const revealConfigSecret = async (key: string): Promise<RevealedSecret> => {
    const response = await apiClient.post<RevealedSecret>(`/api/v1/admin/configs/${key}/reveal`, {});
    return response.data;
};
