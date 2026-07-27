export class ApiRequestError extends Error {}

export async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok) {
    throw new ApiRequestError(body.error ?? "Terjadi kesalahan.");
  }
  return body;
}
