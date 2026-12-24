const SUPABASE_URL = "https://optkcwltnucoogzepsmz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_HufmblmS4jOnMn-2qPgo3g_EK10K5QX";

window.db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);