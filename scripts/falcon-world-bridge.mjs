const DISPATCHER_URL =
  process.env.SUPABASE_DISPATCHER_URL ||
  "https://xugmijuwrntoquoxywaa.supabase.co/functions/v1/falcon-world-dispatcher";

async function main() {
  const resp = await fetch(DISPATCHER_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "cron_tick_sync_all" }),
  });
  const result = await resp.json().catch(() => ({}));
  console.log("Dispatcher sync tick result:", JSON.stringify(result));
}

main();
