import type {
  DiscoveryInViewArgs,
  DiscoveryInViewQuery,
  DiscoveryInViewRow,
} from "@/features/discoveries/supabase-discovery-repository";

export interface SupabaseDiscoveryRpcConfig {
  url: string;
  publishableKey: string;
}

export function createSupabaseDiscoveryRpc({
  url,
  publishableKey,
}: SupabaseDiscoveryRpcConfig): DiscoveryInViewQuery {
  return async (args: DiscoveryInViewArgs) => {
    const response = await fetch(`${url}/rest/v1/rpc/discoveries_in_view`, {
      method: "POST",
      headers: {
        apikey: publishableKey,
        authorization: `Bearer ${publishableKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(args),
      cache: "no-store",
    });

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      return {
        data: null,
        error: {
          message: body?.message ?? `Supabase RPC returned HTTP ${response.status}`,
        },
      };
    }

    return {
      data: (await response.json()) as DiscoveryInViewRow[],
      error: null,
    };
  };
}
