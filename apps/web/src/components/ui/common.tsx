import { Component, type ComponentProps, type ReactNode } from "react";
import { ArrowLeft, LoaderCircle, TriangleAlert } from "lucide-react";
import { Link } from "react-router";
import { Button } from "./button";
import { cn } from "@/lib/utils";
export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn("field", className)} {...props} />;
}
export function Card({ className, ...props }: ComponentProps<"article">) {
  return <article className={cn("sheet", className)} {...props} />;
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>;
}
export function Notice({
  urgent = false,
  ...props
}: ComponentProps<"div"> & { urgent?: boolean }) {
  return (
    <div role={urgent ? "alert" : "status"} aria-atomic="true" {...props} />
  );
}
export function Loading() {
  return (
    <div className="wrap page flex items-center gap-2" role="status">
      <LoaderCircle className="motion-safe:animate-spin" />
      Loading page…
    </div>
  );
}
export function State({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="wrap page">
      <Badge>{label}</Badge>
      <h1>{title}</h1>
      <div className="prose">{children}</div>
      <Button asChild variant="outline">
        <Link to="/">
          <ArrowLeft />
          Back home
        </Link>
      </Button>
    </section>
  );
}
export class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main className="wrap page">
        <TriangleAlert />
        <h1>Something went wrong.</h1>
        <p role="alert">This page couldn’t load. Refresh or return home.</p>
        <div className="flex flex-wrap gap-3 mt-6">
          <Button onClick={() => location.reload()}>Refresh</Button>
          <Button variant="outline" asChild>
            <a href="/">Back home</a>
          </Button>
        </div>
      </main>
    ) : (
      this.props.children
    );
  }
}
