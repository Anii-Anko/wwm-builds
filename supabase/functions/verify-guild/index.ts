// Prüft nach dem Discord-Login, ob die Person auf dem Gilden-Discord ist,
// und trägt sie dann in public.mitglieder ein (oder entfernt sie).
import { createClient } from "npm:@supabase/supabase-js@2";

const GUILD_ID = Deno.env.get("DISCORD_GUILD_ID") ?? "";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
    const { data: { user }, error } = await admin.auth.getUser(jwt);
    if (error || !user) return json({ error: "Nicht angemeldet" }, 401);

    const { provider_token } = await req.json().catch(() => ({}));
    if (!provider_token) return json({ error: "Discord-Token fehlt" }, 400);
    const dc = (path: string) =>
      fetch("https://discord.com/api/v10" + path, { headers: { Authorization: `Bearer ${provider_token}` } });

    const meRes = await dc("/users/@me");
    if (!meRes.ok) return json({ error: "Discord-Abfrage fehlgeschlagen" }, 502);
    const me = await meRes.json();
    const discordId = user.identities?.find((i) => i.provider === "discord")?.id ?? user.user_metadata?.provider_id;
    if (me.id !== discordId) return json({ error: "Discord-Konto passt nicht zum Login" }, 403);

    const gRes = await dc("/users/@me/guilds");
    if (!gRes.ok) return json({ error: "Server-Liste nicht abrufbar" }, 502);
    const guilds = await gRes.json();
    const member = Array.isArray(guilds) && guilds.some((g: { id: string }) => g.id === GUILD_ID);
    const name = me.global_name ?? me.username;

    if (member) {
      await admin.from("mitglieder").upsert({
        user_id: user.id, discord_id: me.id, discord_name: name, geprueft_am: new Date().toISOString(),
      });
    } else {
      await admin.from("mitglieder").delete().eq("user_id", user.id);
    }
    return json({ member, name });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
