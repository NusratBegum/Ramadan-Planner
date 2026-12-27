import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

/** The visitor's cookies: the request's on the server, document.cookie in the browser. */
export const requestCookie = createIsomorphicFn()
  .server(() => getRequestHeader("cookie") ?? "")
  .client(() => document.cookie);
