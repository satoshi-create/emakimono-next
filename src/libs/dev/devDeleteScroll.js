/**
 * 開発環境のみ: ローカル絵巻データ（JSON・画像・サムネ）を削除する。
 */
export async function devDeleteScroll({ titleen, title, t }) {
  if (!titleen) return;
  const label = title || titleen;
  const confirmed = window.confirm(
    t("viewer.devDeleteScroll.confirm", { label, titleen })
  );
  if (!confirmed) return;
  try {
    const res = await fetch("/api/dev/delete-scroll", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titleen }),
    });
    const payload = await res.json();
    if (res.ok && payload.ok) {
      window.location.href = "/";
      return;
    }
    alert(payload?.error || payload?.message || t("viewer.devDeleteScroll.fail"));
  } catch (err) {
    alert(err?.message || t("viewer.devDeleteScroll.error"));
  }
}