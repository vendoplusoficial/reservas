// Webhook de Stripe para la app de reservas (independiente de VendoPlus).
// La cuenta de Stripe es la misma, así que aquí llegan TODOS los eventos:
// solo se procesan los del producto "Reservas Pro" (metadata app=reservas).
// El secreto del webhook y los ids viven en la tabla privada config_privada.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

let conf: Record<string, string> | null = null;
async function config() {
  if (conf) return conf;
  const { data } = await db.from("config_privada").select("clave, valor");
  conf = Object.fromEntries((data || []).map((r: any) => [r.clave, r.valor]));
  return conf!;
}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
function iguales(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function firmaValida(cuerpo: string, cabecera: string, secreto: string) {
  const v1: string[] = [];
  let t = "";
  for (const p of cabecera.split(",")) {
    const [k, v] = p.split("=");
    if (k === "t") t = v;
    if (k === "v1") v1.push(v);
  }
  if (!t || !v1.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
  const llave = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const firma = hex(await crypto.subtle.sign("HMAC", llave, new TextEncoder().encode(`${t}.${cuerpo}`)));
  return v1.some((s) => iguales(s, firma));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fecha = (s: number) => new Date(s * 1000).toISOString();

async function negocioPorSub(sub: string) {
  const { data } = await db.from("negocios").select("id, plan_vence").eq("stripe_sub", sub).maybeSingle();
  return data;
}

function subDeFactura(f: any): string | null {
  return f.subscription || f.parent?.subscription_details?.subscription || null;
}
function esNuestraFactura(f: any, c: Record<string, string>) {
  const meta = f.parent?.subscription_details?.metadata || f.subscription_details?.metadata || {};
  if (meta.app === "reservas") return true;
  return (f.lines?.data || []).some((l: any) =>
    l.price?.product === c.stripe_producto || l.pricing?.price_details?.product === c.stripe_producto);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const cuerpo = await req.text();
  const c = await config();
  if (!(await firmaValida(cuerpo, req.headers.get("stripe-signature") || "", c.stripe_webhook_secret || ""))) {
    return new Response("firma", { status: 400 });
  }
  const ev = JSON.parse(cuerpo);
  const o = ev.data?.object || {};

  try {
    if (ev.type === "checkout.session.completed") {
      if (o.payment_link !== c.stripe_link) return new Response("ignorado");
      const id = o.client_reference_id;
      if (!id || !UUID.test(id)) return new Response("sin negocio");
      const { data: n } = await db.from("negocios").select("plan_vence").eq("id", id).maybeSingle();
      if (!n) return new Response("sin negocio");
      const minimo = new Date(Date.now() + 31 * 864e5);
      const vence = n.plan_vence && new Date(n.plan_vence) > minimo ? n.plan_vence : minimo.toISOString();
      await db.from("negocios").update({ plan: "pro", plan_vence: vence, stripe_cliente: o.customer, stripe_sub: o.subscription }).eq("id", id);
      if (o.subscription) await db.from("pagos").update({ negocio: id }).eq("stripe_sub", o.subscription).is("negocio", null);
    } else if (ev.type === "invoice.paid") {
      if (!esNuestraFactura(o, c)) return new Response("ignorado");
      const sub = subDeFactura(o);
      const n = sub ? await negocioPorSub(sub) : null;
      await db.from("pagos").upsert({
        stripe_factura: o.id, stripe_sub: sub, negocio: n?.id || null,
        monto: (o.amount_paid || 0) / 100, moneda: o.currency || "mxn", pagado: fecha(o.status_transitions?.paid_at || o.created),
      }, { onConflict: "stripe_factura" });
      const fin = Math.max(0, ...(o.lines?.data || []).map((l: any) => l.period?.end || 0));
      if (n && fin) await db.from("negocios").update({ plan: "pro", plan_vence: fecha(fin + 86400) }).eq("id", n.id);
    } else if (ev.type === "customer.subscription.updated") {
      if (o.metadata?.app !== "reservas") return new Response("ignorado");
      const n = await negocioPorSub(o.id);
      const fin = o.current_period_end || o.items?.data?.[0]?.current_period_end;
      if (n && fin && (o.status === "active" || o.status === "trialing")) {
        await db.from("negocios").update({ plan: "pro", plan_vence: fecha(fin + 86400) }).eq("id", n.id);
      }
    } else if (ev.type === "customer.subscription.deleted") {
      if (o.metadata?.app !== "reservas") return new Response("ignorado");
      const n = await negocioPorSub(o.id);
      if (n) await db.from("negocios").update({ plan: "basico", plan_vence: null }).eq("id", n.id);
    }
  } catch (e) {
    console.error(e);
    return new Response("error", { status: 500 });
  }
  return new Response("ok");
});
