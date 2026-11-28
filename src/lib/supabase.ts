import { createClient } from "@supabase/supabase-js";

const url = "https://abmsupxfkeicsvzyuxkd.supabase.co";
const publishableKey =
  "sb_publishable_vDYTjvReXaSRUVkJM_XOPw_JkEjiDxf";

export const supabase = createClient(url, publishableKey);

