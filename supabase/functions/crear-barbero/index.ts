// Función de Supabase: crear-barbero
// Crea la cuenta de acceso de un barbero. Solo la puede usar el administrador.
// La clave secreta de Supabase vive aquí, en el servidor, nunca en la página.
import { createClient } from "npm:@supabase/supabase-js@2";

// Páginas desde las que se permite usar esta función.
// Cuando compres el dominio .com.co, agrégalo a esta lista y vuelve a publicar la función.
const ORIGENES = ["https://caribbeanstyle.netlify.app"];

const cabeceras = (origen: string) => ({
  ...(ORIGENES.includes(origen) ? { "Access-Control-Allow-Origin": origen } : {}),
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
});
const responder = (cuerpo: unknown, estado: number, origen: string) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...cabeceras(origen), "Content-Type": "application/json" } });

// Lee la clave "default" del formato nuevo de Supabase, o la clave clásica si no existe
const clave = (nuevo: string, clasico: string) => {
  try { const o = JSON.parse(Deno.env.get(nuevo) ?? "{}"); if (o.default) return o.default; } catch (_) { /* usa la clásica */ }
  return Deno.env.get(clasico);
};

export async function manejar(req: Request): Promise<Response> {
  const origen = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cabeceras(origen) });
  if (req.method !== "POST") return responder({ error: "metodo_no_permitido" }, 405, origen);
  if (origen && !ORIGENES.includes(origen)) return responder({ error: "origen_no_permitido" }, 403, origen);

  // 1. Quién llama: debe traer una sesión válida
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return responder({ error: "no_autorizado" }, 401, origen);
  const url = Deno.env.get("SUPABASE_URL")!;
  const publicable = clave("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY")!;
  const secreta = clave("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY")!;
  const opciones = { auth: { persistSession: false, autoRefreshToken: false } };

  const usuario = createClient(url, publicable, { ...opciones, global: { headers: { Authorization: "Bearer " + jwt } } });
  const { data: sesion, error: errSesion } = await usuario.auth.getUser(jwt);
  if (errSesion || !sesion?.user) return responder({ error: "no_autorizado" }, 401, origen);

  // 2. Debe ser administrador (la misma regla que protege la base de datos)
  const esAdmin = await usuario.rpc("es_admin");
  if (esAdmin.error || esAdmin.data !== true) return responder({ error: "no_autorizado" }, 403, origen);

  // 3. Datos recibidos
  let cuerpo: any;
  try { cuerpo = await req.json(); } catch (_) { return responder({ error: "datos_invalidos" }, 400, origen); }
  const email = String(cuerpo?.email ?? "").trim().toLowerCase();
  const password = String(cuerpo?.password ?? "");
  const barberoId = String(cuerpo?.barbero_id ?? "");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120 ||
      password.length < 8 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password) ||
      !/^[0-9a-f-]{36}$/i.test(barberoId)) return responder({ error: "datos_invalidos" }, 400, origen);

  const admin = createClient(url, secreta, opciones);
  const { data: barbero } = await admin.from("barberos").select("id,activo").eq("id", barberoId).maybeSingle();
  if (!barbero || !barbero.activo) return responder({ error: "barbero_no_encontrado" }, 404, origen);

  // 4. El correo no puede estar ya asignado a otro barbero
  const { data: otro } = await admin.from("barbero_accesos").select("barbero_id").eq("email", email).neq("barbero_id", barberoId).maybeSingle();
  if (otro) return responder({ error: "correo_en_uso" }, 409, origen);

  // 5. Crear la cuenta (si el correo ya tenía cuenta, solo se vincula; su contraseña no cambia)
  let creado = true;
  const nueva = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (nueva.error) {
    const ya = nueva.error.code === "email_exists" || /already (been )?registered|already exists/i.test(nueva.error.message ?? "");
    if (!ya) { console.error("crear-barbero: createUser falló:", nueva.error.message); return responder({ error: "no_se_pudo_crear" }, 500, origen); }
    creado = false;
  }

  // 6. Vincular el correo con el barbero
  const vinculo = await admin.from("barbero_accesos").upsert({ barbero_id: barberoId, email });
  if (vinculo.error) {
    console.error("crear-barbero: vínculo falló:", vinculo.error.message);
    return responder({ error: vinculo.error.code === "23505" ? "correo_en_uso" : "no_se_pudo_vincular" }, vinculo.error.code === "23505" ? 409 : 500, origen);
  }
  return responder({ ok: true, creado }, 200, origen);
}

Deno.serve(manejar);
