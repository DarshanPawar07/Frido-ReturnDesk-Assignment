import { NextRequest, NextResponse } from "next/server";

const routes = [
  {
    pattern: /^\/api\/requests\/?$/,
    methods: ["GET", "HEAD", "POST", "OPTIONS"],
  },
  {
    pattern: /^\/api\/requests\/[^/]+\/?$/,
    methods: ["GET", "HEAD", "PATCH", "DELETE", "OPTIONS"],
  },
  {
    pattern: /^\/api\/requests\/[^/]+\/status\/?$/,
    methods: ["PATCH", "OPTIONS"],
  },
  {
    pattern: /^\/api\/requests\/[^/]+\/notes\/?$/,
    methods: ["POST", "OPTIONS"],
  },
];

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const route = routes.find((entry) =>
    entry.pattern.test(pathname)
  );

  if (!route) {
    return NextResponse.json(
      {
        error: {
          code: "ENDPOINT_NOT_FOUND",
          message: "The requested API endpoint does not exist.",
          details: null,
        },
      },
      { status: 404 }
    );
  }

  if (!route.methods.includes(request.method)) {
    return NextResponse.json(
      {
        error: {
          code: "METHOD_NOT_ALLOWED",
          message: "This HTTP method is not allowed for this endpoint.",
          details: null,
        },
      },
      {
        status: 405,
        headers: {
          Allow: route.methods.join(", "),
        },
      }
    );
  }

  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: {
        Allow: route.methods.join(", "),
      },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/api/:path*",
};