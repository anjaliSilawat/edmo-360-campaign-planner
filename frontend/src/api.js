// sends a request to the backend and returns its answer
// if the backend refuses it, its message is thrown as an error
export async function api(method, path, body) {
  const response = await fetch("/api" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  // if the server is down, there is no JSON in the answer
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "The server is not answering, try again");
  }
  return data;
}
