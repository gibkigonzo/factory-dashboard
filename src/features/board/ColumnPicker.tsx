import { ChevronDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { BoardColumnId } from '@/lib/factory/board'
import type { BoardColumn } from '@/lib/factory/boardModel'

interface ColumnPickerProps {
  columns: BoardColumn[]
  value: BoardColumnId
  onChange: (id: BoardColumnId) => void
}

/** Phone only: picks the single visible column from a menu of all columns with their task counts. */
export function ColumnPicker({ columns, value, onChange }: ColumnPickerProps) {
  const current = columns.find((c) => c.id === value)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" className="w-full justify-between lg:hidden">
          <span className="flex items-center gap-2">
            Kolumna: {current?.title}
            <Badge variant="secondary">{current?.tasks.length ?? 0}</Badge>
          </span>
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup value={value} onValueChange={(id) => onChange(id as BoardColumnId)}>
          {columns.map((column) => (
            <DropdownMenuRadioItem key={column.id} value={column.id}>
              {column.title}
              <span className="text-muted-foreground tabular-nums">{column.tasks.length}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
