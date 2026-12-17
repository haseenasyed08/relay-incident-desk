export async function request(path = "", body) {
  const response = await fetch(
    "/api/incidents" + path,
    body
      ? {
          method: path ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await response.json().catch(() => null);
  if (!response.ok || !data)
    throw new Error(
      data?.error ||
        "Cannot reach the incident API. Check the server and refresh.",
    );
  return data;
}
