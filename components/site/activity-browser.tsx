"use client"

import { useState } from "react"
import { FilterChips } from "@/components/site/filter-chips"
import { ACTIVITY_CATEGORIES, type Activity, type ActivityCategory } from "@/lib/activities"
import { SearchX } from "lucide-react"
import { ActivityCard, EmptyState, OutlineButton, toTag } from "@/components/site/ui"

type Filter = "Tất cả" | ActivityCategory

export function ActivityBrowser({ activities }: { activities: Activity[] }) {
  const [filter, setFilter] = useState<Filter>("Tất cả")
  const filters: Filter[] = ["Tất cả", ...ACTIVITY_CATEGORIES]
  const shown = filter === "Tất cả" ? activities : activities.filter((a) => a.category === filter)

  return (
    <>
      <div className="mb-8">
        <FilterChips options={filters} value={filter} onChange={setFilter} label="Lọc theo loại hoạt động" getLabel={toTag} />
      </div>

      {shown.length > 0 ? (
        <div className="grid items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((a) => (
            <ActivityCard key={a.id} activity={a} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<SearchX className="h-8 w-8" />}
          message="Chưa có hoạt động nào trong mục này."
          action={<OutlineButton onClick={() => setFilter("Tất cả")}>Xem tất cả hoạt động</OutlineButton>}
        />
      )}
    </>
  )
}
