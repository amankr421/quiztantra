import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowUpRight, Search } from "lucide-react";
import { filterCategories } from "@/config/catalog";
import { Input, Badge } from "./ui/common";
import { Button } from "./ui/button";
export function Categories({ browse = false }: { browse?: boolean }) {
  const [term, setTerm] = useState("");
  const [params] = useSearchParams();
  const list = filterCategories(term);
  const selected = filterCategories("").find(
    ([name]) => name === params.get("category"),
  );
  return (
    <>
      {browse && (
        <div className="search">
          <label htmlFor="filter">
            <Search size={19} />
            Find a subject
          </label>
          <Input
            type="search"
            id="filter"
            value={term}
            placeholder="Search categories"
            onChange={(e) => setTerm(e.target.value)}
          />
        </div>
      )}
      {browse && selected && (
        <div className="notice" role="status">
          <strong>{selected[0]}</strong>
          <p>
            No published tests in this sample collection. Browse the reviewed
            library for current releases.
          </p>
          <Button asChild variant="outline" size="compact">
            <Link to="/#sample">Try the preview</Link>
          </Button>
        </div>
      )}
      <div className="categories">
        {list.map(([name, Icon]) => (
          <Link
            key={name}
            to={"/tests?category=" + encodeURIComponent(name)}
            aria-current={browse && selected?.[0] === name ? "page" : undefined}
          >
            <Icon aria-hidden="true" />
            {name}
            <ArrowUpRight className="ml-auto" size={17} />
          </Link>
        ))}
      </div>
      {list.length === 0 && (
        <div role="status" className="notice">
          No matching categories.{" "}
          <Button variant="outline" size="compact" onClick={() => setTerm("")}>
            Clear search
          </Button>
        </div>
      )}
    </>
  );
}
export function Library() {
  return (
    <section className="wrap page">
      <Badge>Library preview</Badge>
      <h1>Explore Tests</h1>
      <p>
        Browse the sample categories or open the reviewed question and quiz
        library.
      </p>
      <Button asChild variant="outline">
        <Link to="/library">Published library</Link>
      </Button>
      <Categories browse />
    </section>
  );
}
