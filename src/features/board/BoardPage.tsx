import { ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import { LineBadge } from '@/components/LineBadge'
import { PageHeader } from '@/components/PageHeader'
import { buttonVariants } from '@/components/ui/button'
import type { BoardColumnId } from '@/lib/factory/board'
import type { LineStatus } from '@/lib/factory/card'
import { useProjectBoard } from '@/lib/github/useProjectBoard'
import { relativeTime } from '../projects/format'
import { ColumnPicker } from './ColumnPicker'
import { openTasksCount, openTasksText } from './format'
import { TaskCard } from './TaskCard'

function LineNote({ line }: { line: LineStatus }) {
  if (line.kind === 'limit') return <span className="text-muted-foreground">Etapy ruszą same o {line.until}.</span>
  if (line.kind === 'stopped') return <span className="text-muted-foreground">Powód: {line.reason}</span>
  return null
}

export function BoardPage() {
  const { owner = '', repo = '' } = useParams()
  const fullName = `${owner}/${repo}`
  const { data, isError, dataUpdatedAt } = useProjectBoard(fullName)
  const [selected, setSelected] = useState<BoardColumnId>('your-decision')

  let description = 'Wczytuję tablicę…'
  if (data) {
    description = `${openTasksText(openTasksCount(data))} · odświeżono ${relativeTime(dataUpdatedAt)}`
  } else if (isError) description = 'Nie udało się wczytać tablicy'

  return (
    <>
      <PageHeader
        title={repo}
        description={description}
        back={{ to: '/', label: 'Projekty' }}
        status={
          data && (
            <>
              <LineBadge line={data.line} />
              <LineNote line={data.line} />
            </>
          )
        }
        actions={
          <a
            href={`https://github.com/${fullName}`}
            target="_blank"
            rel="noreferrer"
            aria-label="Repo na GitHubie"
            className={buttonVariants({ variant: 'outline', size: 'icon-label' })}
          >
            <ExternalLink aria-hidden="true" />
            <span className="hidden lg:inline">Repo na GitHubie</span>
          </a>
        }
      />
      {data && (
        <>
          <ColumnPicker columns={data.columns} value={selected} onChange={setSelected} />
          <div className="flex flex-col lg:grid lg:grid-cols-4 lg:gap-4">
            {data.columns.map((column) => (
              <section
                key={column.id}
                aria-labelledby={`column-${column.id}`}
                className={`flex-col gap-2 lg:flex lg:rounded-xl lg:bg-muted/50 lg:p-2 ${column.id === selected ? 'flex' : 'hidden'}`}
              >
                <h2 className="hidden items-baseline gap-1.5 px-1 pt-1 text-sm/5 lg:flex">
                  <span className="font-medium" id={`column-${column.id}`}>
                    {column.title}
                  </span>
                  <span className="text-muted-foreground tabular-nums">{column.tasks.length}</span>
                </h2>
                <ul className="flex flex-col gap-2">
                  {column.tasks.map((task) => (
                    <TaskCard key={task.number} task={task} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  )
}
