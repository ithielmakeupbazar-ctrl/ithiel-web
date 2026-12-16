import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.95.0";
import { corsHeaders } from "./cors.ts";

const url = Deno.env.get("SUPABASE_URL") ?? "";
function serviceKey() {
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    if (typeof keys?.default === "string" && keys.default) return keys.default;
  } catch (_) {}
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}
const db = createClient(url, serviceKey(), { auth: { autoRefreshToken: false, persistSession: false } });

function json(request: Request, body: unknown, status = 200) {
  return Response.json(body, { status, headers: corsHeaders(request) });
}

async function currentUser(request: Request) {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) throw new Error("UNAUTHORIZED");
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user || data.user.is_anonymous) throw new Error("UNAUTHORIZED");
  return data.user;
}

async function findProfile(userId: string, email: string) {
  const fields = "id,auth_user_id,email,full_name,phone,default_address,whatsapp_opt_in,whatsapp_opted_in_at,created_at,updated_at";
  const { data: byUser, error: userError } = await db.from("customers").select(fields).eq("auth_user_id", userId).maybeSingle();
  if (userError) throw userError;
  return byUser ?? null;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(request) });
  if (request.method !== "POST") return json(request, { error: "Método no permitido." }, 405);

  try {
    const user = await currentUser(request);
    let body: Record<string, any>;
    try { body = await request.json(); }
    catch (_) { return json(request, { error: "Solicitud JSON no válida." }, 400); }

    const action = String(body.action ?? "saveProfile");
    const email = String(user.email ?? "").trim().toLowerCase();
    if (action === "getWholesaleStatus") {
      const { data, error } = await db.rpc("account_wholesale_status", { p_user_id: user.id });
      if (error) throw error;
      return json(request, { data });
    }
    const profile = await findProfile(user.id, email);

    if (action === "getProfile") return json(request, { data: profile });

    if (action === "getOrders") {
      let query = db.from("orders")
        .select("id,order_number,status,purchase_type,fulfillment_type,subtotal,total,item_count,shipping_address,customer_note,created_at,order_items(product_name,variant_name,quantity,unit_price,line_total)")
        .order("created_at", { ascending: false })
        .limit(50);
      query = profile?.id
        ? query.or(`purchase_auth_user_id.eq.${user.id},and(checkout_identity_recorded.eq.false,customer_id.eq.${profile.id})`)
        : query.eq("purchase_auth_user_id", user.id);
      const { data, error } = await query;
      if (error) throw error;
      return json(request, { data: data ?? [] });
    }

    if (action !== "saveProfile") return json(request, { error: "Acción no válida." }, 400);

    const fullName = String(body.fullName ?? "").trim().replace(/\s+/g, " ").slice(0, 100);
    const phone = String(body.phone ?? "").replace(/\D/g, "");
    const address = String(body.address ?? "").trim().slice(0, 250) || null;
    const whatsappOptIn = body.whatsappOptIn === true;
    if (!fullName) return json(request, { error: "Ingresá nombre y apellido." }, 400);
    if (!/^[0-9]{10,15}$/.test(phone)) return json(request, { error: "Ingresá un WhatsApp válido con código de país." }, 400);

    const values = {
      auth_user_id: user.id,
      email,
      full_name: fullName,
      phone,
      default_address: address,
      whatsapp_opt_in: Boolean(profile?.whatsapp_opt_in) || whatsappOptIn,
      whatsapp_opted_in_at: profile?.whatsapp_opted_in_at ?? (whatsappOptIn ? new Date().toISOString() : null),
      updated_at: new Date().toISOString(),
    };

    const query = profile?.id
      ? db.from("customers").update(values).eq("id", profile.id)
      : db.from("customers").insert(values);
    const { data, error } = await query
      .select("id,auth_user_id,email,full_name,phone,default_address,whatsapp_opt_in,whatsapp_opted_in_at,created_at,updated_at")
      .single();
    if (error?.code === "23505") return json(request, { error: "Ese teléfono o email ya está registrado como contacto. Podés seguir comprando con tu cuenta; consultanos si necesitás actualizar tus datos." }, 409);
    if (error) throw error;

    const { error: metadataError } = await db.auth.admin.updateUserById(user.id, {
      user_metadata: { ...user.user_metadata, full_name: fullName },
    });
    if (metadataError) console.error("Profile saved but auth metadata sync failed", metadataError);

    return json(request, {
      ok: true,
      data,
      metadataSynced: !metadataError,
      message: profile ? "Perfil actualizado." : "Perfil creado.",
    }, profile ? 200 : 201);
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message === "UNAUTHORIZED") return json(request, { error: "Iniciá sesión para continuar." }, 401);
    return json(request, { error: "No pudimos guardar tus datos. Probá nuevamente." }, 500);
  }
});
