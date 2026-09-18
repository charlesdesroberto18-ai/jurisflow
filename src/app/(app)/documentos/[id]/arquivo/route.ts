import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Abre ou baixa um documento: gera um link assinado de 60 segundos e redireciona.
 * O RLS garante que só membros do escritório encontram o registro e o arquivo.
 * `?baixar=1` força o download com o nome original.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/documentos/[id]/arquivo">) {
  const { id } = await params;
  if (!UUID.test(id)) return new NextResponse("Documento inválido.", { status: 400 });

  const supabase = await createClient();
  const { data: doc } = await supabase.from("documents").select("name, storage_path").eq("id", id).maybeSingle();
  if (!doc) return new NextResponse("Documento não encontrado.", { status: 404 });

  const download = request.nextUrl.searchParams.get("baixar") === "1";
  const { data, error } = await supabase.storage
    .from("documents")
    .createSignedUrl(doc.storage_path, 60, download ? { download: doc.name } : undefined);
  if (error || !data?.signedUrl) return new NextResponse("Não foi possível abrir o arquivo.", { status: 502 });

  const response = NextResponse.redirect(data.signedUrl);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
