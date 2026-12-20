export const labels = {
  passed: "Passed",
  retried: "Passed on retry",
  failed: "Failed",
};
export const statuses = ["Watching", "Investigating", "Resolved"];
export function rate(runs) {
  return runs.length
    ? Math.round(
        (100 * runs.filter((r) => r.outcome === "retried").length) /
          runs.length,
      )
    : 0;
}
export async function request(path = "", method = "GET", data) {
  const res = await fetch("/api/checks" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || "Unable to save.");
  return result;
}
