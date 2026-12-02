import { handle } from "../lib/extract-core.mjs";

export default async req => handle(req, process.env);
export const config = { path: "/api/extract" };
