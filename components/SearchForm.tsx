import { Icon } from "./Icon";
export const SearchForm = ({ q = "", focus }: { q?: string; focus?: boolean }) => (
  <form action="/buscar" role="search" className="search"><input type="search" name="q" defaultValue={q} aria-label="Buscar noticias" placeholder="Tema, lugar o palabra clave" maxLength={100} required autoFocus={focus} /><button className="button"><Icon name="search" /> Buscar</button></form>
);
