import { NextResponse } from "next/server";

import { auth } from "@/auth";

const ADMIN_PREFIXES = ["/admin"];
const STUDENT_PREFIXES = ["/dashboard", "/chat", "/profile"];

const proxy = auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const role = req.auth?.user?.role;

  const isAdminRoute = ADMIN_PREFIXES.some((prefix) => nextUrl.pathname.startsWith(prefix));
  const isStudentRoute = STUDENT_PREFIXES.some((prefix) => nextUrl.pathname.startsWith(prefix));

  if (isAdminRoute) {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL("/login", nextUrl));
    }
    if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/unauthorized", nextUrl));
    }
  }

  if (isStudentRoute && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  return NextResponse.next();
});

export default proxy;

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.svg$).*)"],
};
