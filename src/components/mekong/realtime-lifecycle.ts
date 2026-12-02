import { supabase } from "@/integrations/supabase/client";

// Unsubscribe first; close the shared socket only when no other active room uses it.
export async function removeIdleChannel(channel: ReturnType<typeof supabase.channel>) {
  await supabase.removeChannel(channel);
  if (supabase.getChannels().length === 0) supabase.realtime.disconnect();
}