import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { ProductEditDialog } from "@/components/product-form-dialog";
import { prisma } from "@/lib/prisma";

export const instant = false;

function dimension(value: { toString(): string } | null) {
  return value ? `${value.toString()} cm` : "Sin registrar";
}

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");

  const { id } = await params;
  const product = await prisma.producto.findUnique({
    where: { id },
    include: {
      categoria: { select: { nombre: true } },
      colores: { select: { id: true, nombre: true, hex: true }, orderBy: { nombre: "asc" } },
    },
  });
  if (!product) notFound();
  const categories = await prisma.categoriaProducto.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } });
  const editableProduct = {
    id: product.id,
    codigo: product.codigo,
    nombre: product.nombre,
    descripcion: product.descripcion,
    caracteristicas: product.caracteristicas,
    categoriaId: product.categoriaId,
    alto: product.alto?.toString() ?? null,
    ancho: product.ancho?.toString() ?? null,
    profundidad: product.profundidad?.toString() ?? null,
    precio: product.precio.toString(),
    colores: product.colores.map((color) => ({ nombre: color.nombre, hex: color.hex })),
    imagenUrl: product.imagenUrl,
    imagenPublicId: product.imagenPublicId,
    imagenesUrl: product.imagenesUrl,
    imagenesPublicId: product.imagenesPublicId,
    imagenesColor: product.imagenesColor,
    stock: product.stock,
  };

  return (
    <ModulePage
      title="Detalles del producto"
      activeHref="/productos"
      subtitle="Información completa del mueble en el catálogo."
      toolbar={<div className="product-detail-toolbar flex flex-wrap items-center gap-3"><Link className="inline-flex min-h-10 items-center justify-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 transition hover:bg-stone-50" href="/productos">Volver a productos</Link>{session.user.role === "ADMINISTRADOR" && <ProductEditDialog product={editableProduct} categories={categories} />}</div>}
    >
      <article className="product-detail-card overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <header className="product-detail-header flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 px-5 py-4 sm:px-6">
          <div className="min-w-0"><span className="rounded bg-sage/10 px-2 py-1 font-mono text-xs text-sage">{product.codigo}</span><h2 className="mt-3 break-words text-xl font-semibold tracking-tight text-ink sm:text-2xl">{product.nombre}</h2><p className="mt-1 text-sm text-muted">{product.categoria.nombre}</p></div>
          <strong className="product-detail-price whitespace-nowrap text-lg font-semibold text-sage">S/ {product.precio.toFixed(2)}</strong>
        </header>
        <div className="product-detail-main grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(220px,.8fr)_minmax(0,1.2fr)]">
          <div className="product-detail-image grid min-h-64 place-items-center overflow-hidden rounded-lg border border-stone-200 bg-stone-50 text-sm text-muted">
            {product.imagenUrl ? <img className="block max-h-[370px] w-full object-contain" src={product.imagenUrl} alt={`Imagen de ${product.nombre}`} /> : <span>Sin imagen registrada</span>}
          </div>
          <dl className="product-detail-facts m-0 grid grid-cols-1 content-start gap-2 sm:grid-cols-2">
            <div className="min-w-0 rounded-lg border border-stone-200 bg-stone-50/70 p-3"><dt className="mb-1.5 text-xs text-muted">Stock disponible</dt><dd className="m-0 break-words text-sm font-semibold text-ink">{product.stock} unidades</dd></div>
            <div className="min-w-0 rounded-lg border border-stone-200 bg-stone-50/70 p-3"><dt className="mb-1.5 text-xs text-muted">Ancho</dt><dd className="m-0 break-words text-sm font-semibold text-ink">{dimension(product.ancho)}</dd></div>
            <div className="min-w-0 rounded-lg border border-stone-200 bg-stone-50/70 p-3"><dt className="mb-1.5 text-xs text-muted">Altura</dt><dd className="m-0 break-words text-sm font-semibold text-ink">{dimension(product.alto)}</dd></div>
            <div className="min-w-0 rounded-lg border border-stone-200 bg-stone-50/70 p-3"><dt className="mb-1.5 text-xs text-muted">Fondo</dt><dd className="m-0 break-words text-sm font-semibold text-ink">{dimension(product.profundidad)}</dd></div>
            <div className="min-w-0 rounded-lg border border-stone-200 bg-stone-50/70 p-3"><dt className="mb-1.5 text-xs text-muted">Registrado</dt><dd className="m-0 break-words text-sm font-semibold text-ink">{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(product.creadoEn)}</dd></div>
            <div className="min-w-0 rounded-lg border border-stone-200 bg-stone-50/70 p-3"><dt className="mb-1.5 text-xs text-muted">Última actualización</dt><dd className="m-0 break-words text-sm font-semibold text-ink">{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(product.actualizadoEn)}</dd></div>
          </dl>
        </div>
        <div className="product-detail-sections grid grid-cols-1 gap-3 px-5 pb-5 sm:grid-cols-2 sm:px-6 sm:pb-6">
          <section className="min-w-0 rounded-lg border border-stone-200 p-4"><h3 className="mb-2 text-sm font-semibold text-ink">Descripción</h3><p className="m-0 whitespace-pre-wrap break-words text-sm leading-6 text-stone-600">{product.descripcion || "Sin descripción registrada."}</p></section>
          <section className="min-w-0 rounded-lg border border-stone-200 p-4"><h3 className="mb-2 text-sm font-semibold text-ink">Características</h3><p className="m-0 whitespace-pre-wrap break-words text-sm leading-6 text-stone-600">{product.caracteristicas || "Sin características registradas."}</p></section>
          <section className="min-w-0 rounded-lg border border-stone-200 p-4 sm:col-span-2"><h3 className="mb-2 text-sm font-semibold text-ink">Colores disponibles</h3>{product.colores.length > 0 ? <div className="product-color-list flex flex-wrap gap-2">{product.colores.map((color) => <span className="product-color-chip rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-700" key={color.id}>{color.nombre}</span>)}</div> : <p className="m-0 text-sm text-muted">Sin colores registrados.</p>}</section>
        </div>
      </article>
    </ModulePage>
  );
}
