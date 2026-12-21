// Check the declared MIME type directly: DELETE and logout requests can have no body.
export function isJsonContentType(value) {
 return typeof value==='string' && /^application\/json(?:\s*;|\s*$)/i.test(value.trim());
}
