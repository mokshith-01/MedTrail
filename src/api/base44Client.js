import { createClient } from "@base44/sdk";
import { getAppParams } from "@/lib/app-params";
import { createLocalClient } from "@/lib/localStore";

const { appId, token, functionsVersion, appBaseUrl } = getAppParams();

// Use the local browser entity store when no remote Base44 backend is configured.
export const base44 = appId
  ? createClient({ appId, token: token ?? undefined, functionsVersion, serverUrl: "", appBaseUrl })
  : createLocalClient();
