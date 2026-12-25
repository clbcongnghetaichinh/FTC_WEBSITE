export function SetupNotice() {
  return (
    <div role="note" className="rounded-ftc-card border border-dashed border-ftc-border bg-ftc-surface p-6 text-base text-ftc-muted">
      <p className="font-bold text-ftc-ink">Tài khoản thành viên chưa được cấu hình.</p>
      <p className="mt-2">
        Cần đặt <code>NEXT_PUBLIC_SUPABASE_URL</code> và <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (xem{" "}
        <code>.env.example</code>) rồi chạy lại website.
      </p>
    </div>
  )
}
