import { RE2JS } from "re2js";

export const DEFAULT_SEARCH_EXCLUSION = "^[!-~]{30,}$";

export const compileSearchExclusion = (pattern: string) => {
  try {
    const regex = pattern === "" ? undefined : RE2JS.compile(pattern);
    return {
      pattern,
      excludes: (content: string) => regex?.test(content) ?? false,
    };
  } catch {
    return undefined;
  }
};
