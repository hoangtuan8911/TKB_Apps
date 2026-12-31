// Xoá tài khoản của chính người gọi (trang Cài đặt tài khoản). Dữ liệu các app xoá theo (ON DELETE CASCADE).
// Tài khoản admin không xoá ở đây được, để trang luôn còn 1 admin.
const ADMIN_ID = "fc1368f6-86d7-4fb2-b1dd-2780787e84a5";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Chỉ nhận POST." }, 405);
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? service;
  const auth = req.headers.get("Authorization") ?? "";
  if (!url || !service) return json({ error: "Máy chủ chưa cấu hình." }, 500);

  const me = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, Authorization: auth } });
  if (!me.ok) return json({ error: "Phiên đăng nhập hết hạn. Đăng nhập lại." }, 401);
  const user = await me.json();
  if (!user?.id) return json({ error: "Phiên đăng nhập hết hạn. Đăng nhập lại." }, 401);
  if (user.id === ADMIN_ID) return json({ error: "Tài khoản admin không xoá ở đây được." }, 403);

  const del = await fetch(`${url}/auth/v1/admin/users/${user.id}`, { method: "DELETE", headers: { apikey: service, Authorization: `Bearer ${service}` } });
  if (!del.ok) return json({ error: "Không xoá được. Thử lại sau." }, 502);
  return json({ ok: true });
});
