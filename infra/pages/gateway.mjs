// Only /api/* invokes this Pages function. Keep upgrade responses and cookies intact.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (
      url.origin !== "https://quiztantra.pages.dev" ||
      !url.pathname.startsWith("/api/")
    )
      return new Response("Not found", {
        status: 404,
        headers: { "Cache-Control": "no-store" },
      });
    return env.API.fetch(request);
  },
};
