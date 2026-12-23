import Link from "next/link";
import { SearchForm } from "@/components/SearchForm";
export default function NotFound() {
  return <><h1 className="page-title">No encontramos esta página</h1><p className="empty">Puede que la noticia se haya retirado o que el enlace esté incompleto. Búscala aquí o vuelve al <Link href="/">inicio</Link>.</p><SearchForm /></>;
}
